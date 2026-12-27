package com.nuvio.tv.data.remote.dto.trakt

import jvm.*


@kotlinx.serialization.Serializable
data class TraktCalendarShowDto(
    @kotlinx.serialization.SerialName("first_aired") val firstAired: String? = null,
    @kotlinx.serialization.SerialName("episode") val episode: TraktCalendarEpisodeDto? = null,
    @kotlinx.serialization.SerialName("show") val show: TraktShowDto? = null
)

@kotlinx.serialization.Serializable
data class TraktCalendarEpisodeDto(
    @kotlinx.serialization.SerialName("season") val season: Int? = null,
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null,
    @kotlinx.serialization.SerialName("first_aired") val firstAired: String? = null,
    @kotlinx.serialization.SerialName("episode_type") val episodeType: String? = null,
    @kotlinx.serialization.SerialName("runtime") val runtime: Int? = null
)
