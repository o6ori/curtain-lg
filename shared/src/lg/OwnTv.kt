package com.nuvio.tv.core.streamrules

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/** What this TV plays; the page asks webOS and says so with [know]. */
class DeviceFactsSource {
    private val made = MutableStateFlow<DeviceFacts?>(null)
    val facts: StateFlow<DeviceFacts?> = made

    internal fun know(tv: lg.TvIn, atMs: Long) {
        val screen = ScreenFacts(known = true, tv.dolbyVision, tv.hdr10, tv.hdr10Plus, tv.hlg)
        val sound = SoundFacts(tv.dd, tv.ddp, tv.trueHd, tv.dts, tv.dtsHd, tv.channels)
        made.value = DeviceFactsBuilder.build(null, screen, sound, tv.mbps?.let { SpeedFacts(it, tv.steady, atMs) }, tv.lowMemory, atMs)
            .copy(codecs = tv.codecs, hi10p = tv.hi10p)
    }

    suspend fun installedWithStreamChoice(): Boolean = true
}
