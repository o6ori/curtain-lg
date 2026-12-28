package com.nuvio.tv.data.remote.api

import jvm.*

import okhttp3.ResponseBody
import retrofit2.Response

/** https://www.deepbrid.com/api-docs. The guide does not show every answer in full, so they are read leniently. */
interface DeepbridApi {
        suspend fun getUser(authorization: String): Response<ResponseBody>

            suspend fun addMagnet(
        authorization: String,
        magnet: String
    ): Response<ResponseBody>

        suspend fun torrent(
        authorization: String,
        id: String
    ): Response<ResponseBody>

        suspend fun listTorrents(authorization: String): Response<ResponseBody>

        suspend fun deleteTorrent(
        authorization: String,
        id: String
    ): Response<ResponseBody>
}
