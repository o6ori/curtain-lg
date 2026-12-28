package com.nuvio.tv.data.remote.api

import okhttp3.ResponseBody
import retrofit2.Response
import retrofit2.*

class LinkSnappyApiWeb(private val http: WebHttp, private val base: String) : LinkSnappyApi {
    override suspend fun signIn(username: String, password: String): Response<ResponseBody> =
        http.ask("GET", base, "AUTHENTICATE") { query("username", username); query("password", password) }.raw()

    override suspend fun hashCheck(cookie: String, hash: String): Response<ResponseBody> =
        http.ask("GET", base, "torrents/HASHCHECK") { header("Cookie", cookie); query("hash", hash) }.raw()

    override suspend fun addMagnet(cookie: String, magnet: String): Response<ResponseBody> =
        http.ask("GET", base, "torrents/ADDMAGNET") { header("Cookie", cookie); query("magnetlinks", magnet) }.raw()

    override suspend fun start(cookie: String, torrentId: String, folderId: String): Response<ResponseBody> =
        http.ask("GET", base, "torrents/START") { header("Cookie", cookie); query("tid", torrentId); query("fid", folderId) }.raw()

    override suspend fun files(cookie: String, torrentId: String): Response<ResponseBody> =
        http.ask("GET", base, "torrents/FILES") { header("Cookie", cookie); query("id", torrentId) }.raw()
}
