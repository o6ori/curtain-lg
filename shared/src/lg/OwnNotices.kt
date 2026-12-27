package com.nuvio.tv.data.local

/** Tells the page once that a service took a sign-in back. */
class AuthSessionNoticeDataStore {
    var tell: () -> Unit = {}
    suspend fun markAniListEnded() = tell()
}
