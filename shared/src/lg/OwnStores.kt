package com.nuvio.tv.data.local

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.ShelfPreferences
import com.nuvio.tv.core.poster.CustomPosterScreen
import com.nuvio.tv.domain.model.WatchProgress
import com.nuvio.tv.domain.model.WatchedItem
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.flowOf

/** One set of settings for each feature and profile, named as on the Fire TV. */
class ProfileDataStoreFactory {
    private val stores = HashMap<String, DataStore<Preferences>>()

    fun get(profileId: Int, featureName: String): DataStore<Preferences> {
        val name = if (profileId == 1) featureName else "${featureName}_p$profileId"
        return stores.getOrPut(name) { ShelfPreferences(name) }
    }
}

internal fun ProfileDataStoreFactory.dataOffMain(profileId: Int, featureName: String, lookupDispatcher: CoroutineDispatcher): Flow<Preferences> =
    get(profileId, featureName).data

/** The player and lists of the page are the ones that know what was watched; they hand it over here. */
class WatchedItemsPreferences {
    val watched = MutableStateFlow<Map<Int, List<WatchedItem>>>(emptyMap())
    suspend fun getAllItems(profileId: Int): List<WatchedItem> = watched.value[profileId].orEmpty()
}

/** [others] holds the profiles that watch along on For you. */
class WatchProgressPreferences(private val all: Flow<List<WatchProgress>>) {
    val others = HashMap<Int, List<WatchProgress>>()
    fun observeAllProgress(profileId: Int): Flow<List<WatchProgress>> = others[profileId]?.let { flowOf(it) } ?: all
}

/** No custom poster addresses on LG. */
class LayoutPreferenceDataStore {
    val customPosterUrlPattern: Flow<String> = flowOf("")
    val customPosterEnabledScreens: Flow<Set<CustomPosterScreen>> = flowOf(CustomPosterScreen.ALL)
}
