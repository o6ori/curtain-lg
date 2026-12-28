package lg

import com.nuvio.tv.R
import com.nuvio.tv.core.scout.*
import com.nuvio.tv.data.local.ScoutStore
import com.nuvio.tv.domain.model.*
import com.nuvio.tv.ui.screens.scout.*
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.onEach

private fun chip(kind: String, label: Int, off: Boolean = false, on: Boolean = false) = SheetItem(kind, "", Texts.say(label), off = off, on = on)
internal fun ScoutPick.contentId() = "tmdb:$tmdbId"

/** Your taste, as ScoutTasteScreen.kt has it. */
class TasteSheet(private val model: ScoutTasteViewModel) : ScoutSheet() {
    private val dialog = MutableStateFlow<SheetDialog?>(null)
    private val row = MutableStateFlow<String?>(null)

    override val page: Flow<SheetOut> = combine(model.state, row, dialog) { state, chosen, ask -> out(state, chosen, ask) }.distinctUntilChanged()

    private fun out(state: ScoutTasteState, chosen: String?, ask: SheetDialog?): SheetOut {
        val summary = state.summary
        val names = summary.genres.mapNotNull { ScoutWords.genre(it.key) }.take(2)
        val decades = summary.topDecades.map(ScoutWords::decade)
        val headline = when {
            names.isEmpty() -> ""
            names.size == 1 -> Texts.say(R.string.scout_taste_headline_one, names[0])
            else -> Texts.say(R.string.scout_taste_headline_two, names[0], names[1])
        } + when {
            names.isEmpty() || decades.isEmpty() -> ""
            decades.size == 1 -> Texts.say(R.string.scout_taste_headline_decade, decades[0])
            else -> Texts.say(R.string.scout_taste_headline_decades, decades[0], decades[1])
        }
        val genre = summary.latelyGenre?.let { ScoutWords.genre("$it") }
        val country = summary.latelyCountry?.let(ScoutWords::country)
        val lately = when {
            genre != null && country != null -> Texts.say(R.string.scout_taste_lately_both, genre, country)
            genre != null -> Texts.say(R.string.scout_taste_lately_genre, genre)
            country != null -> Texts.say(R.string.scout_taste_lately_country, country)
            else -> ""
        }
        val settings = state.profile.settings
        val learning = settings.ratingsEnabled && state.nudge != null
        val fresh = summary.isEmpty && !state.working
        val tab = (chosen ?: settings.tasteRow).let {
            when {
                it == LEARN && !learning || it == THUMBS && state.thumbs == 0 -> TITLES
                else -> it
            }
        }
        val stats = listOf(
            state.watchedCount to R.string.scout_taste_stat_watched, state.loved to R.string.scout_taste_stat_loved,
            state.liked to R.string.scout_taste_stat_liked, state.notForMe to R.string.scout_taste_stat_no
        ).joinToString("   •   ") { (count, label) -> "$count ${Texts.say(label)}" }
        val people = if (tab == DIRECTORS) summary.directors else summary.actors
        return SheetOut(
            title = Texts.say(R.string.scout_your_taste),
            name = if (fresh) Texts.say(R.string.scout_taste_new) else headline,
            about = if (fresh) Texts.say(R.string.scout_taste_new_sub) else "", why = lately, facts = stats,
            note = if (state.working) Texts.say(R.string.scout_taste_working, state.done, state.total) else "",
            background = summary.backdrops.firstOrNull(), loading = state.working && summary.isEmpty, start = "tab", dialog = ask,
            rows = listOfNotNull(
                bars("genre", R.string.scout_taste_genres, summary.genres.mapNotNull { bar -> ScoutWords.genre(bar.key)?.let { bar to it } }.take(LINES)),
                bars("", R.string.scout_taste_decades, summary.decades.sortedByDescending { it.share }.take(LINES).sortedBy { it.key }.map { it to ScoutWords.decade(it.key) }),
                bars("", R.string.scout_taste_from, summary.countries.take(LINES).map { it to ScoutWords.country(it.key) }),
                SheetRow(
                    "tab", "tabs", live = true, label = Texts.say(R.string.scout_taste_shaping_short),
                    items = listOfNotNull(
                        TITLES to R.string.scout_taste_titles, DIRECTORS to R.string.scout_taste_directors, ACTORS to R.string.scout_taste_actors,
                        (LEARN to R.string.scout_taste_learn).takeIf { learning }
                    ).map { (key, label) -> SheetItem("tab", key, Texts.say(label), on = tab == key) } + listOfNotNull(
                        SheetItem("tab", THUMBS, Texts.say(R.string.scout_taste_thumbs, state.thumbs), on = tab == THUMBS).takeIf { settings.ratingsEnabled && state.thumbs > 0 },
                        chip("fresh", R.string.scout_taste_start_fresh).takeIf { state.thumbs > 0 }
                    )
                ),
                when (tab) {
                    TITLES -> SheetRow("titles", "posters", state.shaping.map { SheetItem("title", it.id, it.name, picture = it.poster, mark = mark(it.rating)) })
                    THUMBS -> SheetRow("titles", "posters", state.profile.ratings.values.sortedByDescending { it.ratedAt }.map { SheetItem("title", it.title.id, it.title.name, picture = it.title.poster, mark = mark(it.rating)) })
                    LEARN -> state.nudge?.let { pick ->
                        SheetRow(
                            "learn", "chips", label = Texts.say(R.string.scout_taste_seen, pick.name),
                            items = listOf(ScoutRating.NOT_FOR_ME to R.string.scout_rate_not_for_me, ScoutRating.LIKE to R.string.scout_rate_like, ScoutRating.LOVE to R.string.scout_rate_love)
                                .map { (rating, label) -> SheetItem("rate", rating.name, Texts.say(label)) } + chip("skip", R.string.scout_taste_not_seen)
                        )
                    }
                    else -> SheetRow("people", "faces", people.map { SheetItem("person", "${it.id}", it.name, picture = it.photo) })
                }
            ).filter { it.items.isNotEmpty() }
        )
    }

    private fun bars(kind: String, label: Int, list: List<Pair<ScoutTasteBar, String>>) =
        SheetRow("bars$label", "bars", label = Texts.say(label), items = list.map { (bar, name) -> SheetItem(kind, bar.key, name, share = bar.share, off = kind.isEmpty()) })

    override fun stand(kind: String, key: String) {
        if (kind != "tab") return
        row.value = key
        if (key in KEPT) model.showRow(key)
    }

    override fun press(kind: String, key: String) {
        val state = model.state.value
        when (kind) {
            "tab" -> stand(kind, key)
            "title" -> state.shaping.firstOrNull { it.id == key }?.let { goTitle(it.id, it.type == "series", it.name, it.poster, it.backdrop) }
                ?: state.profile.ratings[key]?.title?.let { goTitle(it.id, it.type.lowercase() != "movie", it.name, it.poster, null) }
            "person" -> (state.summary.directors + state.summary.actors).firstOrNull { "${it.id}" == key }?.let { go(SheetWay("person", key, name = it.name, crew = it.crew, poster = it.photo)) }
            "rate" -> state.nudge?.let { model.rate(it, ScoutRating.valueOf(key)) }
            "skip" -> state.nudge?.let(model::skip)
            "genre" -> ScoutWords.genre(key)?.let { name ->
                dialog.value = SheetDialog(name, "", listOf(SheetItem("showGenre", key, Texts.say(R.string.scout_genre_show, name)), SheetItem("leaveOut", key, Texts.say(R.string.scout_genre_leave_out, name))))
            }
            "fresh" -> dialog.value = SheetDialog(
                Texts.say(R.string.scout_fresh_title), Texts.counted("scout_fresh_body", state.thumbs),
                listOf(chip("close", R.string.scout_cancel), chip("freshNow", R.string.scout_taste_start_fresh))
            )
            "showGenre" -> { dialog.value = null; go(SheetWay("slice", "genre_$key")) }
            "leaveOut" -> { dialog.value = null; key.toIntOrNull()?.let(model::leaveOut) }
            "freshNow" -> { dialog.value = null; row.value = TITLES; model.startFresh() }
            "close" -> dialog.value = null
        }
    }

    override fun close() { model.close(); super.close() }

    private companion object {
        const val LINES = 3
        const val TITLES = "titles"
        const val DIRECTORS = "directors"
        const val ACTORS = "actors"
        const val LEARN = "learn"
        const val THUMBS = "thumbs"
        val KEPT = setOf(TITLES, DIRECTORS, ACTORS, LEARN)
        fun mark(rating: ScoutRating?) = rating?.name.orEmpty()
    }
}

/** One title at a time: keep it, pass it over, or say it was seen. */
class OneSheet(private val model: OneAtATimeViewModel) : ScoutSheet() {
    override val page: Flow<SheetOut> = combine(model.card, model.deck.stage, model.deck.canUndo, model.liked) { card, stage, undo, liked ->
        val shown = card?.shown
        val title = Texts.say(R.string.scout_one_title)
        val back = chip("undo", R.string.scout_one_undo, off = !undo)
        when {
            stage == DiscoverDeck.Stage.SHOWING && shown != null -> SheetOut(
                title, start = "answers", name = shown.pick.name, logo = card.logo, background = shown.pick.backdrop, why = ScoutWords.why(shown.pick, shown.detail, liked),
                about = shown.pick.overview.orEmpty(), facts = ScoutWords.facts(shown.pick, shown.detail),
                rows = listOf(SheetRow("answers", "chips", listOf(chip("save", R.string.scout_one_save), chip("skip", R.string.scout_one_skip), chip("seen", R.string.scout_one_seen), chip("details", R.string.scout_details), back)))
            )
            stage == DiscoverDeck.Stage.UNREACHABLE -> SheetOut(title, start = "answers", name = Texts.say(R.string.scout_one_offline), rows = listOf(SheetRow("answers", "chips", listOf(chip("retry", R.string.action_retry), back))))
            stage == DiscoverDeck.Stage.EMPTY -> SheetOut(title, start = "answers", name = Texts.say(R.string.scout_one_empty), about = Texts.say(R.string.scout_one_empty_sub), rows = listOf(SheetRow("answers", "chips", listOf(back))))
            else -> SheetOut(title, emptyList(), loading = true)
        }
    }.distinctUntilChanged()

    override fun press(kind: String, key: String) {
        when (kind) {
            "save" -> model.deck.save()
            "skip" -> model.deck.skip()
            "seen" -> model.deck.seen()
            "undo" -> model.deck.undo()
            "retry" -> model.deck.retry()
            "details" -> model.card.value?.shown?.pick?.let { goTitle(it.contentId(), it.tv, it.name, it.poster, it.backdrop) }
        }
    }

    override fun close() { model.close(); super.close() }
}

/** More filters: the moods, decades, countries and themes with a page of their own. */
class FilterSheet(private val model: ScoutPickerViewModel) : ScoutSheet() {
    override val page: Flow<SheetOut> = model.state.map { state ->
        SheetOut(
            Texts.say(R.string.scout_more_filters), start = "group",
            rows = listOf(
                SheetRow("group", "tabs", ScoutSliceGroup.entries.filter { it.inPicker }.map { SheetItem("group", it.name, Texts.say(it.titleRes), on = it == state.group) }, live = true),
                SheetRow("slices", "grid", state.tiles.map { SheetItem("slice", it.id, if (it.showTitle) it.title else "", picture = it.fallback ?: it.cover) })
            ).filter { it.items.isNotEmpty() }
        )
    }.distinctUntilChanged()

    override fun stand(kind: String, key: String) { if (kind == "group") model.select(ScoutSliceGroup.valueOf(key)) }
    override fun press(kind: String, key: String) {
        stand(kind, key)
        if (kind == "slice") go(SheetWay("slice", key))
    }
    override fun close() { model.close(); super.close() }
}

/** What is on in the country the TV stands in. */
class CountrySheet(private val model: ScoutCountryViewModel) : ScoutSheet() {
    override val page: Flow<SheetOut> = model.state.map { state ->
        val tab = state.shownTab
        val title = state.focusedTitle
        val name = ScoutWords.country(state.country)
        if (tab == null || title == null) SheetOut(name, emptyList(), loading = true)
        else SheetOut(
            name, start = "tabs", name = title.pick.name, logo = state.logos[title.pick.key], background = title.pick.backdrop,
            why = ScoutWords.countryWhy(tab, title, state.country), about = title.pick.overview.orEmpty(), facts = ScoutWords.facts(title.pick, state.details[title.pick.key]),
            rows = listOf(
                SheetRow("tabs", "tabs", state.tabs.map { SheetItem("tab", it.code, ScoutWords.countryRow(it, state.country), on = it == tab) }, live = true),
                SheetRow("titles", "wide", state.titles.map { SheetItem("title", it.pick.key, it.pick.name, ScoutWords.countryLine(tab, it), it.pick.backdrop ?: it.pick.poster, mark = it.rank?.let { rank -> "$rank" }.orEmpty()) }, live = true)
            )
        )
    }.distinctUntilChanged()

    override fun stand(kind: String, key: String) {
        when (kind) {
            "tab" -> ScoutCountryRow.entries.firstOrNull { it.code == key }?.let(model::focusTab)
            "title" -> model.state.value.titles.firstOrNull { it.pick.key == key }?.let(model::focusTitle)
        }
    }

    override fun press(kind: String, key: String) {
        if (kind == "tab") return stand(kind, key)
        model.state.value.titles.firstOrNull { it.pick.key == key }?.pick?.let { goTitle(it.contentId(), it.tv, it.name, it.poster, it.backdrop) }
    }

    override fun shown() = model.refresh()
}

/** Mixes Curtain has ready, and the way to one's own. */
class ReadySheet(private val model: ScoutReadyMixesViewModel, store: ScoutMixStoreView, family: Boolean) : ScoutSheet() {
    init { model.setFamily(family) }

    override val page: Flow<SheetOut> = combine(model.state, store.mine) { state, mine ->
        val tile = state.focusedTile
        val mix = tile?.mix
        val saved = mix != null && mix.id in state.savedIds
        SheetOut(
            Texts.say(R.string.scout_premix_word), start = "tabs", name = mix?.let { Texts.say(it.nameRes) }.orEmpty(), why = mix?.let(ScoutWords::readyWhy).orEmpty(), background = tile?.art,
            about = if (mix == null || tile.names.isEmpty()) "" else Texts.say(if (mix.occasion != null) R.string.scout_premix_desc_occasion else R.string.scout_premix_desc, ScoutWords.list(tile.names)),
            facts = when {
                mix == null -> ""
                mix.occasion == null -> Texts.say(R.string.scout_premix_meta_weekly)
                mix.occasion!!.inSeason(java.time.LocalDate.now()) -> Texts.say(R.string.scout_premix_meta_in_season)
                else -> Texts.say(R.string.scout_premix_meta_any_time)
            },
            rows = listOf(
                SheetRow("does", "chips", if (mix == null) emptyList() else listOfNotNull(
                    chip("play", R.string.scout_mixes_play), chip("save", if (saved) R.string.scout_premix_saved else R.string.scout_premix_save, off = saved, on = saved),
                    chip("adjust", R.string.scout_premix_adjust).takeIf { mix.recipe != null }, chip("own", R.string.scout_premix_own)
                )),
                SheetRow("tabs", "tabs", ScoutReadyTab.entries.map { SheetItem("tab", it.name, Texts.say(it.labelRes), on = it == state.tab) }, live = true),
                SheetRow("mixes", "wide", state.tiles.map { SheetItem("mix", it.mix.id, Texts.say(it.mix.nameRes), ScoutWords.readyLine(it), it.art) }, live = true),
                SheetRow("mine", "wide", mine.map { own -> SheetItem("mine", own.id, own.name, Texts.counted("scout_mixes_shows", own.shows.size), own.shows.firstNotNullOfOrNull { it.backdrop ?: it.poster }) }, label = Texts.say(R.string.scout_mixes_title))
            ).filter { it.items.isNotEmpty() }
        )
    }.distinctUntilChanged()

    override fun stand(kind: String, key: String) {
        when (kind) {
            "tab" -> model.focusTab(ScoutReadyTab.valueOf(key))
            "mix" -> model.focusMix(key)
        }
    }

    override fun press(kind: String, key: String) {
        val mix = model.state.value.focusedTile?.mix
        when (kind) {
            "tab" -> stand(kind, key)
            "mix" -> model.prepare(key) { go(SheetWay("mix", key)) }
            "mine" -> go(SheetWay("mix", key))
            "play" -> mix?.let { model.prepare(it.id) { go(SheetWay("mix", it.id, type = "play")) } }
            "save" -> mix?.let { model.save(it.id) }
            "adjust" -> mix?.recipe?.let { go(SheetWay("own", it.encode())) }
            "own" -> go(SheetWay("own"))
        }
    }

    override fun close() { model.close(); super.close() }
}

/** The viewer's own mixes, kept to what the profile may see. */
class ScoutMixStoreView(val mine: Flow<List<ScoutMix>>)

/** Mix your own: five choices, and the shows that would go in. */
class OwnMixSheet(private val model: ScoutMixOwnViewModel) : ScoutSheet() {
    init { model.made.onEach { go(SheetWay("mix", it, type = "instead")) }.launchIn(scope) }

    private fun name(recipe: ScoutMixRecipe): String = listOfNotNull(
        recipe.decade.labelRes.takeIf { recipe.decade != ScoutMixDecade.ANY }, recipe.kind.labelRes.takeIf { recipe.kind != ScoutMixKind.ANY },
        recipe.feel.labelRes.takeIf { recipe.feel != ScoutMixFeel.ANY }, recipe.from.labelRes.takeIf { recipe.from != ScoutMixFrom.ANYWHERE }
    ).joinToString(" • ") { Texts.say(it) }.ifEmpty { Texts.say(R.string.scout_premix_own) }

    private fun note(state: ScoutMixOwnState): String {
        if (state.finding) return Texts.say(R.string.scout_premix_finding)
        val found = state.preview ?: return ""
        if (found.picks.isEmpty()) return Texts.say(R.string.scout_premix_none)
        val why = when {
            found.tooFew -> R.string.scout_premix_too_few
            found.widened == ScoutWidened.DECADE -> R.string.scout_premix_widened_decade
            found.widened == ScoutWidened.VOTES -> R.string.scout_premix_widened_votes
            found.widened == ScoutWidened.MOOD -> R.string.scout_premix_widened_mood
            else -> null
        }
        return listOfNotNull(Texts.counted("scout_premix_goes_in", found.picks.size.coerceAtMost(SCOUT_READY_SHOWS)), why?.let { Texts.say(it) }).joinToString(". ")
    }

    override val page: Flow<SheetOut> = model.state.map { state ->
        val picks = state.preview?.picks.orEmpty().take(SCOUT_READY_SHOWS)
        SheetOut(
            Texts.say(R.string.scout_premix_own), sub = Texts.say(R.string.scout_premix_own_sub), background = picks.firstNotNullOfOrNull { it.backdrop }, start = "decade", loading = state.making,
            rows = ownLines(state.recipe).map { line ->
                SheetRow(line.key, "tabs", line.options.map { (code, label) -> SheetItem(line.key, code, Texts.say(label), on = code == line.chosen) }, Texts.say(line.label), live = true)
            } + SheetRow("does", "chips", listOf(chip("mix", R.string.scout_premix_mix_it, off = picks.isEmpty() || state.making), chip("over", R.string.scout_premix_start_over)), label = note(state)) +
                SheetRow("shows", "strip", picks.map { SheetItem("", it.key, it.name, picture = it.poster, off = true) })
        )
    }.distinctUntilChanged()

    override fun stand(kind: String, key: String) {
        val line = ownLines(model.state.value.recipe).firstOrNull { it.key == kind } ?: return
        if (line.options.any { it.first == key }) model.change { line.apply(it, key) }
    }

    override fun press(kind: String, key: String) {
        when (kind) {
            "mix" -> model.mixIt(name(model.state.value.recipe))
            "over" -> model.startOver()
            else -> stand(kind, key)
        }
    }

    override fun close() { model.close(); super.close() }
}
