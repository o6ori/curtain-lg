package com.nuvio.tv.core.formatcheck

/** The Fire TV's Format check plays test clips; on LG the TV itself says what it plays. */
data class SavedFormatCheck(val atMs: Long, val withTvAnswers: Boolean, val audioRouteKey: String?, val results: List<ClipResult>)
