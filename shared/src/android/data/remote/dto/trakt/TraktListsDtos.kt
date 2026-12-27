package com.nuvio.tv.data.remote.dto.trakt

import jvm.*


@kotlinx.serialization.Serializable
data class TraktListIdsDto(
    @kotlinx.serialization.SerialName("trakt") val trakt: Long? = null,
    @kotlinx.serialization.SerialName("slug") val slug: String? = null
)

@kotlinx.serialization.Serializable
data class TraktListSummaryDto(
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("privacy") val privacy: String? = null,
    @kotlinx.serialization.SerialName("share_link") val shareLink: String? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("display_numbers") val displayNumbers: Boolean? = null,
    @kotlinx.serialization.SerialName("allow_comments") val allowComments: Boolean? = null,
    @kotlinx.serialization.SerialName("sort_by") val sortBy: String? = null,
    @kotlinx.serialization.SerialName("sort_how") val sortHow: String? = null,
    @kotlinx.serialization.SerialName("item_count") val itemCount: Int? = null,
    @kotlinx.serialization.SerialName("comment_count") val commentCount: Int? = null,
    @kotlinx.serialization.SerialName("likes") val likes: Int? = null,
    @kotlinx.serialization.SerialName("created_at") val createdAt: String? = null,
    @kotlinx.serialization.SerialName("updated_at") val updatedAt: String? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktListIdsDto? = null,
    @kotlinx.serialization.SerialName("user") val user: TraktUserDto? = null,
    @kotlinx.serialization.SerialName("images") val images: TraktListImagesDto? = null
)

@kotlinx.serialization.Serializable
data class TraktListImagesDto(
    @kotlinx.serialization.SerialName("posters") val posters: List<String>? = null
)

@kotlinx.serialization.Serializable
data class TraktProminentListDto(
    @kotlinx.serialization.SerialName("like_count") val likeCount: Int? = null,
    @kotlinx.serialization.SerialName("comment_count") val commentCount: Int? = null,
    @kotlinx.serialization.SerialName("list") val list: TraktListSummaryDto? = null
)

@kotlinx.serialization.Serializable
data class TraktCreateOrUpdateListRequestDto(
    @kotlinx.serialization.SerialName("name") val name: String,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("privacy") val privacy: String? = null
)

@kotlinx.serialization.Serializable
data class TraktReorderListsRequestDto(
    @kotlinx.serialization.SerialName("rank") val rank: List<Long>
)

@kotlinx.serialization.Serializable
data class TraktReorderListsResponseDto(
    @kotlinx.serialization.SerialName("updated") val updated: Int? = null,
    @kotlinx.serialization.SerialName("skipped_ids") val skippedIds: List<Long>? = null
)

@kotlinx.serialization.Serializable
data class TraktListItemDto(
    @kotlinx.serialization.SerialName("rank") val rank: Int? = null,
    @kotlinx.serialization.SerialName("id") val id: Long? = null,
    @kotlinx.serialization.SerialName("listed_at") val listedAt: String? = null,
    @kotlinx.serialization.SerialName("notes") val notes: String? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("movie") val movie: TraktMovieDto? = null,
    @kotlinx.serialization.SerialName("show") val show: TraktShowDto? = null,
    @kotlinx.serialization.SerialName("season") val season: TraktListSeasonDto? = null,
    @kotlinx.serialization.SerialName("episode") val episode: TraktEpisodeDto? = null,
    @kotlinx.serialization.SerialName("person") val person: TraktListPersonDto? = null
)

@kotlinx.serialization.Serializable
data class TraktListSeasonDto(
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null
)

@kotlinx.serialization.Serializable
data class TraktListPersonDto(
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null
)

@kotlinx.serialization.Serializable
data class TraktListItemsMutationRequestDto(
    @kotlinx.serialization.SerialName("movies") val movies: List<TraktListMovieRequestItemDto>? = null,
    @kotlinx.serialization.SerialName("shows") val shows: List<TraktListShowRequestItemDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktListMovieRequestItemDto(
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("year") val year: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null
)

@kotlinx.serialization.Serializable
data class TraktListShowRequestItemDto(
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("year") val year: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null
)

@kotlinx.serialization.Serializable
data class TraktListItemsMutationResponseDto(
    @kotlinx.serialization.SerialName("added") val added: TraktListMutationCountDto? = null,
    @kotlinx.serialization.SerialName("existing") val existing: TraktListMutationCountDto? = null,
    @kotlinx.serialization.SerialName("deleted") val deleted: TraktListMutationCountDto? = null,
    @kotlinx.serialization.SerialName("not_found") val notFound: TraktListMutationNotFoundDto? = null,
    @kotlinx.serialization.SerialName("list") val list: TraktListMutationSummaryDto? = null
)

@kotlinx.serialization.Serializable
data class TraktListMutationCountDto(
    @kotlinx.serialization.SerialName("movies") val movies: Int? = null,
    @kotlinx.serialization.SerialName("shows") val shows: Int? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: Int? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: Int? = null,
    @kotlinx.serialization.SerialName("people") val people: Int? = null
)

@kotlinx.serialization.Serializable
data class TraktListMutationNotFoundDto(
    @kotlinx.serialization.SerialName("movies") val movies: List<TraktMovieDto>? = null,
    @kotlinx.serialization.SerialName("shows") val shows: List<TraktShowDto>? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<TraktListSeasonDto>? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktEpisodeDto>? = null,
    @kotlinx.serialization.SerialName("people") val people: List<TraktListPersonDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktListMutationSummaryDto(
    @kotlinx.serialization.SerialName("updated_at") val updatedAt: String? = null,
    @kotlinx.serialization.SerialName("item_count") val itemCount: Int? = null
)
