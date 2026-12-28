package com.nuvio.tv.data.remote.api

import jvm.*

import okhttp3.ResponseBody
import retrofit2.Response

/**
 * LinkSnappy has no public guide; these calls are the ones the open ResolveURL plugin for Kodi uses. After the sign-in
 * only the cookie is sent.
 */
interface LinkSnappyApi {
        suspend fun signIn(
        username: String,
        password: String
    ): Response<ResponseBody>

        suspend fun hashCheck(cookie: String, hash: String): Response<ResponseBody>

        suspend fun addMagnet(cookie: String, magnet: String): Response<ResponseBody>

        suspend fun start(
        cookie: String,
        torrentId: String,
        folderId: String = ""
    ): Response<ResponseBody>

        suspend fun files(cookie: String, torrentId: String): Response<ResponseBody>
}
