package lg

import com.nuvio.tv.domain.model.CollectionFolder
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.serialization.Serializable

/**
 * One thing the remote can stand on. [ask] says what the page has to get first: "" nothing, "text" some words (starting
 * from [given]), "key" a key. [off] is shown but can't be pressed.
 */
@Serializable data class SheetItem(
    val kind: String, val key: String, val label: String, val line: String = "", val picture: String? = null, val mark: String = "",
    val on: Boolean = false, val off: Boolean = false, val share: Float = -1f, val ask: String = "", val given: String = ""
)

/** [look]: words, tabs, chips, wide, posters, faces, bars or lines. In a [live] row standing on an item already chooses it. */
@Serializable data class SheetRow(val key: String, val look: String, val items: List<SheetItem>, val label: String = "", val live: Boolean = false)

/** A question over the page. [reading] is a text to read before the answer. */
@Serializable data class SheetDialog(val title: String, val sub: String, val items: List<SheetItem>, val reading: String = "")

/** [start] is the row the remote begins on, and goes to when its own is gone. [inside]: Back first goes a step back within the page. */
@Serializable data class SheetOut(
    val title: String, val rows: List<SheetRow>, val start: String = "", val sub: String = "", val name: String = "", val logo: String? = null,
    val background: String? = null, val why: String = "", val about: String = "", val facts: String = "", val note: String = "",
    val loading: Boolean = false, val inside: Boolean = false, val dialog: SheetDialog? = null
)

/** Where a press leads. The page opens it. */
@Serializable data class SheetWay(
    val to: String, val id: String = "", val type: String = "", val name: String = "", val poster: String? = null, val background: String? = null,
    val folder: CollectionFolder? = null, val play: MixPlay? = null, val crew: Boolean = false
)

/** An episode a mix wants to play. */
@Serializable data class MixPlay(
    val mixId: String, val contentId: String, val type: String, val videoId: String, val show: String, val season: Int?, val episode: Int?,
    val title: String, val poster: String?, val background: String?, val logo: String?, val pickSource: Boolean
)

/** A page next to For you: a picture with words, and rows under it. One page (scoutPage.js) draws them all. */
abstract class ScoutSheet {
    protected val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val going = Channel<SheetWay>(Channel.UNLIMITED)
    val ways: Flow<SheetWay> = going.receiveAsFlow()
    abstract val page: Flow<SheetOut>

    protected fun go(way: SheetWay) { going.trySend(way) }
    protected fun goTitle(id: String, series: Boolean, name: String, poster: String?, background: String?) =
        go(SheetWay("title", id, if (series) "series" else "movie", name, poster, background))

    open fun stand(kind: String, key: String) = Unit
    open fun press(kind: String, key: String) = Unit
    open fun given(kind: String, key: String, text: String) = Unit
    /** Whether Back had something to do here. */
    open fun back(): Boolean = false
    open fun shown() = Unit
    open fun hidden() = Unit
    open fun close() = scope.cancel()
}
