package lg

import android.content.Context
import androidx.lifecycle.SavedStateHandle
import com.nuvio.tv.R
import com.nuvio.tv.core.player.ScoutMixSession
import com.nuvio.tv.core.player.EpisodeShufflePlayback
import com.nuvio.tv.core.scout.*
import com.nuvio.tv.core.tmdb.TmdbKey
import com.nuvio.tv.data.local.PlayerSettingsDataStore
import com.nuvio.tv.domain.model.*
import com.nuvio.tv.ui.components.posteroptions.PosterOptionsController
import com.nuvio.tv.ui.screens.scout.*
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.onEach

/** The sheets that are open, by name. One stays as it is under a title or the player, until the page is left for good. */
class ScoutPages(private val context: Context, private val parts: Parts, mixes: MixParts) {
    /** What only the mixes need. */
    class MixParts(val library: ScoutMixLibrary, val suggestions: ScoutMixSuggestions, val player: PlayerSettingsDataStore)

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val session = ScoutMixSession()
    private val open = LinkedHashMap<String, ScoutSheet>()
    private val rests = ScoutRests(context)
    private val mixParts = mixes

    private fun make(page: String, id: String): ScoutSheet = when (page) {
        "taste" -> TasteSheet(ScoutTasteViewModel(parts.scoutStore, parts.engine, parts.taste, parts.progress))
        "one" -> OneSheet(OneAtATimeViewModel(context, parts.finder, parts.art, rests, PosterOptionsController(), parts.privacy, parts.profiles, parts.scoutStore))
        "filters" -> FilterSheet(ScoutPickerViewModel(context, parts.scout, parts.resolver))
        "country" -> CountrySheet(parts.country)
        "ready" -> ReadySheet(ScoutReadyMixesViewModel(parts.readyMixes, parts.mixStore, parts.taste), mine(), parts.forYou.family)
        "own" -> OwnMixSheet(ScoutMixOwnViewModel(SavedStateHandle(mapOf("recipe" to recipe(id))), parts.readyMixes))
        "mix", "playMix" -> MixSheet(
            ScoutMixViewModel(
                SavedStateHandle(mapOf("mixId" to id, "play" to if (page == "playMix") "1" else "")), parts.mixStore, mixParts.library, mixParts.suggestions, session,
                parts.profiles, mixParts.player, parts.readyMixes, parts.layout
            ), session, ::shows
        )
        else -> AskSheet(parts.asking, parts.door, parts.vault, parts.askRows, parts.askRunner, keysOnly = page == "ai")
    }

    /** Family night and a rating limit go into a mix of one's own too. */
    private fun recipe(given: String): String? =
        if (!parts.forYou.family) given.ifEmpty { null } else (ScoutMixRecipe.decode(given) ?: ScoutMixRecipe()).copy(family = true).encode()

    private fun mine() = ScoutMixStoreView(parts.mixStore.observe(parts.profiles.activeProfileId.value).map { all -> all.map { parts.readyMixes.fittingLimit(it) } })

    private suspend fun shows(words: String): List<MetaPreview> {
        val found = parts.tmdb.searchTv(TmdbKey.value, words, parts.tmdbSettings.settings.first().language).body()?.results.orEmpty().filter { it.posterPath != null }.take(SHOWS).map {
            MetaPreview(
                id = "tmdb:${it.id}", type = ContentType.SERIES, rawType = "series", name = it.name.orEmpty(), poster = "https://image.tmdb.org/t/p/w500${it.posterPath}",
                posterShape = PosterShape.POSTER, background = it.backdropPath?.let { path -> "https://image.tmdb.org/t/p/w1280$path" }, logo = null, description = it.overview,
                releaseInfo = it.firstAirDate?.take(4), released = it.firstAirDate, imdbRating = it.voteAverage?.toFloat(), genres = emptyList()
            )
        }
        val limit = parts.gate.activeLimit() ?: return found
        return parts.gate.keepFitting(limit, found) { it.id to "series" }
    }

    private suspend fun ownMixes() = parts.mixStore.observe(parts.profiles.activeProfileId.value).first()
    private fun MetaPreview.asShow() = ScoutMixShow(id = id, name = name, imdbId = imdbId)

    /** The viewer's mixes for "Add to mix" on a show, as in ScoutAddToMix.kt. */
    suspend fun mixesFor(item: MetaPreview): List<SheetItem> = ownMixes().map { mix ->
        val holds = mix.holds(item.asShow())
        SheetItem("mix", mix.id, mix.name, if (holds) Texts.say(R.string.scout_mixes_already_in) else Texts.counted("scout_mixes_shows", mix.shows.size), on = holds)
    }

    /** A mix that holds the show already gives it up; without an [id] the show starts a new one, named after it. */
    suspend fun toggleInMix(id: String?, item: MetaPreview) {
        val show = mixParts.library.showFrom(item)
        val all = ownMixes()
        if (id == null) parts.mixStore.create(mixParts.library.suggestedName(listOf(item.asShow()), all.map { it.name }), show, autoName = true)
        else parts.mixStore.update(id) { mixParts.library.withSuggestedName(if (it.holds(show)) it.removing(show) else it.adding(show), all) }
    }

    private fun name(page: String, id: String) = "${if (page == "playMix") "mix" else page}/$id"
    private fun of(page: String, id: String) = open[name(page, id)]

    fun show(page: String, id: String, tell: (SheetOut) -> Unit, go: (SheetWay) -> Unit): Job {
        if (page == "playMix") close(page, id)
        val sheet = open.getOrPut(name(page, id)) { make(page, id) }
        sheet.shown()
        return CoroutineScope(scope.coroutineContext + Job(scope.coroutineContext[Job])).let { here ->
            sheet.page.onEach { tell(it) }.launchIn(here)
            sheet.ways.onEach { way ->
                val slice = way.takeIf { it.to == "slice" }?.let { ScoutSlices.byId(it.id) }
                go(if (slice == null) way else way.copy(folder = parts.scout.folderFor(slice, null)))
            }.launchIn(here)
            here.coroutineContext[Job]!!
        }
    }

    fun hide(page: String, id: String) { of(page, id)?.hidden() }
    fun stand(page: String, id: String, kind: String, key: String) { of(page, id)?.stand(kind, key) }
    fun press(page: String, id: String, kind: String, key: String) { of(page, id)?.press(kind, key) }
    fun given(page: String, id: String, kind: String, key: String, text: String) { of(page, id)?.given(kind, key, text) }
    fun back(page: String, id: String): Boolean = of(page, id)?.back() == true
    fun close(page: String, id: String) { open.remove(name(page, id))?.close() }
    fun returned(mixId: String, contentId: String, videoId: String, how: String) { (of("mix", mixId) as? MixSheet)?.returned(contentId, videoId, how) }
    fun closeAll() {
        open.values.toList().forEach { it.close() }
        open.clear()
    }

    private companion object { const val SHOWS = 12 }
}
