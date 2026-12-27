package com.nuvio.tv.core.player

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/** Heavy lookups wait while a film is open; the page says when one is. */
object PlayerSessionTracker {
    private val open = MutableStateFlow(false)
    val isSessionOpen: StateFlow<Boolean> = open
    fun set(value: Boolean) { open.value = value }
}

class ScreensaverController {
    val playbackActive: StateFlow<Boolean> get() = PlayerSessionTracker.isSessionOpen
}

object MemoryPressure {
    fun addListener(minLevel: Int, listener: (Int) -> Unit) = Unit
}

object BufferSizing {
    /** What webOS gives an app does not tell, so only a TV that calls itself small counts. */
    fun isOneGbBox(totalMem: Long, lowRamDevice: Boolean): Boolean = lowRamDevice
}
