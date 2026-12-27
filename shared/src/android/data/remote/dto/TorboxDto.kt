package com.nuvio.tv.data.remote.dto

import jvm.*


@kotlinx.serialization.Serializable
data class TorboxEnvelopeDto<T>(
    @kotlinx.serialization.SerialName("success") val success: Boolean? = null,
    @kotlinx.serialization.SerialName("data") val data: T? = null,
    @kotlinx.serialization.SerialName("error") val error: String? = null,
    @kotlinx.serialization.SerialName("detail") val detail: String? = null
)

@kotlinx.serialization.Serializable
data class TorboxCreateTorrentDataDto(
    @kotlinx.serialization.SerialName("torrent_id") val torrentId: Int? = null,
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("hash") val hash: String? = null,
    @kotlinx.serialization.SerialName("auth_id") val authId: String? = null
) {
    fun resolvedTorrentId(): Int? = torrentId ?: id
}

@kotlinx.serialization.Serializable
data class TorboxTorrentDataDto(
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("hash") val hash: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("files") val files: List<TorboxTorrentFileDto>? = null,
    @kotlinx.serialization.SerialName("created_at") val createdAt: String? = null
)

@kotlinx.serialization.Serializable
data class TorboxTorrentFileDto(
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("short_name") val shortName: String? = null,
    @kotlinx.serialization.SerialName("absolute_path") val absolutePath: String? = null,
    @kotlinx.serialization.SerialName("mimetype") val mimeType: String? = null,
    @kotlinx.serialization.SerialName("size") val size: Long? = null
) {
    fun displayName(): String = listOfNotNull(shortName, name?.substringAfterLast('/'), absolutePath?.substringAfterLast('/'))
        .firstOrNull { it.isNotBlank() }
        .orEmpty()
}

data class TorboxCloudItemDto(
    @kotlinx.serialization.SerialName("id") val id: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("hash") val hash: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("state") val state: String? = null,
    @kotlinx.serialization.SerialName("download_state") val downloadState: String? = null,
    @kotlinx.serialization.SerialName("progress") val progress: Double? = null,
    @kotlinx.serialization.SerialName("download_progress") val downloadProgress: Double? = null,
    @kotlinx.serialization.SerialName("size") val size: Long? = null,
    @kotlinx.serialization.SerialName("total_size") val totalSize: Long? = null,
    @kotlinx.serialization.SerialName("files") val files: List<TorboxCloudFileDto>? = null
)

data class TorboxCloudFileDto(
    @kotlinx.serialization.SerialName("id") val id: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("short_name") val shortName: String? = null,
    @kotlinx.serialization.SerialName("absolute_path") val absolutePath: String? = null,
    @kotlinx.serialization.SerialName("mimetype") val mimeType: String? = null,
    @kotlinx.serialization.SerialName("mime_type") val mimeTypeAlt: String? = null,
    @kotlinx.serialization.SerialName("size") val size: Long? = null
)

@kotlinx.serialization.Serializable
data class TorboxCheckCachedRequestDto(
    @kotlinx.serialization.SerialName("hashes") val hashes: List<String>
)

@kotlinx.serialization.Serializable
data class TorboxControlTorrentRequestDto(
    @kotlinx.serialization.SerialName("torrent_id") val torrentId: Int,
    @kotlinx.serialization.SerialName("operation") val operation: String
)

@kotlinx.serialization.Serializable
data class TorboxCachedItemDto(
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("size") val size: Long? = null,
    @kotlinx.serialization.SerialName("hash") val hash: String? = null
)

@kotlinx.serialization.Serializable
data class TorboxDeviceAuthorizationDto(
    @kotlinx.serialization.SerialName("device_code") val deviceCode: String? = null,
    @kotlinx.serialization.SerialName("code") val code: String? = null,
    @kotlinx.serialization.SerialName("verification_url") val verificationUrl: String? = null,
    @kotlinx.serialization.SerialName("friendly_verification_url") val friendlyVerificationUrl: String? = null,
    @kotlinx.serialization.SerialName("interval") val interval: Int? = null,
    @kotlinx.serialization.SerialName("expires_at") val expiresAt: String? = null
)

@kotlinx.serialization.Serializable
data class TorboxDeviceTokenRequestDto(
    @kotlinx.serialization.SerialName("device_code") val deviceCode: String
)

@kotlinx.serialization.Serializable
data class TorboxDeviceTokenDto(
    @kotlinx.serialization.SerialName("access_token") val accessToken: String? = null,
    @kotlinx.serialization.SerialName("token_type") val tokenType: String? = null
)
