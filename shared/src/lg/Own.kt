/** Curtain for LG's own, smaller versions of parts the shared code leans on. */
package com.nuvio.tv

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

object BuildConfig {
    const val VERSION_NAME = "1"
    const val TMDB_API_KEY = ""
    const val PREMIUMIZE_CLIENT_ID = ""
    const val SCOUT_ENABLED = true
    const val DEBUG = false
}

object LocaleCache {
    const val UNSET = "__UNSET__"
    private val tag = MutableStateFlow(UNSET)
    val tags: StateFlow<String> = tag
    var localeTag: String
        get() = tag.value
        set(value) { tag.value = value }
}
