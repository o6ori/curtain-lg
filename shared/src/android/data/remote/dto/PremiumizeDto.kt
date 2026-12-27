package com.nuvio.tv.data.remote.dto

import jvm.*


@kotlinx.serialization.Serializable
data class PremiumizeAccountInfoDto(
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("message") val message: String? = null,
    @kotlinx.serialization.SerialName("code") val code: String? = null,
    @kotlinx.serialization.SerialName("customer_id") val customerId: String? = null,
    @kotlinx.serialization.SerialName("premium_until") val premiumUntil: Long? = null,
    @kotlinx.serialization.SerialName("limit_used") val limitUsed: Double? = null,
    @kotlinx.serialization.SerialName("booster_points") val boosterPoints: Int? = null
)

@kotlinx.serialization.Serializable
data class PremiumizeDirectDownloadDto(
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("message") val message: String? = null,
    @kotlinx.serialization.SerialName("code") val code: String? = null,
    @kotlinx.serialization.SerialName("content") val content: List<PremiumizeDirectDownloadFileDto>? = null
)

@kotlinx.serialization.Serializable
data class PremiumizeDirectDownloadFileDto(
    @kotlinx.serialization.SerialName("path") val path: String? = null,
    @kotlinx.serialization.SerialName("size") val size: Long? = null,
    @kotlinx.serialization.SerialName("link") val link: String? = null
) {
    fun displayName(): String =
        path.orEmpty().substringAfterLast('/').substringAfterLast('\\').ifBlank { path.orEmpty() }
}

@kotlinx.serialization.Serializable
data class PremiumizeCacheCheckDto(
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("message") val message: String? = null,
    @kotlinx.serialization.SerialName("code") val code: String? = null,
    @kotlinx.serialization.SerialName("response") val response: List<Boolean>? = null,
    @kotlinx.serialization.SerialName("filename") val filename: List<String?>? = null,
    @kotlinx.serialization.SerialName("filesize") val filesize: List<Long?>? = null
)

@kotlinx.serialization.Serializable
data class PremiumizeItemListAllDto(
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("message") val message: String? = null,
    @kotlinx.serialization.SerialName("code") val code: String? = null,
    @kotlinx.serialization.SerialName("files") val files: List<PremiumizeCloudFileDto>? = null
)

@kotlinx.serialization.Serializable
data class PremiumizeCloudFileDto(
    @kotlinx.serialization.SerialName("id") val id: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("path") val path: String? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("size") val size: Long? = null,
    @kotlinx.serialization.SerialName("created_at") val createdAt: Long? = null,
    @kotlinx.serialization.SerialName("mime_type") val mimeType: String? = null,
    @kotlinx.serialization.SerialName("link") val link: String? = null
)

@kotlinx.serialization.Serializable
data class PremiumizeItemDetailsDto(
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("message") val message: String? = null,
    @kotlinx.serialization.SerialName("code") val code: String? = null,
    @kotlinx.serialization.SerialName("id") val id: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("size") val size: Long? = null,
    @kotlinx.serialization.SerialName("created_at") val createdAt: Long? = null,
    @kotlinx.serialization.SerialName("folder_id") val folderId: String? = null,
    @kotlinx.serialization.SerialName("mime_type") val mimeType: String? = null,
    @kotlinx.serialization.SerialName("link") val link: String? = null
)

@kotlinx.serialization.Serializable
data class PremiumizeDeviceAuthorizationDto(
    @kotlinx.serialization.SerialName("device_code") val deviceCode: String? = null,
    @kotlinx.serialization.SerialName("user_code") val userCode: String? = null,
    @kotlinx.serialization.SerialName("verification_uri") val verificationUri: String? = null,
    @kotlinx.serialization.SerialName("verification_uri_complete") val verificationUriComplete: String? = null,
    @kotlinx.serialization.SerialName("expires_in") val expiresIn: Int? = null,
    @kotlinx.serialization.SerialName("interval") val interval: Int? = null,
    @kotlinx.serialization.SerialName("error") val error: String? = null,
    @kotlinx.serialization.SerialName("error_description") val errorDescription: String? = null
)

@kotlinx.serialization.Serializable
data class PremiumizeDeviceTokenDto(
    @kotlinx.serialization.SerialName("access_token") val accessToken: String? = null,
    @kotlinx.serialization.SerialName("token_type") val tokenType: String? = null,
    @kotlinx.serialization.SerialName("expires_in") val expiresIn: Int? = null,
    @kotlinx.serialization.SerialName("scope") val scope: String? = null,
    @kotlinx.serialization.SerialName("error") val error: String? = null,
    @kotlinx.serialization.SerialName("error_description") val errorDescription: String? = null
)
