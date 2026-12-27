package com.nuvio.tv.data.remote.dto

import jvm.*


@kotlinx.serialization.Serializable
data class AllDebridEnvelopeDto<T>(
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("data") val data: T? = null,
    @kotlinx.serialization.SerialName("error") val error: AllDebridErrorDto? = null
) {
    val isSuccess: Boolean
        get() = status.equals("success", ignoreCase = true) && error == null
}

@kotlinx.serialization.Serializable
data class AllDebridErrorDto(
    @kotlinx.serialization.SerialName("code") val code: String? = null,
    @kotlinx.serialization.SerialName("message") val message: String? = null
)

@kotlinx.serialization.Serializable
data class AllDebridPinDto(
    @kotlinx.serialization.SerialName("pin") val pin: String? = null,
    @kotlinx.serialization.SerialName("check") val check: String? = null,
    @kotlinx.serialization.SerialName("expires_in") val expiresIn: Int? = null,
    @kotlinx.serialization.SerialName("user_url") val userUrl: String? = null,
    @kotlinx.serialization.SerialName("base_url") val baseUrl: String? = null
)

@kotlinx.serialization.Serializable
data class AllDebridPinCheckDto(
    @kotlinx.serialization.SerialName("activated") val activated: Boolean? = null,
    @kotlinx.serialization.SerialName("expires_in") val expiresIn: Int? = null,
    @kotlinx.serialization.SerialName("apikey") val apiKey: String? = null
)

@kotlinx.serialization.Serializable
data class AllDebridUserDataDto(
    @kotlinx.serialization.SerialName("user") val user: AllDebridUserDto? = null
)

@kotlinx.serialization.Serializable
data class AllDebridUserDto(
    @kotlinx.serialization.SerialName("username") val username: String? = null,
    @kotlinx.serialization.SerialName("isPremium") val isPremium: Boolean? = null,
    @kotlinx.serialization.SerialName("isTrial") val isTrial: Boolean? = null,
    @kotlinx.serialization.SerialName("premiumUntil") val premiumUntil: Long? = null
)

@kotlinx.serialization.Serializable
data class AllDebridUploadDataDto(
    @kotlinx.serialization.SerialName("magnets") val magnets: List<AllDebridUploadedMagnetDto>? = null
)

@kotlinx.serialization.Serializable
data class AllDebridUploadedMagnetDto(
    @kotlinx.serialization.SerialName("magnet") val magnet: String? = null,
    @kotlinx.serialization.SerialName("hash") val hash: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("size") val size: Long? = null,
    @kotlinx.serialization.SerialName("ready") val ready: Boolean? = null,
    @kotlinx.serialization.SerialName("id") val id: Long? = null,
    @kotlinx.serialization.SerialName("error") val error: AllDebridErrorDto? = null
)

@kotlinx.serialization.Serializable
data class AllDebridMagnetDto(
    @kotlinx.serialization.SerialName("id") val id: Long? = null,
    @kotlinx.serialization.SerialName("filename") val filename: String? = null,
    @kotlinx.serialization.SerialName("hash") val hash: String? = null,
    @kotlinx.serialization.SerialName("size") val size: Long? = null,
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("statusCode") val statusCode: Int? = null,
    @kotlinx.serialization.SerialName("uploadDate") val uploadDate: Long? = null,
    @kotlinx.serialization.SerialName("completionDate") val completionDate: Long? = null
) {
    val isReady: Boolean
        get() = statusCode == 4 || status.equals("Ready", ignoreCase = true)
}

@kotlinx.serialization.Serializable
data class AllDebridFilesDataDto(
    @kotlinx.serialization.SerialName("magnets") val magnets: List<AllDebridMagnetFilesDto>? = null
)

@kotlinx.serialization.Serializable
data class AllDebridMagnetFilesDto(
    @kotlinx.serialization.SerialName("id") val id: Long? = null,
    @kotlinx.serialization.SerialName("files") val files: List<AllDebridFileNodeDto>? = null,
    @kotlinx.serialization.SerialName("error") val error: AllDebridErrorDto? = null
)

@kotlinx.serialization.Serializable
data class AllDebridFileNodeDto(
    @kotlinx.serialization.SerialName("n") val name: String? = null,
    @kotlinx.serialization.SerialName("s") val size: Long? = null,
    @kotlinx.serialization.SerialName("l") val link: String? = null,
    @kotlinx.serialization.SerialName("e") val entries: List<AllDebridFileNodeDto>? = null
)

@kotlinx.serialization.Serializable
data class AllDebridUnlockDto(
    @kotlinx.serialization.SerialName("link") val link: String? = null,
    @kotlinx.serialization.SerialName("filename") val filename: String? = null,
    @kotlinx.serialization.SerialName("filesize") val filesize: Long? = null,
    @kotlinx.serialization.SerialName("id") val id: String? = null,
    @kotlinx.serialization.SerialName("delayed") val delayed: Long? = null
)

@kotlinx.serialization.Serializable
data class AllDebridDelayedDto(
    @kotlinx.serialization.SerialName("status") val status: Int? = null,
    @kotlinx.serialization.SerialName("time_left") val timeLeft: Int? = null,
    @kotlinx.serialization.SerialName("link") val link: String? = null
)
