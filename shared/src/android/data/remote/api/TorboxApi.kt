package com.nuvio.tv.data.remote.api

import jvm.*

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

interface TorboxApi {
        suspend fun getUser(
        authorization: String
    ): Response<ResponseBody>

        suspend fun startDeviceAuthorization(
        appName: String
    ): Response<TorboxEnvelopeDto<TorboxDeviceAuthorizationDto>>

        suspend fun redeemDeviceAuthorization(
        body: TorboxDeviceTokenRequestDto
    ): Response<TorboxEnvelopeDto<TorboxDeviceTokenDto>>

        suspend fun checkCached(
        authorization: String,
        format: String = "object",
        body: TorboxCheckCachedRequestDto
    ): Response<TorboxEnvelopeDto<Map<String, TorboxCachedItemDto>>>

            suspend fun createTorrent(
        authorization: String,
        magnet: RequestBody,
        addOnlyIfCached: RequestBody,
        allowZip: RequestBody
    ): Response<TorboxEnvelopeDto<TorboxCreateTorrentDataDto>>

        suspend fun controlTorrent(
        authorization: String,
        body: TorboxControlTorrentRequestDto
    ): Response<TorboxEnvelopeDto<Any>>

        suspend fun getTorrent(
        authorization: String,
        id: Int,
        bypassCache: Boolean = true
    ): Response<TorboxEnvelopeDto<TorboxTorrentDataDto>>

        suspend fun listCloudTorrents(
        authorization: String
    ): Response<TorboxEnvelopeDto<List<TorboxCloudItemDto>>>

        suspend fun listTorrents(
        authorization: String,
        bypassCache: Boolean,
        offset: Int,
        limit: Int
    ): Response<TorboxEnvelopeDto<List<TorboxCloudItemDto>>>

        suspend fun listCloudUsenet(
        authorization: String
    ): Response<TorboxEnvelopeDto<List<TorboxCloudItemDto>>>

        suspend fun listCloudWebDownloads(
        authorization: String
    ): Response<TorboxEnvelopeDto<List<TorboxCloudItemDto>>>

        suspend fun requestDownloadLink(
        authorization: String,
        token: String,
        torrentId: Int,
        fileId: Int?,
        zipLink: Boolean = false,
        redirect: Boolean = false,
        appendName: Boolean = false
    ): Response<TorboxEnvelopeDto<String>>

        suspend fun requestCloudTorrentDownloadLink(
        authorization: String,
        token: String,
        torrentId: String,
        fileId: String?,
        zipLink: Boolean = false,
        redirect: Boolean = false,
        appendName: Boolean = false
    ): Response<TorboxEnvelopeDto<String>>

        suspend fun requestCloudUsenetDownloadLink(
        authorization: String,
        token: String,
        usenetId: String,
        fileId: String?,
        zipLink: Boolean = false,
        redirect: Boolean = false,
        appendName: Boolean = false
    ): Response<TorboxEnvelopeDto<String>>

        suspend fun requestCloudWebDownloadLink(
        authorization: String,
        token: String,
        webId: String,
        fileId: String?,
        zipLink: Boolean = false,
        redirect: Boolean = false,
        appendName: Boolean = false
    ): Response<TorboxEnvelopeDto<String>>
}
