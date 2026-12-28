package com.nuvio.tv.ui.screens.scout

import jvm.*

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.nuvio.tv.R
import com.nuvio.tv.core.scout.ScoutMixDecade
import com.nuvio.tv.core.scout.ScoutReadyMix
import com.nuvio.tv.core.scout.ScoutReadyMixBuilder
import com.nuvio.tv.core.scout.ScoutReadyMixes
import com.nuvio.tv.core.scout.ScoutReadyTab
import com.nuvio.tv.core.scout.ScoutTasteRepository
import com.nuvio.tv.core.scout.scoutRegion
import com.nuvio.tv.core.scout.suitsFamily
import com.nuvio.tv.data.local.ScoutMixStore
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.LocalDate
import javax.inject.Inject

private const val NAMES_SHOWN = 4
private const val TILE_NAMES = 2
private const val READY_PREFIX = "ready_"
private const val READY_TILE_PREFIX = "ready_tile_"
private const val READY_TAB_PREFIX = "ready_tab_"
private const val READY_FOCUS_TRIES = 8
internal const val READY_FOCUS_PLAY = "ready_play"
private const val READY_FOCUS_SAVE = "ready_save"
private const val READY_FOCUS_ADJUST = "ready_adjust"
internal const val READY_FOCUS_OWN = "ready_own"

/** What a tile shows before its mix is made: the first shows Scout would put in, and their artwork. */
data class ScoutReadyTileState(
    val mix: ScoutReadyMix,
    val art: String? = null,
    val names: List<String> = emptyList(),
    val loaded: Boolean = false,
    val hidden: Boolean = false,
    /** Every picture the tile could use, best first, so tiles side by side can each show a different one. */
    val arts: List<String> = emptyList()
)

data class ScoutReadyState(
    val tab: ScoutReadyTab = ScoutReadyTab.DECADES,
    val tiles: List<ScoutReadyTileState> = emptyList(),
    val focused: String? = null,
    val savedIds: Set<String> = emptySet()
) {
    val focusedTile: ScoutReadyTileState? get() = tiles.firstOrNull { it.mix.id == focused } ?: tiles.firstOrNull()
}

@HiltViewModel
class ScoutReadyMixesViewModel @Inject constructor(
    private val builder: ScoutReadyMixBuilder,
    private val store: ScoutMixStore,
    private val tasteRepository: ScoutTasteRepository
) : ViewModel() {
    private val _state = MutableStateFlow(ScoutReadyState())
    val state: StateFlow<ScoutReadyState> = _state.asStateFlow()
    private var family = false
    private var loadJob: Job? = null
    private val loaded = HashMap<String, ScoutReadyTileState>()
    private var taste: Map<String, Double> = emptyMap()

    init {
        showTab(ScoutReadyTab.DECADES)
        viewModelScope.launch { taste = runCatching { tasteRepository.countryWeights() }.getOrDefault(emptyMap()) }
        viewModelScope.launch {
            store.mixes.collect { mixes -> _state.update { it.copy(savedIds = mixes.mapNotNull { mix -> mix.savedFrom }.toSet()) } }
        }
    }

    fun setFamily(on: Boolean) {
        if (on == family) return
        family = on
        loaded.clear()
        showTab(_state.value.tab)
    }

    fun focusTab(tab: ScoutReadyTab) {
        if (tab != _state.value.tab) showTab(tab)
    }

    fun focusMix(id: String) {
        _state.update { it.copy(focused = id) }
    }

    fun save(id: String) {
        if (id in _state.value.savedIds) return
        viewModelScope.launch {
            val mix = builder.ensure(id, family)?.takeIf { it.shows.isNotEmpty() } ?: return@launch
            store.saveCopy(mix)
            _state.update { it.copy(savedIds = it.savedIds + id) }
        }
    }

    /** With Family night on, the mix is made to suit everyone before it opens; otherwise it opens at once. */
    fun prepare(id: String, go: () -> Unit) {
        if (!family) {
            go()
            return
        }
        viewModelScope.launch {
            runCatching { builder.ensure(id, true) }
            go()
        }
    }

    private fun showTab(tab: ScoutReadyTab) {
        val mixes = ScoutReadyMixes.tab(tab, family, LocalDate.now(), scoutRegion(), taste)
        _state.update { now ->
            ScoutReadyState(
                tab = tab,
                tiles = scoutDistinctArt(mixes.map { loaded[it.id] ?: ScoutReadyTileState(it) }.filterNot { it.hidden }),
                focused = mixes.firstOrNull()?.id,
                savedIds = now.savedIds
            )
        }
        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            coroutineScope {
                mixes.filter { it.id !in loaded }.map { mix -> async { mix to runCatching { tileFor(mix) }.getOrNull() } }.awaitAll()
            }.forEach { (mix, tile) ->
                if (tile != null) loaded[mix.id] = tile
            }
            _state.update { now -> if (now.tab != tab) now else now.copy(tiles = scoutDistinctArt(now.tiles.map { loaded[it.mix.id] ?: it.copy(loaded = true) }.filterNot { it.hidden })) }
        }
    }

    private suspend fun tileFor(mix: ScoutReadyMix): ScoutReadyTileState {
        val occasion = mix.occasion
        if (occasion != null) {
            val episodes = builder.fittingLimit(builder.occasionEpisodes(occasion).filter { !family || it.suitsFamily() })
            if (episodes.size < com.nuvio.tv.core.scout.SCOUT_OCCASION_FEWEST) return ScoutReadyTileState(mix, loaded = true, hidden = true)
            val chosen = com.nuvio.tv.core.scout.scoutOccasionChoice(episodes, family, com.nuvio.tv.core.scout.scoutReadyWeekSeed())
            val first = chosen.values.map { it.first() }
            val arts = first.mapNotNull { it.backdrop }.distinct()
            return ScoutReadyTileState(mix, arts.firstOrNull(), scoutDistinctNames(first.map { it.name }).take(NAMES_SHOWN), true, arts = arts)
        }
        val recipe = mix.recipe ?: return ScoutReadyTileState(mix, loaded = true)
        val preview = builder.preview(recipe.copy(family = family), mix.years)
        val arts = preview.picks.mapNotNull { it.backdrop }.distinct()
        return ScoutReadyTileState(mix, arts.firstOrNull(), scoutDistinctNames(preview.picks.map { it.name }).take(NAMES_SHOWN), true, arts = arts)
    }
}

/** Tiles side by side each take the first picture no tile before them shows, so one show doesn't front them all. */
internal fun scoutDistinctArt(tiles: List<ScoutReadyTileState>): List<ScoutReadyTileState> {
    val used = HashSet<String>()
    return tiles.map { tile ->
        val art = tile.arts.firstOrNull { it !in used } ?: tile.art
        art?.let(used::add)
        if (art == tile.art) tile else tile.copy(art = art)
    }
}

/** Two shows can share a name (a remake, a revival); the line names each name once. */
internal fun scoutDistinctNames(names: List<String>): List<String> = names.distinctBy { it.trim().lowercase() }

