package com.nuvio.tv.data.local

import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow

enum class StreamAutoPlayMode { MANUAL, FIRST_STREAM, REGEX_MATCH, QUALITY_RANK }
enum class StreamListSort { SOURCE_ORDER, BEST_QUALITY_FIRST, RESOLUTION_THEN_SIZE }
enum class StreamAutoPlaySource { ALL_SOURCES, INSTALLED_ADDONS_ONLY, ENABLED_PLUGINS_ONLY }

/** What the source rules need of the player's settings; the page keeps the rest itself. */
data class PlayerSettings(
    val streamAutoPlayMode: StreamAutoPlayMode = StreamAutoPlayMode.QUALITY_RANK,
    val streamAutoPlaySource: StreamAutoPlaySource = StreamAutoPlaySource.ALL_SOURCES,
    val streamAutoPlaySelectedAddons: Set<String> = emptySet(),
    val streamAutoPlaySelectedPlugins: Set<String> = emptySet(),
    val streamAutoPlayRegex: String = "",
    val streamListSort: StreamListSort = StreamListSort.BEST_QUALITY_FIRST,
    /** How long the page waits for links before it plays the best one. */
    val streamAutoPlayTimeoutSeconds: Int = 3,
    val addonStreamTimeoutSeconds: Int = 60,
    val pluginSearchTimeoutSeconds: Int = 45,
    /** After so many episodes in a row a mix waits for somebody to press Play. */
    val stillWatchingEnabled: Boolean = true,
    val stillWatchingEpisodeThreshold: Int = 3
) {
    companion object {
        const val STREAM_AUTOPLAY_TIMEOUT_UNLIMITED = Int.MAX_VALUE
        val STREAM_AUTOPLAY_TIMEOUT_VALUES = listOf(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 25, 30, STREAM_AUTOPLAY_TIMEOUT_UNLIMITED)
        val ADDON_STREAM_TIMEOUT_VALUES = listOf(10, 15, 20, 30, 45, 60)
        val PLUGIN_SEARCH_TIMEOUT_VALUES = listOf(20, 30, 45, 60, 90, 120)
    }
}

/** Filled by the page. Every install of the LG app is a new one, so its style of choosing starts as Recommended. */
class PlayerSettingsDataStore {
    val now = MutableStateFlow(PlayerSettings())
    val playerSettings: Flow<PlayerSettings> get() = now
    suspend fun isUntouched(): Boolean = true
    suspend fun seedOriginalAudioFirst(deviceLanguage: String?) = Unit
}
