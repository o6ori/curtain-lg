package com.nuvio.tv.core.debrid

import retrofit2.Response

/** Real-Debrid runs on the other half of the app here, so its account list is not read by this one. */
class RealDebridAuth {
    suspend fun <T> call(stored: String, ask: suspend (String) -> Response<T>): Response<T>? = null
}
