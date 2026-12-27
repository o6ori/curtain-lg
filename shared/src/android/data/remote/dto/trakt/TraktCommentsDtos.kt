package com.nuvio.tv.data.remote.dto.trakt

import jvm.*


@kotlinx.serialization.Serializable
data class TraktCommentDto(
    @kotlinx.serialization.SerialName("id") val id: Long,
    @kotlinx.serialization.SerialName("created_at") val createdAt: String? = null,
    @kotlinx.serialization.SerialName("updated_at") val updatedAt: String? = null,
    @kotlinx.serialization.SerialName("comment") val comment: String? = null,
    @kotlinx.serialization.SerialName("spoiler") val spoiler: Boolean? = null,
    @kotlinx.serialization.SerialName("review") val review: Boolean? = null,
    @kotlinx.serialization.SerialName("likes") val likes: Int? = null,
    @kotlinx.serialization.SerialName("user_stats") val userStats: TraktCommentUserStatsDto? = null,
    @kotlinx.serialization.SerialName("user") val user: TraktCommentUserDto? = null
)

@kotlinx.serialization.Serializable
data class TraktCommentUserStatsDto(
    @kotlinx.serialization.SerialName("rating") val rating: Int? = null,
    @kotlinx.serialization.SerialName("play_count") val playCount: Int? = null,
    @kotlinx.serialization.SerialName("completed_count") val completedCount: Int? = null
)

@kotlinx.serialization.Serializable
data class TraktCommentUserDto(
    @kotlinx.serialization.SerialName("username") val username: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("private") val isPrivate: Boolean? = null,
    @kotlinx.serialization.SerialName("vip") val vip: Boolean? = null,
    @kotlinx.serialization.SerialName("vip_ep") val vipEp: Boolean? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null
)

@kotlinx.serialization.Serializable
data class TraktSearchResultDto(
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("score") val score: Double? = null,
    @kotlinx.serialization.SerialName("movie") val movie: TraktMovieDto? = null,
    @kotlinx.serialization.SerialName("show") val show: TraktShowDto? = null,
    @kotlinx.serialization.SerialName("list") val list: TraktListSummaryDto? = null
)
