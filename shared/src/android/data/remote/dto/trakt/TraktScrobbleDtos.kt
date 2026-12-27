package com.nuvio.tv.data.remote.dto.trakt

import jvm.*


@kotlinx.serialization.Serializable
data class TraktScrobbleRequestDto(
    @kotlinx.serialization.SerialName("movie") val movie: TraktMovieDto? = null,
    @kotlinx.serialization.SerialName("show") val show: TraktShowDto? = null,
    @kotlinx.serialization.SerialName("episode") val episode: TraktEpisodeDto? = null,
    @kotlinx.serialization.SerialName("progress") val progress: Float,
    @kotlinx.serialization.SerialName("app_version") val appVersion: String? = null
)

@kotlinx.serialization.Serializable
data class TraktScrobbleResponseDto(
    @kotlinx.serialization.SerialName("action") val action: String? = null
)

