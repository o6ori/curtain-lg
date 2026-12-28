package com.nuvio.tv.ui.screens.scout

import jvm.*

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.nuvio.tv.R
import com.nuvio.tv.core.scout.ScoutCountryRow
import com.nuvio.tv.core.scout.ScoutCountryShelfSource
import com.nuvio.tv.core.scout.ScoutCountryTitle
import com.nuvio.tv.core.scout.ScoutPickDetail
import com.nuvio.tv.core.scout.ScoutPicksFinder
import com.nuvio.tv.core.scout.scoutBoxRegion
import com.nuvio.tv.core.scout.scoutCountryNextRows
import com.nuvio.tv.core.scout.scoutRegionName
import com.nuvio.tv.data.local.ScoutStore
import dagger.hilt.android.lifecycle.HiltViewModel
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.LocalDate
import javax.inject.Inject

internal const val COUNTRY_PREFIX = "country_"
private const val COUNTRY_TILE_PREFIX = "country_tile_"
private const val COUNTRY_TAB_PREFIX = "country_tab_"
private const val COUNTRY_FOCUS_TRIES = 8
private const val COUNTRY_HERO_SETTLE_MS = 250L

data class ScoutCountryState(
    val country: String = "",
    val on: Boolean = false,
    val rows: Map<ScoutCountryRow, List<ScoutCountryTitle>> = emptyMap(),
    val tab: ScoutCountryRow = ScoutCountryRow.TOP,
    val focused: String? = null,
    val details: Map<String, ScoutPickDetail> = emptyMap(),
    val logos: Map<String, String?> = emptyMap()
) {
    val tabs: List<ScoutCountryRow> get() = ScoutCountryRow.entries.filter { rows[it].orEmpty().isNotEmpty() }
    val shownTab: ScoutCountryRow? get() = tab.takeIf { it in tabs } ?: tabs.firstOrNull()
    val titles: List<ScoutCountryTitle> get() = shownTab?.let { rows[it] }.orEmpty()
    val focusedTitle: ScoutCountryTitle? get() = titles.firstOrNull { it.pick.key == focused } ?: titles.firstOrNull()

    /** The country gets its word only when the switch is on and at least one row has enough titles. */
    val available: Boolean get() = on && country.isNotBlank() && tabs.isNotEmpty()
}

@HiltViewModel
class ScoutCountryViewModel @Inject constructor(
    @ApplicationContext private val context: Context,
    private val source: ScoutCountryShelfSource,
    private val finder: ScoutPicksFinder,
    private val artwork: com.nuvio.tv.core.scout.ScoutArtwork,
    store: ScoutStore
) : ViewModel() {
    private val _state = MutableStateFlow(ScoutCountryState(country = scoutBoxRegion().orEmpty()))
    val state: StateFlow<ScoutCountryState> = _state.asStateFlow()
    private var family: Boolean? = null
    private var kids = false
    /** The rows as TMDB gave them, before the viewer's own titles and artwork. */
    private var plainRows: Map<ScoutCountryRow, List<ScoutCountryTitle>> = emptyMap()
    private var loadJob: Job? = null
    private var heroJob: Job? = null

    init {
        viewModelScope.launch {
            artwork.changes.collect {
                val plain = plainRows
                val dressed = dress(plain)
                if (plain !== plainRows) return@collect
                // The logo on screen stays until its own new one is here.
                _state.update { now -> now.copy(rows = dressed, logos = now.logos.filterKeys { it == now.focusedTitle?.pick?.key }) }
                val shown = _state.value.focusedTitle?.pick?.takeIf { it.key in _state.value.logos } ?: return@collect
                val logo = artwork.logoFor(shown) ?: finder.logo(shown)
                _state.update { it.copy(logos = it.logos + (shown.key to logo)) }
            }
        }
        viewModelScope.launch {
            store.profile.map { it.settings.countryShelf }.distinctUntilChanged().collect { on ->
                _state.update { it.copy(on = on) }
                if (on) family?.let { load(it) }
            }
        }
    }

    private suspend fun dress(rows: Map<ScoutCountryRow, List<ScoutCountryTitle>>): Map<ScoutCountryRow, List<ScoutCountryTitle>> =
        rows.mapValues { (_, titles) -> artwork.forPicks(titles.map { it.pick }).zip(titles) { pick, title -> title.copy(pick = pick) } }

    /** Family night or a profile with a rating limit; the first call starts the rows. */
    fun setFamily(on: Boolean) {
        if (family == on) return
        family = on
        if (_state.value.on) load(on)
    }

    /** Coming back to the page reads the rows again, so a title watched meanwhile drops out or gets its mark. */
    fun refresh() {
        if (loadJob?.isActive == true) return
        family?.takeIf { _state.value.on }?.let(::load)
    }

    private fun load(family: Boolean) {
        loadJob?.cancel()
        loadJob = viewModelScope.launch {
            kids = family || com.nuvio.tv.core.scout.scoutLimit(context) != null
            val country = scoutBoxRegion().orEmpty()
            val result = try {
                source.shelf(country, kids)
            } catch (e: kotlinx.coroutines.CancellationException) {
                throw e
            } catch (e: Exception) {
                null
            }
            val rows = scoutCountryNextRows(plainRows, _state.value.country, result, country)
            if (rows === plainRows) return@launch
            plainRows = rows
            val dressed = dress(rows)
            _state.update { it.copy(country = country, rows = dressed) }
        }
    }

    fun focusTab(tab: ScoutCountryRow) {
        if (tab == _state.value.shownTab) return
        _state.update { it.copy(tab = tab, focused = null) }
        heroJob?.cancel()
        _state.value.focusedTitle?.let { title -> heroJob = viewModelScope.launch { showHero(title, kids) } }
    }

    fun focusTitle(title: ScoutCountryTitle) {
        if (_state.value.focused == title.pick.key) return
        _state.update { it.copy(focused = title.pick.key) }
        heroJob?.cancel()
        heroJob = viewModelScope.launch {
            delay(COUNTRY_HERO_SETTLE_MS)
            showHero(title, kids)
        }
    }

    private suspend fun showHero(title: ScoutCountryTitle, withRating: Boolean) {
        val key = title.pick.key
        val now = _state.value
        if (key !in now.details) finder.detail(title.pick, withRating)?.let { found -> _state.update { it.copy(details = it.details + (key to found)) } }
        if (key !in now.logos) {
            val logo = artwork.logoFor(title.pick) ?: finder.logo(title.pick)
            _state.update { it.copy(logos = it.logos + (key to logo)) }
        }
    }
}

