package com.nuvio.tv.data.remote.api

import okhttp3.ResponseBody
import retrofit2.Response
import retrofit2.*

class DeepbridApiWeb(private val http: WebHttp, private val base: String) : DeepbridApi {
    override suspend fun getUser(authorization: String): Response<ResponseBody> =
        http.ask("GET", base, "user") { header("Authorization", authorization) }.raw()

    override suspend fun addMagnet(authorization: String, magnet: String): Response<ResponseBody> =
        http.ask("POST", base, "torrents/add") { header("Authorization", authorization); field("magnet", magnet) }.raw()

    override suspend fun torrent(authorization: String, id: String): Response<ResponseBody> =
        http.ask("GET", base, "torrents/info") { header("Authorization", authorization); query("id", id) }.raw()

    override suspend fun listTorrents(authorization: String): Response<ResponseBody> =
        http.ask("GET", base, "torrents/info") { header("Authorization", authorization) }.raw()

    override suspend fun deleteTorrent(authorization: String, id: String): Response<ResponseBody> =
        http.ask("DELETE", base, "torrents/delete/{id}") { header("Authorization", authorization); path("id", id) }.raw()
}
