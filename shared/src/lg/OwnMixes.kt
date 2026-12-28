package com.nuvio.tv.core.scout

import android.content.Context
import com.nuvio.tv.R
import com.nuvio.tv.core.catalog.BuiltInCatalogProvider
import com.nuvio.tv.core.ratinglimit.RatingLimitGate
import com.nuvio.tv.data.local.ScoutMixStore
import com.nuvio.tv.data.local.ScoutStore
import com.nuvio.tv.domain.model.Addon
import com.nuvio.tv.domain.model.CatalogRow
import com.nuvio.tv.domain.model.Collection
import com.nuvio.tv.domain.model.CollectionFolder
import com.nuvio.tv.domain.model.PosterShape
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map

/**
 * The saved mixes as a row on Home. The Fire TV app draws a deck of cards for each; here a tile is the first picture of
 * the mix, and the way to all mixes is the For you page.
 */
class ScoutMixCatalogProvider(private val context: Context, store: ScoutMixStore, scout: ScoutStore, gate: RatingLimitGate) : BuiltInCatalogProvider {
    override val addons: Flow<List<Addon>> = flowOf(emptyList())

    override val collections: Flow<List<Collection>> =
        combine(store.mixes, scout.profile.map { it.settings.mixesRow }.distinctUntilChanged(), gate.limits) { saved, shown, _ ->
            val limit = scoutLimit(context)
            val mixes = saved.map { it.fittingLimit(limit) }.filter { it.shows.isNotEmpty() }
            if (mixes.isEmpty() || !shown) emptyList() else listOf(
                Collection(
                    id = COLLECTION_ID, title = context.getString(R.string.scout_mixes_title), showAllTab = false,
                    folders = mixes.map { mix ->
                        CollectionFolder(
                            id = mix.id, title = mix.name, coverImageUrl = mix.shows.firstNotNullOfOrNull { it.backdrop ?: it.poster },
                            heroBackdropUrl = mix.shows.firstNotNullOfOrNull { it.backdrop }, tileShape = PosterShape.LANDSCAPE
                        )
                    }
                )
            )
        }.distinctUntilChanged()

    override val defaultFirstKeys: List<String> get() = listOf("collection_$COLLECTION_ID")
    override val defaultFirstRank: Int get() = 0
    override fun handles(baseUrl: String?): Boolean = false
    override fun ownsAddon(addonId: String?): Boolean = false
    override suspend fun catalog(
        addonBaseUrl: String, addonId: String, addonName: String, catalogId: String, catalogName: String, type: String, skip: Int,
        extraArgs: Map<String, String>, posterPattern: String
    ): CatalogRow = throw UnsupportedOperationException("Mixes have no list of titles")

    companion object {
        const val COLLECTION_ID = "scout_mixes"
    }
}
