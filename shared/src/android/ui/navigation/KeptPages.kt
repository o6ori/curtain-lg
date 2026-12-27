package com.nuvio.tv.ui.navigation

import jvm.*

import kotlinx.coroutines.delay

internal object RemoteIdle {
    @Volatile internal var lastKeyAtMs = 0L
    fun onKey() { lastKeyAtMs = android.os.SystemClock.uptimeMillis() }
    fun forMs(): Long = android.os.SystemClock.uptimeMillis() - lastKeyAtMs

    /** Until the remote has been left alone for [ms], for work that nobody waits for. */
    suspend fun await(ms: Long) {
        while (true) {
            val left = ms - forMs()
            if (left <= 0) return
            delay(left.coerceAtMost(ms))
        }
    }
}
