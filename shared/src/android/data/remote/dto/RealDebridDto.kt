package com.nuvio.tv.data.remote.dto

import jvm.*


@kotlinx.serialization.Serializable
data class RealDebridAddTorrentDto(
    @kotlinx.serialization.SerialName("id") val id: String? = null,
    @kotlinx.serialization.SerialName("uri") val uri: String? = null
)

@kotlinx.serialization.Serializable
data class RealDebridTorrentInfoDto(
    @kotlinx.serialization.SerialName("id") val id: String? = null,
    @kotlinx.serialization.SerialName("filename") val filename: String? = null,
    @kotlinx.serialization.SerialName("original_filename") val originalFilename: String? = null,
    @kotlinx.serialization.SerialName("hash") val hash: String? = null,
    @kotlinx.serialization.SerialName("bytes") val bytes: Long? = null,
    @kotlinx.serialization.SerialName("original_bytes") val originalBytes: Long? = null,
    @kotlinx.serialization.SerialName("host") val host: String? = null,
    @kotlinx.serialization.SerialName("split") val split: Int? = null,
    @kotlinx.serialization.SerialName("progress") val progress: Int? = null,
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("files") val files: List<RealDebridTorrentFileDto>? = null,
    @kotlinx.serialization.SerialName("links") val links: List<String>? = null
)

@kotlinx.serialization.Serializable
data class RealDebridTorrentFileDto(
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("path") val path: String? = null,
    @kotlinx.serialization.SerialName("bytes") val bytes: Long? = null,
    @kotlinx.serialization.SerialName("selected") val selected: Int? = null
) {
    fun displayName(): String = path.orEmpty().substringAfterLast('/').ifBlank { path.orEmpty() }
}

@kotlinx.serialization.Serializable
data class RealDebridUnrestrictLinkDto(
    @kotlinx.serialization.SerialName("id") val id: String? = null,
    @kotlinx.serialization.SerialName("filename") val filename: String? = null,
    @kotlinx.serialization.SerialName("mimeType") val mimeType: String? = null,
    @kotlinx.serialization.SerialName("filesize") val filesize: Long? = null,
    @kotlinx.serialization.SerialName("link") val link: String? = null,
    @kotlinx.serialization.SerialName("host") val host: String? = null,
    @kotlinx.serialization.SerialName("chunks") val chunks: Int? = null,
    @kotlinx.serialization.SerialName("crc") val crc: Int? = null,
    @kotlinx.serialization.SerialName("download") val download: String? = null,
    @kotlinx.serialization.SerialName("streamable") val streamable: Int? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null
)

@kotlinx.serialization.Serializable
data class RealDebridTorrentListItemDto(
    @kotlinx.serialization.SerialName("id") val id: String? = null,
    @kotlinx.serialization.SerialName("filename") val filename: String? = null,
    @kotlinx.serialization.SerialName("hash") val hash: String? = null,
    @kotlinx.serialization.SerialName("bytes") val bytes: Long? = null,
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("added") val added: String? = null,
    @kotlinx.serialization.SerialName("links") val links: List<String>? = null
)

@kotlinx.serialization.Serializable
data class RealDebridDeviceCodeDto(
    @kotlinx.serialization.SerialName("device_code") val deviceCode: String? = null,
    @kotlinx.serialization.SerialName("user_code") val userCode: String? = null,
    @kotlinx.serialization.SerialName("interval") val interval: Int? = null,
    @kotlinx.serialization.SerialName("expires_in") val expiresIn: Int? = null,
    @kotlinx.serialization.SerialName("verification_url") val verificationUrl: String? = null,
    @kotlinx.serialization.SerialName("direct_verification_url") val directVerificationUrl: String? = null
)

@kotlinx.serialization.Serializable
data class RealDebridDeviceCredentialsDto(
    @kotlinx.serialization.SerialName("client_id") val clientId: String? = null,
    @kotlinx.serialization.SerialName("client_secret") val clientSecret: String? = null
)

@kotlinx.serialization.Serializable
data class RealDebridTokenDto(
    @kotlinx.serialization.SerialName("access_token") val accessToken: String? = null,
    @kotlinx.serialization.SerialName("expires_in") val expiresIn: Long? = null,
    @kotlinx.serialization.SerialName("token_type") val tokenType: String? = null,
    @kotlinx.serialization.SerialName("refresh_token") val refreshToken: String? = null
)
