package com.nuvio.tv.ui.components.posteroptions

import com.nuvio.tv.domain.model.MetaPreview
import kotlinx.coroutines.CancellationException
import lg.PageAsk

/** My List and what was watched are the page's own, so it does the marking. Whether it was done. */
class PosterOptionsController {
    suspend fun setSaved(preview: MetaPreview, on: Boolean): Boolean = mark("saved", preview, on)
    suspend fun setWatched(preview: MetaPreview, on: Boolean): Boolean = mark("watched", preview, on)

    private suspend fun mark(what: String, preview: MetaPreview, on: Boolean): Boolean = try {
        PageAsk.mark(what, preview, on)
    } catch (stopped: CancellationException) {
        throw stopped
    } catch (_: Throwable) {
        false
    }
}
