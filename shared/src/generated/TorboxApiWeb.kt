package com.nuvio.tv.data.remote.api

import com.nuvio.tv.data.remote.dto.TorboxCreateTorrentDataDto
import com.nuvio.tv.data.remote.dto.TorboxCloudItemDto
import com.nuvio.tv.data.remote.dto.TorboxCachedItemDto
import com.nuvio.tv.data.remote.dto.TorboxCheckCachedRequestDto
import com.nuvio.tv.data.remote.dto.TorboxControlTorrentRequestDto
import com.nuvio.tv.data.remote.dto.TorboxDeviceAuthorizationDto
import com.nuvio.tv.data.remote.dto.TorboxDeviceTokenDto
import com.nuvio.tv.data.remote.dto.TorboxDeviceTokenRequestDto
import com.nuvio.tv.data.remote.dto.TorboxEnvelopeDto
import com.nuvio.tv.data.remote.dto.TorboxTorrentDataDto
import okhttp3.RequestBody
import okhttp3.ResponseBody
import retrofit2.Response
import retrofit2.*

class TorboxApiWeb(private val http: WebHttp, private val base: String) : TorboxApi {
    override suspend fun getUser(authorization: String): Response<ResponseBody> =
        http.ask("GET", base, "v1/api/user/me") { header("Authorization", authorization) }.raw()

    override suspend fun startDeviceAuthorization(appName: String): Response<TorboxEnvelopeDto<TorboxDeviceAuthorizationDto>> =
        http.ask("GET", base, "v1/api/user/auth/device/start") { query("app", appName) }.answer<TorboxEnvelopeDto<TorboxDeviceAuthorizationDto>>()

    override suspend fun redeemDeviceAuthorization(body: TorboxDeviceTokenRequestDto): Response<TorboxEnvelopeDto<TorboxDeviceTokenDto>> =
        http.ask("POST", base, "v1/api/user/auth/device/token") { json(body) }.answer<TorboxEnvelopeDto<TorboxDeviceTokenDto>>()

    override suspend fun checkCached(authorization: String, format: String, body: TorboxCheckCachedRequestDto): Response<TorboxEnvelopeDto<Map<String, TorboxCachedItemDto>>> =
        http.ask("POST", base, "v1/api/torrents/checkcached") { header("Authorization", authorization); query("format", format); json(body) }.answer<TorboxEnvelopeDto<Map<String, TorboxCachedItemDto>>>()

    override suspend fun createTorrent(authorization: String, magnet: RequestBody, addOnlyIfCached: RequestBody, allowZip: RequestBody): Response<TorboxEnvelopeDto<TorboxCreateTorrentDataDto>> =
        http.ask("POST", base, "v1/api/torrents/createtorrent") { header("Authorization", authorization); field("magnet", magnet); field("add_only_if_cached", addOnlyIfCached); field("allow_zip", allowZip) }.answer<TorboxEnvelopeDto<TorboxCreateTorrentDataDto>>()

    override suspend fun controlTorrent(authorization: String, body: TorboxControlTorrentRequestDto): Response<TorboxEnvelopeDto<Any>> =
        http.ask("POST", base, "v1/api/torrents/controltorrent") { header("Authorization", authorization); json(body) }.answer<TorboxEnvelopeDto<Any>>()

    override suspend fun getTorrent(authorization: String, id: Int, bypassCache: Boolean): Response<TorboxEnvelopeDto<TorboxTorrentDataDto>> =
        http.ask("GET", base, "v1/api/torrents/mylist") { header("Authorization", authorization); query("id", id); query("bypass_cache", bypassCache) }.answer<TorboxEnvelopeDto<TorboxTorrentDataDto>>()

    override suspend fun listCloudTorrents(authorization: String): Response<TorboxEnvelopeDto<List<TorboxCloudItemDto>>> =
        http.ask("GET", base, "v1/api/torrents/mylist") { header("Authorization", authorization) }.answer<TorboxEnvelopeDto<List<TorboxCloudItemDto>>>()

    override suspend fun listTorrents(authorization: String, bypassCache: Boolean, offset: Int, limit: Int): Response<TorboxEnvelopeDto<List<TorboxCloudItemDto>>> =
        http.ask("GET", base, "v1/api/torrents/mylist") { header("Authorization", authorization); query("bypass_cache", bypassCache); query("offset", offset); query("limit", limit) }.answer<TorboxEnvelopeDto<List<TorboxCloudItemDto>>>()

    override suspend fun listCloudUsenet(authorization: String): Response<TorboxEnvelopeDto<List<TorboxCloudItemDto>>> =
        http.ask("GET", base, "v1/api/usenet/mylist") { header("Authorization", authorization) }.answer<TorboxEnvelopeDto<List<TorboxCloudItemDto>>>()

    override suspend fun listCloudWebDownloads(authorization: String): Response<TorboxEnvelopeDto<List<TorboxCloudItemDto>>> =
        http.ask("GET", base, "v1/api/webdl/mylist") { header("Authorization", authorization) }.answer<TorboxEnvelopeDto<List<TorboxCloudItemDto>>>()

    override suspend fun requestDownloadLink(authorization: String, token: String, torrentId: Int, fileId: Int?, zipLink: Boolean, redirect: Boolean, appendName: Boolean): Response<TorboxEnvelopeDto<String>> =
        http.ask("GET", base, "v1/api/torrents/requestdl") { header("Authorization", authorization); query("token", token); query("torrent_id", torrentId); query("file_id", fileId); query("zip_link", zipLink); query("redirect", redirect); query("append_name", appendName) }.answer<TorboxEnvelopeDto<String>>()

    override suspend fun requestCloudTorrentDownloadLink(authorization: String, token: String, torrentId: String, fileId: String?, zipLink: Boolean, redirect: Boolean, appendName: Boolean): Response<TorboxEnvelopeDto<String>> =
        http.ask("GET", base, "v1/api/torrents/requestdl") { header("Authorization", authorization); query("token", token); query("torrent_id", torrentId); query("file_id", fileId); query("zip_link", zipLink); query("redirect", redirect); query("append_name", appendName) }.answer<TorboxEnvelopeDto<String>>()

    override suspend fun requestCloudUsenetDownloadLink(authorization: String, token: String, usenetId: String, fileId: String?, zipLink: Boolean, redirect: Boolean, appendName: Boolean): Response<TorboxEnvelopeDto<String>> =
        http.ask("GET", base, "v1/api/usenet/requestdl") { header("Authorization", authorization); query("token", token); query("usenet_id", usenetId); query("file_id", fileId); query("zip_link", zipLink); query("redirect", redirect); query("append_name", appendName) }.answer<TorboxEnvelopeDto<String>>()

    override suspend fun requestCloudWebDownloadLink(authorization: String, token: String, webId: String, fileId: String?, zipLink: Boolean, redirect: Boolean, appendName: Boolean): Response<TorboxEnvelopeDto<String>> =
        http.ask("GET", base, "v1/api/webdl/requestdl") { header("Authorization", authorization); query("token", token); query("web_id", webId); query("file_id", fileId); query("zip_link", zipLink); query("redirect", redirect); query("append_name", appendName) }.answer<TorboxEnvelopeDto<String>>()
}
