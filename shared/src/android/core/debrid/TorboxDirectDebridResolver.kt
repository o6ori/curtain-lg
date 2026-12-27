package com.nuvio.tv.core.debrid

import jvm.*

sealed class DirectDebridResolveResult {
    data class Success(
        val url: String,
        val filename: String?,
        val videoSize: Long?
    ) : DirectDebridResolveResult()

    data object MissingApiKey : DirectDebridResolveResult()
    data object NotCached : DirectDebridResolveResult()
    data object Stale : DirectDebridResolveResult()
    data object Error : DirectDebridResolveResult()

    /** The service will not play this one file; it stays refused until the app is started again. */
    data object FileRefused : DirectDebridResolveResult()

    /** The service turned the account itself away: the key or sign-in no longer works, or the plan has run out. */
    data object AccountRefused : DirectDebridResolveResult()

    /** The service answered "too many requests" or a server fault: the link itself may be fine. */
    data class Busy(val httpStatus: Int) : DirectDebridResolveResult()

    companion object {
        fun busyOrStale(httpStatus: Int): DirectDebridResolveResult = busyOrNull(httpStatus) ?: Stale

        fun busyOrNull(httpStatus: Int): Busy? =
            if (httpStatus == 429 || httpStatus in 500..599) Busy(httpStatus) else null
    }
}
