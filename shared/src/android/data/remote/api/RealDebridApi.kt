package com.nuvio.tv.data.remote.api

import jvm.*

import com.nuvio.tv.data.remote.dto.RealDebridAddTorrentDto
import com.nuvio.tv.data.remote.dto.RealDebridDeviceCodeDto
import com.nuvio.tv.data.remote.dto.RealDebridDeviceCredentialsDto
import com.nuvio.tv.data.remote.dto.RealDebridTokenDto
import com.nuvio.tv.data.remote.dto.RealDebridTorrentListItemDto
import com.nuvio.tv.data.remote.dto.RealDebridTorrentInfoDto
import com.nuvio.tv.data.remote.dto.RealDebridUnrestrictLinkDto
import okhttp3.ResponseBody
import retrofit2.Response

interface RealDebridApi {
        suspend fun getUser(
        authorization: String
    ): Response<ResponseBody>

            suspend fun addMagnet(
        authorization: String,
        magnet: String
    ): Response<RealDebridAddTorrentDto>

        suspend fun getTorrentInfo(
        authorization: String,
        id: String
    ): Response<RealDebridTorrentInfoDto>

            suspend fun selectFiles(
        authorization: String,
        id: String,
        files: String
    ): Response<ResponseBody>

            suspend fun unrestrictLink(
        authorization: String,
        link: String
    ): Response<RealDebridUnrestrictLinkDto>

        suspend fun deleteTorrent(
        authorization: String,
        id: String
    ): Response<ResponseBody>

        suspend fun listTorrents(
        authorization: String,
        limit: Int,
        page: Int = 1
    ): Response<List<RealDebridTorrentListItemDto>>

        suspend fun startDeviceAuthorization(
        clientId: String,
        newCredentials: String = "yes"
    ): Response<RealDebridDeviceCodeDto>

        suspend fun deviceCredentials(
        clientId: String,
        deviceCode: String
    ): Response<RealDebridDeviceCredentialsDto>

            suspend fun token(
        clientId: String,
        clientSecret: String,
        code: String,
        grantType: String = DEVICE_GRANT_TYPE
    ): Response<RealDebridTokenDto>

    companion object {
        const val OAUTH_BASE = "https://api.real-debrid.com/oauth/v2"
        const val OPEN_SOURCE_CLIENT_ID = "X245A4XAIBGVM"
        const val DEVICE_GRANT_TYPE = "http://oauth.net/grant_type/device/1.0"
    }
}
