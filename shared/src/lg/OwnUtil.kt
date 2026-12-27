package com.nuvio.tv.core.util

import android.content.Context
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers

/** The page sets one language for the whole app, so there is nothing to change. */
fun Context.withAppLocale(): Context = this

object ArcDispatchers {
    val background: CoroutineDispatcher = Dispatchers.Default
}

object StartupLatencyTrace {
    fun cold(name: String, detail: String = "") = Unit
    fun coldOnce(name: String, detail: String = "") = Unit
}
