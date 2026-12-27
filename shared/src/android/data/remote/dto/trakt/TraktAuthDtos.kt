package com.nuvio.tv.data.remote.dto.trakt

import jvm.*


@kotlinx.serialization.Serializable
data class TraktDeviceCodeRequestDto(
    @kotlinx.serialization.SerialName("client_id") val clientId: String
)

@kotlinx.serialization.Serializable
data class TraktDeviceCodeResponseDto(
    @kotlinx.serialization.SerialName("device_code") val deviceCode: String,
    @kotlinx.serialization.SerialName("user_code") val userCode: String,
    @kotlinx.serialization.SerialName("verification_url") val verificationUrl: String,
    @kotlinx.serialization.SerialName("expires_in") val expiresIn: Int,
    @kotlinx.serialization.SerialName("interval") val interval: Int
)

@kotlinx.serialization.Serializable
data class TraktDeviceTokenRequestDto(
    @kotlinx.serialization.SerialName("code") val code: String,
    @kotlinx.serialization.SerialName("client_id") val clientId: String,
    @kotlinx.serialization.SerialName("client_secret") val clientSecret: String?
)

@kotlinx.serialization.Serializable
data class TraktRefreshTokenRequestDto(
    @kotlinx.serialization.SerialName("refresh_token") val refreshToken: String,
    @kotlinx.serialization.SerialName("client_id") val clientId: String,
    @kotlinx.serialization.SerialName("client_secret") val clientSecret: String?,
    @kotlinx.serialization.SerialName("redirect_uri") val redirectUri: String,
    @kotlinx.serialization.SerialName("grant_type") val grantType: String = "refresh_token"
)

@kotlinx.serialization.Serializable
data class TraktRevokeRequestDto(
    @kotlinx.serialization.SerialName("token") val token: String,
    @kotlinx.serialization.SerialName("client_id") val clientId: String,
    @kotlinx.serialization.SerialName("client_secret") val clientSecret: String?
)

@kotlinx.serialization.Serializable
data class TraktTokenResponseDto(
    @kotlinx.serialization.SerialName("access_token") val accessToken: String,
    @kotlinx.serialization.SerialName("token_type") val tokenType: String,
    @kotlinx.serialization.SerialName("expires_in") val expiresIn: Int,
    @kotlinx.serialization.SerialName("refresh_token") val refreshToken: String,
    @kotlinx.serialization.SerialName("scope") val scope: String? = null,
    @kotlinx.serialization.SerialName("created_at") val createdAt: Long
)

@kotlinx.serialization.Serializable
data class TraktUserSettingsResponseDto(
    @kotlinx.serialization.SerialName("user") val user: TraktUserDto? = null
)

@kotlinx.serialization.Serializable
data class TraktUserStatsResponseDto(
    @kotlinx.serialization.SerialName("movies") val movies: TraktUserStatsCategoryDto? = null,
    @kotlinx.serialization.SerialName("shows") val shows: TraktUserStatsCategoryDto? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: TraktUserStatsCategoryDto? = null
)

@kotlinx.serialization.Serializable
data class TraktUserStatsCategoryDto(
    @kotlinx.serialization.SerialName("watched") val watched: Int? = null,
    @kotlinx.serialization.SerialName("minutes") val minutes: Int? = null
)

@kotlinx.serialization.Serializable
data class TraktUserDto(
    @kotlinx.serialization.SerialName("username") val username: String? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null
)
