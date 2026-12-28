package lg

import com.nuvio.tv.R
import com.nuvio.tv.core.ratinglimit.RatingLimitGate
import com.nuvio.tv.core.scout.*
import com.nuvio.tv.core.tmdb.TmdbKey
import com.nuvio.tv.data.local.ScoutStore
import com.nuvio.tv.core.profile.ProfileManager
import com.nuvio.tv.domain.model.*
import com.nuvio.tv.ui.screens.scout.ScoutCountryViewModel
import com.nuvio.tv.ui.navigation.RemoteIdle
import kotlin.math.abs
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Deferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import kotlinx.serialization.Serializable

@Serializable data class Choice(val kind: String, val key: String, val label: String, val on: Boolean)
/** [key] names the pick here, [id] is the title anywhere else. */
@Serializable data class PickOut(val key: String, val id: String, val type: String, val title: String, val poster: String?, val background: String?, val line: String)
@Serializable data class HeroOut(val key: String, val title: String, val background: String?, val logo: String?, val meta: String, val why: String, val about: String)
@Serializable data class ForYouOut(
    val watch: List<Choice>, val lengths: List<Choice>, val length: String, val lengthTitle: String,
    /** The pages next to this one: Mixes, a country. */
    val pages: List<Choice>, val taste: String, val who: String, val whoOn: Boolean, val whoTitle: String, val whoHint: String, val everyone: List<Choice>,
    /** What the word beside the question says, or nothing where asking is not possible. */
    val ask: String, val question: String, val more: String, val save: Choice?, val tabs: List<Choice>, val turn: Int, val loading: Boolean, val none: List<String>, val picks: List<PickOut>, val hero: HeroOut?
)

/**
 * The For you page: the Fire TV app's ScoutViewModel. Moods, lengths, the order of picks and the reasons under them
 * come from the shared code; mixes, taste, a country and asking are sheets of their own (ScoutSheets.kt).
 */
class ForYou(
    private val finder: ScoutPicksFinder, private val artwork: ScoutArtwork, private val gate: RatingLimitGate, private val store: ScoutStore,
    private val folders: ScoutFolderSupport, private val profiles: ProfileManager, private val country: () -> ScoutCountryViewModel, private val asks: () -> Boolean
) {
    private data class State(
        val answers: ScoutAnswers = ScoutAnswers(), val quick: QuickPick? = null, val surprise: Boolean = false,
        val row: List<ScoutPick> = emptyList(), val turn: Int = 0, val loading: Boolean = true, val nothing: Boolean = false,
        val hero: ScoutPick? = null, val details: Map<String, ScoutPickDetail> = emptyMap(), val logos: Map<String, String?> = emptyMap(),
        val kids: Boolean = false, val emptyMoods: Set<String> = emptySet(), val few: Boolean = false,
        val others: Set<Int> = emptySet(), val everyone: Set<String> = emptySet(), val moreLike: String? = null, val fromCountry: Boolean = false, val asks: Boolean = false
    ) {
        val key get() = answers.encode() + "|" + others.sorted().joinToString(",") + "|" + surprise + quick?.let { "|" + it.code }.orEmpty()
        fun moodKey(mood: ScoutMood) = answers.copy(mood = mood, tunes = emptySet()).encode() + others.sorted()
        /** Unset answers, a surprise or "more like" are not a question a row could repeat. */
        val canSave get() = !surprise && moreLike == null && quick == null && !answers.isUnset
        fun all(): List<ScoutMood> = ScoutMood.choicesFor(answers.watch, answers.family, kids)
        fun moods(): List<ScoutMood> = all().filter { moodKey(it) !in emptyMoods || answers.mood == it }
        fun at(mood: ScoutMood?) = copy(quick = null, answers = answers.copy(mood = mood, tunes = emptySet()))
        fun quicks(): List<QuickPick> = when {
            answers.time != ScoutTime.ANY -> emptyList()
            answers.watch == ScoutWatch.ANYTHING -> listOf(QuickPick.UNDER_100_MIN, QuickPick.BEDTIME)
            answers.watch == ScoutWatch.MOVIE -> listOf(QuickPick.UNDER_100_MIN)
            answers.watch == ScoutWatch.SERIES -> listOf(QuickPick.BEDTIME)
            else -> emptyList()
        }
        /** Lengths of episodes are looked up one by one, so such rows are not fetched ahead. */
        val looksUp get() = answers.time == ScoutTime.QUICK_EPISODES || answers.time == ScoutTime.SHORT
    }

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val state = MutableStateFlow(State())
    private val shown = LinkedHashSet<String>()
    private val building = HashMap<String, Deferred<List<ScoutPick>>>()
    private var plain: List<ScoutPick> = emptyList()
    private var profile: Int? = null
    private var row: Job? = null
    private var hero: Job? = null
    private var ahead: Job? = null
    private var aheadFor: String? = null
    private var following: Job? = null

    private val region = scoutRegion()
    private val members = HashMap<Int, ScoutGroupMember>()
    private val around = MutableStateFlow<ScoutCountryViewModel?>(null)
    @OptIn(ExperimentalCoroutinesApi::class)
    private val shownCountry = around.flatMapLatest { it?.state ?: flowOf(null) }.map { now -> now?.country?.takeIf { now.available } }.distinctUntilChanged()

    val page: Flow<ForYouOut> = combine(state, store.profile, shownCountry, profiles.profiles) { now, own, country, all ->
        out(now, own.ratings.values.filter { it.rating != ScoutRating.NOT_FOR_ME }.mapTo(HashSet()) { it.title.name }, country, all, own.settings.savedSlices)
    }.distinctUntilChanged()

    val family: Boolean get() = state.value.answers.family || state.value.kids

    fun start(active: Int) {
        if (profile == active) {
            state.update { it.copy(asks = asks()) }
            return
        }
        profile = active
        listOf(row, hero, ahead, following).forEach { it?.cancel() }
        building.clear()
        shown.clear()
        aheadFor = null
        members.clear()
        state.value = State()
        following = scope.launch {
            launch { artwork.changes.collect { redress() } }
            val kids = gate.activeLimit() != null
            state.update { it.copy(kids = kids, asks = asks()) }
            launch { country().let { it.setFamily(kids); around.value = it } }
            launch { val offered = finder.fromCountryOffered(region); state.update { it.copy(fromCountry = offered) } }
            val saved = finder.pool() != null
            if (!saved) finder.refreshPool()
            load(0)
            if (saved) finder.refreshPool()
        }
    }

    fun focus(kind: String, key: String) {
        val now = state.value
        when (kind) {
            "pick" -> now.row.firstOrNull { it.key == key }?.takeIf { it.key != now.hero?.key }?.let { pick ->
                hero?.cancel()
                hero = scope.launch { delay(HERO_SETTLE_MS); showHero(pick) }
            }
            "you", "mood", "quick" -> {
                val mood = ScoutMood.entries.firstOrNull { kind == "mood" && it.code == key }
                val quick = QuickPick.entries.firstOrNull { kind == "quick" && it.code == key }
                if (now.surprise || (now.moreLike == null && mood == now.answers.mood && quick == now.quick)) return
                state.update { it.copy(moreLike = null, quick = quick, answers = it.answers.copy(mood = mood, tunes = emptySet())) }
                load()
                warmNear()
            }
        }
    }

    fun press(kind: String, key: String) {
        when (kind) {
            "watch" -> ScoutWatch.entries.firstOrNull { it.code == key }?.let { chosen -> answer { it.pressWatch(chosen) } }
            "length" -> ScoutTime.entries.firstOrNull { it.code == key }?.let { chosen -> answer { it.pressTime(chosen) } }
            "family" -> if (!state.value.kids) {
                answer { it.pressFamily(!it.family) }
                around.value?.setFamily(family)
            }
            "who" -> key.toIntOrNull()?.takeIf { it in state.value.others }?.let { id -> together { it - id } }
            "save" -> if (state.value.canSave) scope.launch { folders.toggleSaved(state.value.answers.encode()) }
            "like" -> state.value.row.firstOrNull { it.key == key }?.let(::moreLike)
            "tune" -> ScoutTune.entries.firstOrNull { it.code == key }?.let { tune ->
                state.update { it.copy(answers = it.answers.pressTune(tune)) }
                shown.clear()
                load(0)
            }
            "surprise" -> {
                state.update { it.copy(answers = ScoutAnswers(), quick = null, moreLike = null, surprise = true) }
                shown.clear()
                load(0)
            }
            "another" -> {
                shown += state.value.row.map { it.key }
                load(0)
            }
        }
    }

    /** Someone else on the sofa. Whoever has a PIN joins only once it was right, which is asked before this. */
    fun join(id: Int) {
        if (profiles.profiles.value.none { it.id == id } || id == profile) return
        members.remove(id)
        together { it + id }
    }

    private fun together(change: (Set<Int>) -> Set<Int>) {
        state.update { it.copy(others = change(it.others), moreLike = null) }
        load()
    }

    private suspend fun group(): List<ScoutGroupMember> = state.value.others.map { id -> members.getOrPut(id) { finder.member(id) } }

    private fun moreLike(pick: ScoutPick) {
        row?.cancel()
        hero?.cancel()
        state.update { it.copy(moreLike = pick.name, loading = true, nothing = false) }
        row = scope.launch { show(order(finder.moreLike(pick), family).take(ROW_SIZE)) }
    }

    fun back(): Boolean {
        if (!state.value.surprise && state.value.moreLike == null) return false
        shown.clear()
        state.update { it.copy(surprise = false, moreLike = null, quick = null, answers = ScoutAnswers()) }
        load(0)
        return true
    }

    private fun answer(change: (ScoutAnswers) -> ScoutAnswers) {
        state.update { s -> s.copy(moreLike = null, answers = change(s.answers)).let { it.copy(quick = it.quick?.takeIf(it.quicks()::contains)) } }
        load()
    }

    private suspend fun redress() {
        val from = plain
        val dressed = artwork.forPicks(from)
        state.update { s ->
            if (from !== plain || s.row.map { it.key } != dressed.map { it.key }) s
            else s.copy(row = dressed, hero = dressed.firstOrNull { it.key == s.hero?.key } ?: s.hero)
        }
    }

    private fun load(settle: Long = ROW_SETTLE_MS) {
        row?.cancel()
        state.update { it.copy(loading = true, nothing = false) }
        row = scope.launch {
            val landed = state.value
            val kept = kept(landed)
            delay(if (kept != null) minOf(settle, KEPT_ROW_SETTLE_MS) else settle)
            val asked = state.value
            show(kept?.takeIf { asked.key == landed.key } ?: rowFor(asked))
        }
    }

    private suspend fun kept(s: State): List<ScoutPick>? = if (s.surprise) null else finder.keptRow(s.key)

    /** A row that is being fetched already is waited for, so landing on it never starts the same fetch twice. */
    private suspend fun rowFor(s: State): List<ScoutPick> {
        kept(s)?.let { return it }
        if (s.surprise) return build(s)
        val key = s.key
        return building.getOrPut(key) {
            scope.async { build(s).also { if (it.isNotEmpty()) finder.keepRow(key, it) } }.also { it.invokeOnCompletion { building.remove(key) } }
        }.await()
    }

    private suspend fun show(found: List<ScoutPick>) {
        val dressed = artwork.forPicks(found)
        plain = found
        val others = group()
        val own = finder.pool()?.picked.orEmpty().mapTo(HashSet()) { it.key }
        val everyone = if (others.isEmpty()) emptySet() else dressed.map { it.key }.filterTo(HashSet()) { key ->
            key in own && others.all { member -> member.pool?.picked.orEmpty().any { it.key == key } }
        }
        state.update {
            it.copy(
                row = dressed, everyone = everyone, turn = if (it.row.map { pick -> pick.key } == dressed.map { pick -> pick.key }) it.turn else it.turn + 1,
                loading = false, nothing = dressed.isEmpty(), few = finder.pool()?.fewTitles == true
            )
        }
        warmAll()
        dressed.firstOrNull()?.let { showHero(it) }
    }

    private suspend fun showHero(pick: ScoutPick) {
        state.update { it.copy(hero = pick) }
        coroutineScope {
            launch { know(pick) }
            launch { logo(pick) }
        }
    }

    private suspend fun know(pick: ScoutPick): ScoutPickDetail? =
        state.value.details[pick.key] ?: finder.detail(pick, state.value.answers.family)?.also { found -> state.update { it.copy(details = it.details + (pick.key to found)) } }

    private suspend fun logo(pick: ScoutPick) {
        if (pick.key in state.value.logos) return
        val found = artwork.logoFor(pick) ?: finder.logo(pick)
        state.update { it.copy(logos = it.logos + (pick.key to found)) }
    }

    /** The moods on both sides of the remote, ahead of everything else. */
    private fun warmNear() {
        val s = state.value
        if (s.surprise || s.moreLike != null || s.looksUp) return
        val moods = listOf<ScoutMood?>(null) + s.moods()
        val at = moods.indexOf(s.answers.mood).coerceAtLeast(0)
        scope.launch { listOf(1, -1).mapNotNull { moods.getOrNull(at + it) }.forEach { launch { warm(s.at(it)) } } }
    }

    /** Once a row is up the other moods are fetched quietly, so resting on one shows it at once. */
    private fun warmAll() {
        val s = state.value
        val asked = s.answers.copy(mood = null, tunes = emptySet()).encode() + s.others.sorted()
        if (s.surprise || s.moreLike != null || s.looksUp || asked == aheadFor) return
        aheadFor = asked
        ahead?.cancel()
        ahead = scope.launch {
            delay(WARM_AFTER_MS)
            val gate = Semaphore(WARM_AT_ONCE)
            val moods = listOf<ScoutMood?>(null) + s.all()
            val from = moods.indexOf(s.answers.mood).coerceAtLeast(0)
            coroutineScope {
                moods.indices.sortedBy { abs(it - from) }.forEach { index -> launch { gate.withPermit { warm(s.at(moods[index]), WARM_STILL_MS) } } }
            }
            finder.saveKept()
        }
    }

    private suspend fun warm(s: State, stillMs: Long = 0L) {
        RemoteIdle.await(stillMs)
        val picks = rowFor(s)
        val mood = s.answers.mood
        if (s.kids && mood != null && picks.isEmpty()) state.update { it.copy(emptyMoods = it.emptyMoods + s.moodKey(mood)) }
        val top = picks.firstOrNull() ?: return
        RemoteIdle.await(stillMs)
        know(top)
        logo(top)
    }

    private suspend fun build(s: State): List<ScoutPick> {
        s.quick?.let { return quickRow(it, s) }
        val unset = s.answers.isUnset
        val answers = if (s.kids) s.answers.copy(family = true) else s.answers
        var fresh = order(if (s.surprise && unset) finder.surprisePool() else if (unset) scoutGroupCandidates(finder.pool(), group()) else emptyList(), answers.family)
        if (s.surprise && fresh.size >= ROW_SIZE) return finder.surprise(fresh)
        if (fresh.size < ROW_SIZE) fresh = (fresh + order(finder.fetch(answers, 1, relaxed = false), answers.family)).distinctBy { it.key }
        if (fresh.size < ROW_SIZE / 2) fresh = (fresh + order(finder.fetch(answers, 1, relaxed = true), answers.family)).distinctBy { it.key }
        if (s.surprise) return finder.surprise(fresh)
        if (!s.looksUp) return fresh.take(ROW_SIZE)
        val kept = ArrayList<ScoutPick>()
        var checks = 0
        for (pick in fresh) {
            if (kept.size == ROW_SIZE) break
            if (pick.tv && checks < MAX_EPISODE_CHECKS) {
                checks++
                // TMDB's length filter lets long shows through, so the last episode's length decides.
                if ((know(pick)?.minutes ?: 0) > SCOUT_QUICK_EPISODE_LIMIT) continue
            }
            kept += pick
        }
        return kept
    }

    private suspend fun quickRow(kind: QuickPick, s: State): List<ScoutPick> {
        val family = s.answers.family || s.kids
        val film = kind == QuickPick.UNDER_100_MIN
        val own = scoutGroupCandidates(finder.pool(), group()).filter { quickPickMay(kind, it) && (s.answers.watch != ScoutWatch.SERIES || it.tv) }
        val kept = fitting(kind, order(own, family), emptyList())
        if (kept.size >= ROW_SIZE) return kept
        val more = ScoutAnswers(watch = if (film) ScoutWatch.MOVIE else ScoutWatch.SERIES, time = if (film) ScoutTime.UNDER_90 else ScoutTime.QUICK_EPISODES, family = family)
        return fitting(kind, order(finder.fetch(more, 1, relaxed = false).filter { quickPickMay(kind, it) }, family), kept)
    }

    private suspend fun fitting(kind: QuickPick, from: List<ScoutPick>, before: List<ScoutPick>): List<ScoutPick> {
        var kept = before
        for (batch in from.filterNot { pick -> before.any { it.key == pick.key } }.take(QUICK_LOOKUPS).chunked(QUICK_AT_ONCE)) {
            val known = coroutineScope { batch.map { pick -> async { pick.key to know(pick) } }.awaitAll() }
                .mapNotNull { (key, detail) -> detail?.let { key to it } }.toMap()
            kept = kept + quickPick(kind, batch, known, 0)
            if (kept.size >= ROW_SIZE) break
        }
        return kept.take(ROW_SIZE)
    }

    private suspend fun order(list: List<ScoutPick>, family: Boolean): List<ScoutPick> {
        val ordered = scoutOrderPicks(list, finder.pool(), finder.exclusions(), jvm.System.currentTimeMillis(), group()).filterNot { it.key in shown }
        if (ordered.isEmpty()) return ordered
        return scoutKeepFitting(scoutRowLimit(gate, family, state.value.others), ordered) { "tmdb:${it.tmdbId}" to if (it.tv) "series" else "movie" }
    }

    private fun out(s: State, liked: Set<String>, country: String?, all: List<UserProfile>, saved: List<String>): ForYouOut {
        fun text(id: Int, vararg given: Any) = Texts.say(id, *given)
        fun why(pick: ScoutPick) = ScoutWords.why(pick, s.details[pick.key], liked, pick.key in s.everyone, s.others.size + 1)
        val a = s.answers
        val plainPage = a.isUnset && s.quick == null && s.moreLike == null
        val joined = all.filter { it.id in s.others }
        val family = a.family || s.kids
        return ForYouOut(
            watch = ScoutWatch.entries.map { Choice("watch", it.code, text(it.labelRes), a.watch == it) },
            lengths = ScoutTime.choicesFor(a.watch).map { Choice("length", it.code, text(it.labelRes), a.time == it) },
            length = text(a.time.labelRes), lengthTitle = text(R.string.scout_q_how_long),
            pages = listOfNotNull(
                Choice("page", "ready", text(R.string.scout_premix_word), false).takeIf { ScoutMixes.available },
                country?.let { Choice("page", "country", ScoutWords.country(it), false) }
            ),
            taste = text(R.string.scout_your_taste),
            who = when {
                joined.isEmpty() -> text(if (family) R.string.scout_family_night else R.string.scout_just_me)
                joined.size == 1 -> text(R.string.scout_who_and, joined[0].name)
                else -> text(R.string.scout_who_count, joined.size + 1)
            },
            whoOn = joined.isNotEmpty() || family, whoTitle = text(R.string.scout_q_who), whoHint = text(R.string.scout_who_hint),
            everyone = all.sortedBy { it.id != profile }.map { Choice(if (it.id == profile) "you" else "who", "${it.id}", it.name, it.id == profile || it.id in s.others) } +
                Choice("family", "", text(R.string.scout_family_night), family),
            ask = if (s.asks && !s.surprise && s.moreLike == null) text(R.string.scout_or_just_ask) else "", more = text(R.string.scout_pick_more_like),
            save = if (s.canSave && s.row.isNotEmpty()) (a.encode() in saved).let { Choice("save", "", text(if (it) R.string.scout_saved_row else R.string.scout_save_row), it) } else null,
            question = when {
                s.moreLike != null -> text(R.string.scout_more_like, s.moreLike)
                s.surprise -> text(R.string.scout_tile_surprise)
                else -> text(if (s.few && plainPage && s.row.isNotEmpty()) R.string.scout_few_titles else R.string.scout_mood_question)
            },
            tabs = if (s.surprise) listOf(Choice("another", "", text(R.string.scout_another), false)) +
                ScoutTune.entries.filter { it != ScoutTune.FROM_COUNTRY }.map { Choice("tune", it.code, text(it.labelRes), it in a.tunes) } +
                listOfNotNull(ScoutTune.FROM_COUNTRY.takeIf { s.fromCountry && a.offersFromCountry }?.let {
                    Choice("tune", it.code, text(R.string.scout_tune_from_country, ScoutWords.country(region)), it in a.tunes)
                })
            else listOf(Choice("you", "", text(R.string.scout_for_you), a.mood == null && s.quick == null)) +
                s.quicks().map { Choice("quick", it.code, text(if (it == QuickPick.BEDTIME) R.string.scout_quick_bedtime else R.string.scout_quick_under_100), s.quick == it) } +
                s.moods().map { Choice("mood", it.code, text(it.labelRes), a.mood == it && s.quick == null) } +
                Choice("surprise", "", text(R.string.scout_tile_surprise), false) + Choice("page", "one", text(R.string.scout_one_title), false) +
                Choice("page", "filters", text(R.string.scout_more_filters), false),
            turn = s.turn, loading = s.loading,
            none = when {
                !s.nothing -> emptyList()
                plainPage -> listOf(text(if (TmdbKey.value.isBlank()) R.string.scout_needs_tmdb else R.string.scout_one_offline))
                else -> listOf(text(R.string.scout_nothing_fits), text(R.string.scout_nothing_fits_sub))
            },
            picks = s.row.map { PickOut(it.key, "tmdb:${it.tmdbId}", if (it.tv) "series" else "movie", it.name, it.poster, it.backdrop, why(it)) },
            hero = s.hero?.takeIf { !s.nothing }?.let { HeroOut(it.key, it.name, it.backdrop, s.logos[it.key], ScoutWords.facts(it, s.details[it.key]), why(it), it.overview.orEmpty()) }
        )
    }

    private companion object {
        const val ROW_SETTLE_MS = 150L
        const val KEPT_ROW_SETTLE_MS = 50L
        const val HERO_SETTLE_MS = 250L
        const val ROW_SIZE = 12
        const val MAX_EPISODE_CHECKS = 15
        const val QUICK_LOOKUPS = 40
        const val QUICK_AT_ONCE = 5
        const val WARM_AFTER_MS = 800L
        const val WARM_AT_ONCE = 2
        const val WARM_STILL_MS = 3_000L
    }
}
