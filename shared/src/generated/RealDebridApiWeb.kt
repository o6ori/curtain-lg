package com.nuvio.tv.data.remote.api

import com.nuvio.tv.data.remote.dto.RealDebridAddTorrentDto
import com.nuvio.tv.data.remote.dto.RealDebridDeviceCodeDto
import com.nuvio.tv.data.remote.dto.RealDebridDeviceCredentialsDto
import com.nuvio.tv.data.remote.dto.RealDebridTokenDto
import com.nuvio.tv.data.remote.dto.RealDebridTorrentListItemDto
import com.nuvio.tv.data.remote.dto.RealDebridTorrentInfoDto
import com.nuvio.tv.data.remote.dto.RealDebridUnrestrictLinkDto
import okhttp3.ResponseBody
import retrofit2.Response
import retrofit2.*

class RealDebridApiWeb(private val http: WebHttp, private val base: String) : RealDebridApi {
    override suspend fun getUser(authorization: String): Response<ResponseBody> =
        http.ask("GET", base, "user") { header("Authorization", authorization) }.raw()

    override suspend fun addMagnet(authorization: String, magnet: String): Response<RealDebridAddTorrentDto> =
        http.ask("POST", base, "torrents/addMagnet") { header("Authorization", authorization); field("magnet", magnet) }.answer<RealDebridAddTorrentDto>()

    override suspend fun getTorrentInfo(authorization: String, id: String): Response<RealDebridTorrentInfoDto> =
        http.ask("GET", base, "torrents/info/{id}") { header("Authorization", authorization); path("id", id) }.answer<RealDebridTorrentInfoDto>()

    override suspend fun selectFiles(authorization: String, id: String, files: String): Response<ResponseBody> =
        http.ask("POST", base, "torrents/selectFiles/{id}") { header("Authorization", authorization); path("id", id); field("files", files) }.raw()

    override suspend fun unrestrictLink(authorization: String, link: String): Response<RealDebridUnrestrictLinkDto> =
        http.ask("POST", base, "unrestrict/link") { header("Authorization", authorization); field("link", link) }.answer<RealDebridUnrestrictLinkDto>()

    override suspend fun deleteTorrent(authorization: String, id: String): Response<ResponseBody> =
        http.ask("DELETE", base, "torrents/delete/{id}") { header("Authorization", authorization); path("id", id) }.raw()

    override suspend fun listTorrents(authorization: String, limit: Int, page: Int): Response<List<RealDebridTorrentListItemDto>> =
        http.ask("GET", base, "torrents") { header("Authorization", authorization); query("limit", limit); query("page", page) }.answer<List<RealDebridTorrentListItemDto>>()

    override suspend fun startDeviceAuthorization(clientId: String, newCredentials: String): Response<RealDebridDeviceCodeDto> =
        http.ask("GET", base, "\$OAUTH_BASE/device/code") { query("client_id", clientId); query("new_credentials", newCredentials) }.answer<RealDebridDeviceCodeDto>()

    override suspend fun deviceCredentials(clientId: String, deviceCode: String): Response<RealDebridDeviceCredentialsDto> =
        http.ask("GET", base, "\$OAUTH_BASE/device/credentials") { query("client_id", clientId); query("code", deviceCode) }.answer<RealDebridDeviceCredentialsDto>()

    override suspend fun token(clientId: String, clientSecret: String, code: String, grantType: String): Response<RealDebridTokenDto> =
        http.ask("POST", base, "\$OAUTH_BASE/token") { field("client_id", clientId); field("client_secret", clientSecret); field("code", code); field("grant_type", grantType) }.answer<RealDebridTokenDto>()
}
