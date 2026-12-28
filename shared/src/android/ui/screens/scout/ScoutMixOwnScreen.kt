package com.nuvio.tv.ui.screens.scout

import jvm.*

import androidx.lifecycle.SavedStateHandle
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.nuvio.tv.R
import com.nuvio.tv.core.scout.SCOUT_READY_SHOWS
import com.nuvio.tv.core.scout.SCOUT_NOT_FAMILY_FEELS
import com.nuvio.tv.core.scout.ScoutMixBlend
import com.nuvio.tv.core.scout.ScoutMixDecade
import com.nuvio.tv.core.scout.ScoutMixFeel
import com.nuvio.tv.core.scout.ScoutMixFrom
import com.nuvio.tv.core.scout.ScoutMixKind
import com.nuvio.tv.core.scout.ScoutMixPreview
import com.nuvio.tv.core.scout.ScoutMixRecipe
import com.nuvio.tv.core.scout.ScoutReadyMixBuilder
import com.nuvio.tv.core.scout.ScoutWidened
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import javax.inject.Inject

private const val SETTLE_MS = 500L
private const val LINE_PREFIX = "own_"
private const val FOCUS_MIX_IT = "own_mix_it"

data class ScoutMixOwnState(
    val recipe: ScoutMixRecipe = ScoutMixRecipe(),
    val preview: ScoutMixPreview? = null,
    val finding: Boolean = true,
    val making: Boolean = false
)

@HiltViewModel
class ScoutMixOwnViewModel @Inject constructor(
    savedStateHandle: SavedStateHandle,
    private val builder: ScoutReadyMixBuilder
) : ViewModel() {
    private val _state = MutableStateFlow(ScoutMixOwnState(recipe = ScoutMixRecipe.decode(savedStateHandle.get<String>("recipe")) ?: ScoutMixRecipe()))
    val state: StateFlow<ScoutMixOwnState> = _state.asStateFlow()
    private val _made = Channel<String>(Channel.CONFLATED)
    val made = _made.receiveAsFlow()
    private var previewJob: Job? = null
    private val limitChecked = CompletableDeferred<Unit>()

    init {
        viewModelScope.launch {
            val limited = try {
                builder.limited()
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                false
            }
            if (limited && !_state.value.recipe.family) {
                _state.update { it.copy(recipe = scoutFamilyRecipe(it.recipe)) }
                findShows(settle = false)
            } else if (previewJob == null) {
                findShows(settle = false)
            }
            limitChecked.complete(Unit)
        }
    }

    fun choose(recipe: ScoutMixRecipe) {
        if (recipe == _state.value.recipe) return
        _state.update { it.copy(recipe = recipe) }
        findShows(settle = true)
    }

    fun change(edit: (ScoutMixRecipe) -> ScoutMixRecipe) = choose(edit(_state.value.recipe))

    fun startOver() = choose(ScoutMixRecipe(family = _state.value.recipe.family))

    fun mixIt(name: String) {
        if (_state.value.making) return
        _state.update { it.copy(making = true) }
        viewModelScope.launch {
            limitChecked.await()
            val mix = builder.own(_state.value.recipe, name)
            _state.update { it.copy(making = false) }
            if (mix != null) _made.trySend(mix.id)
        }
    }

    private fun findShows(settle: Boolean) {
        previewJob?.cancel()
        _state.update { it.copy(finding = true) }
        previewJob = viewModelScope.launch {
            if (settle) delay(SETTLE_MS)
            val recipe = _state.value.recipe
            val found = try {
                builder.preview(recipe)
            } catch (e: CancellationException) {
                throw e
            } catch (_: Exception) {
                null
            }
            _state.update { if (it.recipe == recipe) it.copy(preview = found, finding = false) else it }
        }
    }
}

/** A family recipe keeps only the moods offered on Family night. */
internal fun scoutFamilyRecipe(recipe: ScoutMixRecipe): ScoutMixRecipe =
    recipe.copy(family = true, feel = if (recipe.feel in SCOUT_NOT_FAMILY_FEELS) ScoutMixFeel.ANY else recipe.feel)

internal data class OwnLine(val key: String, val label: Int, val options: List<Pair<String, Int>>, val chosen: String, val apply: (ScoutMixRecipe, String) -> ScoutMixRecipe)

internal fun ownLines(recipe: ScoutMixRecipe): List<OwnLine> = listOf(
    OwnLine("decade", R.string.scout_premix_own_decade, ScoutMixDecade.entries.map { it.code to it.labelRes }, recipe.decade.code) { r, c ->
        r.copy(decade = ScoutMixDecade.entries.first { it.code == c })
    },
    OwnLine("kind", R.string.scout_premix_own_kind, ScoutMixKind.entries.map { it.code to it.labelRes }, recipe.kind.code) { r, c ->
        r.copy(kind = ScoutMixKind.entries.first { it.code == c })
    },
    OwnLine("mood", R.string.scout_premix_own_mood, ScoutMixFeel.entries.filter { it.own && !(recipe.family && it in SCOUT_NOT_FAMILY_FEELS) }.map { it.code to it.labelRes }, recipe.feel.code) { r, c ->
        r.copy(feel = ScoutMixFeel.entries.first { it.code == c })
    },
    OwnLine("from", R.string.scout_premix_own_from, ScoutMixFrom.entries.map { it.code to it.labelRes }, recipe.from.code) { r, c ->
        r.copy(from = ScoutMixFrom.entries.first { it.code == c })
    },
    OwnLine("blend", R.string.scout_premix_own_blend, ScoutMixBlend.entries.map { it.code to it.labelRes }, recipe.blend.code) { r, c ->
        r.copy(blend = ScoutMixBlend.entries.first { it.code == c })
    }
)

