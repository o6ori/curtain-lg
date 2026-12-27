/** The rows of the pages, as far as the rules for which page holds what (HomeShelf.kt) look at them. */
package com.nuvio.tv.ui.screens.home

import com.nuvio.tv.domain.model.MetaPreview
import com.nuvio.tv.domain.model.WatchProgress
import com.nuvio.tv.ui.util.StableList

internal const val MODERN_CONTINUE_WATCHING_ROW_KEY = "continue_watching"
internal const val MODERN_UPCOMING_ROW_KEY = "upcoming_section"

sealed class ModernPayload {
    class ContinueWatching(val item: ContinueWatchingItem) : ModernPayload()
    class Catalog(val itemId: String, val itemType: String) : ModernPayload()
    class CollectionFolder : ModernPayload()
}

sealed class ContinueWatchingItem {
    class InProgress(val progress: WatchProgress) : ContinueWatchingItem()
    class NextUp(val info: Info) : ContinueWatchingItem()
    class Info(val contentType: String)
}

class ModernCarouselItem(val payload: ModernPayload, val preview: MetaPreview?)

data class HeroCarouselRow(
    val key: String,
    val title: String,
    val items: StableList<ModernCarouselItem>,
    val catalogId: String? = null,
    val addonId: String? = null,
    val apiType: String? = null,
    val isLoading: Boolean = false,
    val titleOnItsPage: String? = null
)

class CarouselRowLookups
internal fun buildCarouselRowLookups(rows: List<HeroCarouselRow>) = CarouselRowLookups()
class ModernHomePresentationState(val rows: StableList<HeroCarouselRow> = StableList(), val lookups: CarouselRowLookups = CarouselRowLookups())
