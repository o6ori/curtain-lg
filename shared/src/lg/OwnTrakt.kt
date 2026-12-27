package com.nuvio.tv.data.repository

import retrofit2.Response

/** The page signs in to Trakt and hands the pass over; without one every lookup is left out. */
class TraktAuthService(private val pass: () -> String?) {
    suspend fun <T> executeAuthorizedRequest(ask: suspend (authorization: String) -> Response<T>): Response<T>? =
        pass()?.let { ask("Bearer $it") }
}
