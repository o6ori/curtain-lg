package lg

import com.nuvio.tv.R
import com.nuvio.tv.core.player.ScoutMixReturn
import com.nuvio.tv.core.player.ScoutMixSession
import com.nuvio.tv.core.scout.ScoutMixRecipe
import com.nuvio.tv.domain.model.*
import com.nuvio.tv.ui.screens.scout.*
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.launch

/** A mix: what plays next, what comes after it, and its shows. Stays alive under the player, which ends back here. */
class MixSheet(private val model: ScoutMixViewModel, private val session: ScoutMixSession, private val find: suspend (String) -> List<MetaPreview>) : ScoutSheet() {
    private data class Over(val dialog: String = "", val found: List<MetaPreview> = emptyList(), val asked: String? = null, val finding: Boolean = false)

    private val over = MutableStateFlow(Over())
    private var finding: Job? = null

    init {
        model.start.onEach(::play).launchIn(scope)
        model.gone.onEach { if (it) go(SheetWay("back")) }.launchIn(scope)
    }

    override val page: Flow<SheetOut> = combine(combine(model.state, model.mix, model.savedAs, ::Triple), model.pickSources, over) { (state, mix, saved), sources, over -> out(state, mix, saved, sources, over) }.distinctUntilChanged()

    private fun chip(kind: String, label: Int, off: Boolean = false, on: Boolean = false, ask: String = "") = SheetItem(kind, "", Texts.say(label), off = off, on = on, ask = ask)

    private fun out(state: ScoutMixUiState, mix: ScoutMix?, saved: String?, sources: Boolean, over: Over): SheetOut {
        val episode = state.pick as? ScoutMixPick.Episode
        val ranOut = state.pick is ScoutMixPick.AllSeen
        val none = state.pick is ScoutMixPick.NoShows
        val counting = state.countdown
        val does = listOfNotNull(
            chip("play", if (counting != null) R.string.scout_mixes_play_now else R.string.scout_mixes_play, off = episode == null).takeIf { episode != null || state.loading && !ranOut },
            chip("again", R.string.scout_mixes_watch_again).takeIf { ranOut },
            chip("remix", R.string.scout_mixes_remix, off = state.loading).takeIf { !ranOut && !none },
            when {
                counting != null -> chip("stop", R.string.scout_mixes_stop)
                mix == null -> null
                mix.readyMade -> chip("save", if (saved != null) R.string.scout_premix_saved else R.string.scout_premix_save, off = saved != null || mix.shows.isEmpty(), on = saved != null)
                else -> chip("edit", R.string.scout_mixes_edit)
            },
            chip("adjust", R.string.scout_premix_adjust).takeIf { counting == null && mix?.readyMade == true && ScoutMixRecipe.decode(mix.recipe) != null },
            chip("find", R.string.scout_mixes_find_show, ask = "text").takeIf { mix != null && !mix.readyMade }
        )
        val switches = if (mix == null || ranOut) emptyList() else listOf(
            chip("unwatched", R.string.scout_mixes_unwatched_only, on = mix.unwatchedOnly), chip("keep", R.string.scout_mixes_keep_playing, on = mix.keepPlaying),
            chip("sources", R.string.scout_mixes_pick_sources, on = sources)
        )
        val offers = if (over.asked != null) over.found else if (ranOut) state.offers else emptyList()
        val tiles = if (state.tabShow == null) mixQueueTiles(episode, state.coming) else state.showEpisodes.distinctBy { it.key }
        val status = when {
            state.loading -> Texts.say(R.string.scout_mixes_choosing)
            counting != null -> Texts.counted("scout_mixes_starts_in", counting)
            else -> Texts.say(R.string.scout_mixes_up_next)
        }
        return SheetOut(
            title = mix?.name.orEmpty(), start = "does",
            name = when {
                episode != null -> episode.meta.name.ifBlank { episode.show.name }
                state.loading -> Texts.say(R.string.scout_mixes_choosing)
                ranOut -> Texts.say(R.string.scout_mixes_all_seen)
                none -> Texts.say(R.string.scout_mixes_no_shows)
                else -> Texts.say(R.string.scout_mixes_unavailable)
            },
            logo = episode?.let { mix?.shows?.firstOrNull { show -> show.sameShow(it.show) }?.logo?.ifBlank { null } ?: it.meta.logo },
            background = episode?.let { it.meta.background ?: it.show.backdrop } ?: mix?.shows?.firstNotNullOfOrNull { it.backdrop ?: it.poster },
            why = episode?.let { "$status • ${line(it)}" }.orEmpty(),
            about = when {
                episode != null -> episode.video.overview?.takeIf(String::isNotBlank) ?: episode.meta.description.orEmpty()
                state.loading -> ""
                ranOut -> Texts.say(R.string.scout_mixes_all_seen_hint)
                none -> Texts.say(R.string.scout_mixes_add_hint)
                else -> Texts.say(R.string.scout_mixes_unavailable_hint)
            },
            facts = episode?.let {
                listOfNotNull(
                    it.meta.genres.firstOrNull(), it.video.runtime?.takeIf { minutes -> minutes > 0 }?.let { minutes -> Texts.say(R.string.scout_meta_minutes, minutes) },
                    it.video.released?.take(4)?.takeIf(String::isNotBlank) ?: it.meta.releaseInfo
                ).joinToString(" • ")
            }.orEmpty(),
            note = state.noLink?.let {
                if (state.noLinkStopped) Texts.say(R.string.scout_premix_no_link_stopped)
                else Texts.say(R.string.scout_premix_no_link_skipped, it.meta.name.ifBlank { it.show.name } + " " + short(it))
            }.orEmpty(),
            loading = state.loading || over.finding, inside = over.asked != null, dialog = dialog(mix, over),
            rows = listOf(
                SheetRow("does", "chips", does),
                SheetRow("offers", "wide", offers.map { SheetItem("offer", it.id, it.name, it.releaseInfo.orEmpty(), it.background ?: it.poster) }, label = Texts.say(if (over.asked != null) R.string.scout_mixes_find_show else R.string.scout_mixes_fits)),
                SheetRow("tabs", "tabs", if (ranOut || mix == null || mix.shows.isEmpty()) emptyList() else listOf(SheetItem("tab", "", Texts.say(R.string.scout_mixes_coming_up), on = state.tabShow == null)) +
                    mix.shows.map { SheetItem("tab", it.id, it.name, on = state.tabShow == it.id) }, live = true),
                SheetRow("episodes", "wide", if (ranOut) emptyList() else tiles.map {
                    SheetItem("episode", it.key.first + "|" + it.key.second, it.video.title.ifBlank { it.meta.name }, it.meta.name.ifBlank { it.show.name } + " • " + short(it), it.video.thumbnail ?: it.meta.background ?: it.show.backdrop)
                }),
                SheetRow("switches", "chips", switches)
            ).filter { it.items.isNotEmpty() }
        )
    }

    private fun short(it: ScoutMixPick.Episode) = Texts.say(R.string.scout_mixes_episode_short, it.video.season ?: 0, it.video.episode ?: 0)
    private fun line(it: ScoutMixPick.Episode) = if (it.video.title.isBlank()) short(it) else Texts.say(R.string.scout_mixes_episode, it.video.season ?: 0, it.video.episode ?: 0, it.video.title)

    private fun dialog(mix: ScoutMix?, over: Over): SheetDialog? = when {
        mix == null || over.dialog.isEmpty() -> null
        over.dialog == "delete" -> SheetDialog(Texts.say(R.string.scout_mixes_delete_title, mix.name), Texts.say(R.string.scout_mixes_delete_detail), listOf(chip("close", R.string.scout_mixes_cancel), chip("deleteNow", R.string.scout_mixes_delete_confirm)))
        else -> SheetDialog(
            Texts.say(R.string.scout_mixes_edit_title, mix.name), "",
            listOf(SheetItem("rename", "", Texts.say(R.string.scout_mixes_rename), ask = "text", given = mix.name)) +
                mix.shows.map { SheetItem("remove", it.id, Texts.say(R.string.scout_mixes_remove, it.name)) } + chip("delete", R.string.scout_mixes_delete)
        )
    }

    private fun play(it: ScoutMixPick.Episode) {
        val mix = model.mix.value
        go(SheetWay("play", play = MixPlay(
            mixId = mix?.id.orEmpty(), contentId = it.meta.id, type = it.meta.apiType, videoId = it.video.id, show = it.meta.name.ifBlank { it.show.name }, season = it.video.season,
            episode = it.video.episode, title = it.video.title, poster = it.meta.poster ?: it.show.poster, background = it.meta.background ?: it.show.backdrop,
            logo = it.meta.logo ?: it.show.logo, pickSource = model.pickSources.value
        )))
    }

    override fun stand(kind: String, key: String) { if (kind == "tab") model.focusTab(key.ifEmpty { null }) }

    override fun press(kind: String, key: String) {
        val mix = model.mix.value
        when (kind) {
            "tab" -> stand(kind, key)
            "play" -> model.play()?.let(::play)
            "episode" -> (listOfNotNull(model.state.value.pick as? ScoutMixPick.Episode) + model.state.value.coming + model.state.value.showEpisodes)
                .firstOrNull { it.key.first + "|" + it.key.second == key }?.let(model::playFrom)?.let(::play)
            "remix" -> model.remix()
            "again" -> model.setUnwatchedOnly(false)
            "stop" -> model.stop()
            "save" -> model.saveToMine()
            "adjust" -> { model.stop(); mix?.recipe?.let { go(SheetWay("own", it)) } }
            "edit" -> { model.stop(); over.value = over.value.copy(dialog = "edit") }
            "unwatched" -> mix?.let { model.setUnwatchedOnly(!it.unwatchedOnly) }
            "keep" -> mix?.let { model.setKeepPlaying(!it.keepPlaying) }
            "sources" -> model.setPickSources(!model.pickSources.value)
            "offer" -> (over.value.found + model.state.value.offers).firstOrNull { it.id == key }?.let { model.add(it); over.value = Over() }
            "remove" -> { over.value = over.value.copy(dialog = ""); mix?.shows?.firstOrNull { it.id == key }?.let(model::remove) }
            "delete" -> over.value = over.value.copy(dialog = "delete")
            "deleteNow" -> { over.value = Over(); model.delete() }
            "close" -> over.value = over.value.copy(dialog = "")
        }
    }

    override fun given(kind: String, key: String, text: String) {
        if (kind == "rename") { over.value = over.value.copy(dialog = ""); model.rename(text) }
        if (kind == "find" && text.isNotBlank()) {
            model.stop()
            finding?.cancel()
            over.value = Over(asked = text, finding = true)
            finding = scope.launch {
                val found = runCatching { find(text.trim()) }.getOrDefault(emptyList())
                over.value = Over(asked = text, found = found)
            }
        }
    }

    override fun back(): Boolean {
        if (over.value.asked == null) return false
        finding?.cancel()
        over.value = Over()
        return true
    }

    /** How the player closed: left, watched, ended or nolinks. */
    fun returned(contentId: String, videoId: String, how: String) {
        if (how == "nolinks") session.noSources(contentId, videoId)
        else session.returnFromPlayer(contentId, when (how) { "ended" -> ScoutMixReturn.ENDED; "watched" -> ScoutMixReturn.WATCHED; else -> ScoutMixReturn.LEFT })
    }

    override fun shown() = model.onShown()
    override fun hidden() = model.onHidden()
    override fun close() { model.close(); super.close() }
}
