package com.nuvio.tv.data.remote.dto.trakt

import jvm.*


@kotlinx.serialization.Serializable
data class TraktLastActivitiesResponseDto(
    @kotlinx.serialization.SerialName("all") val all: String? = null,
    @kotlinx.serialization.SerialName("movies") val movies: TraktLastActivitiesMediaDto? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: TraktLastActivitiesMediaDto? = null,
    @kotlinx.serialization.SerialName("shows") val shows: TraktLastActivitiesShowsDto? = null,
    @kotlinx.serialization.SerialName("watchlist") val watchlist: TraktLastActivitiesUpdatedDto? = null,
    @kotlinx.serialization.SerialName("lists") val lists: TraktLastActivitiesUpdatedDto? = null
)

@kotlinx.serialization.Serializable
data class TraktLastActivitiesUpdatedDto(
    @kotlinx.serialization.SerialName("updated_at") val updatedAt: String? = null
)

@kotlinx.serialization.Serializable
data class TraktLastActivitiesShowsDto(
    @kotlinx.serialization.SerialName("rated_at") val ratedAt: String? = null,
    @kotlinx.serialization.SerialName("hidden_at") val hiddenAt: String? = null,
    @kotlinx.serialization.SerialName("dropped_at") val droppedAt: String? = null
)

@kotlinx.serialization.Serializable
data class TraktLastActivitiesMediaDto(
    @kotlinx.serialization.SerialName("watched_at") val watchedAt: String? = null,
    @kotlinx.serialization.SerialName("paused_at") val pausedAt: String? = null,
    @kotlinx.serialization.SerialName("rated_at") val ratedAt: String? = null
)

@kotlinx.serialization.Serializable
data class TraktRatingItemDto(
    @kotlinx.serialization.SerialName("rated_at") val ratedAt: String? = null,
    @kotlinx.serialization.SerialName("rating") val rating: Int? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("movie") val movie: TraktMovieDto? = null,
    @kotlinx.serialization.SerialName("show") val show: TraktShowDto? = null,
    @kotlinx.serialization.SerialName("episode") val episode: TraktEpisodeDto? = null
)

@kotlinx.serialization.Serializable
data class TraktRatingsRequestDto(
    @kotlinx.serialization.SerialName("movies") val movies: List<TraktRatingMediaDto>? = null,
    @kotlinx.serialization.SerialName("shows") val shows: List<TraktRatingMediaDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktRatingMediaDto(
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto,
    @kotlinx.serialization.SerialName("rating") val rating: Int? = null,
    @kotlinx.serialization.SerialName("rated_at") val ratedAt: String? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<TraktRatingSeasonDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktRatingSeasonDto(
    @kotlinx.serialization.SerialName("number") val number: Int,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktRatingEpisodeDto>
)

@kotlinx.serialization.Serializable
data class TraktRatingEpisodeDto(
    @kotlinx.serialization.SerialName("number") val number: Int,
    @kotlinx.serialization.SerialName("rating") val rating: Int? = null
)

@kotlinx.serialization.Serializable
data class TraktPlaybackItemDto(
    @kotlinx.serialization.SerialName("id") val id: Long? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("progress") val progress: Float? = null,
    @kotlinx.serialization.SerialName("paused_at") val pausedAt: String? = null,
    @kotlinx.serialization.SerialName("movie") val movie: TraktMovieDto? = null,
    @kotlinx.serialization.SerialName("show") val show: TraktShowDto? = null,
    @kotlinx.serialization.SerialName("episode") val episode: TraktEpisodeDto? = null
)

@kotlinx.serialization.Serializable
data class TraktWatchedMovieItemDto(
    @kotlinx.serialization.SerialName("plays") val plays: Int? = null,
    @kotlinx.serialization.SerialName("last_watched_at") val lastWatchedAt: String? = null,
    @kotlinx.serialization.SerialName("last_updated_at") val lastUpdatedAt: String? = null,
    @kotlinx.serialization.SerialName("movie") val movie: TraktMovieDto? = null
)

@kotlinx.serialization.Serializable
data class TraktWatchedShowItemDto(
    @kotlinx.serialization.SerialName("plays") val plays: Int? = null,
    @kotlinx.serialization.SerialName("last_watched_at") val lastWatchedAt: String? = null,
    @kotlinx.serialization.SerialName("last_updated_at") val lastUpdatedAt: String? = null,
    @kotlinx.serialization.SerialName("reset_at") val resetAt: String? = null,
    @kotlinx.serialization.SerialName("show") val show: TraktShowDto? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<TraktWatchedShowSeasonDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktWatchedShowSeasonDto(
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktWatchedShowEpisodeDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktWatchedShowEpisodeDto(
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("plays") val plays: Int? = null,
    @kotlinx.serialization.SerialName("last_watched_at") val lastWatchedAt: String? = null
)

@kotlinx.serialization.Serializable
data class TraktUserEpisodeHistoryItemDto(
    @kotlinx.serialization.SerialName("id") val id: Long? = null,
    @kotlinx.serialization.SerialName("watched_at") val watchedAt: String? = null,
    @kotlinx.serialization.SerialName("action") val action: String? = null,
    @kotlinx.serialization.SerialName("show") val show: TraktShowDto? = null,
    @kotlinx.serialization.SerialName("episode") val episode: TraktEpisodeDto? = null
)

@kotlinx.serialization.Serializable
data class TraktShowProgressResponseDto(
    @kotlinx.serialization.SerialName("aired") val aired: Int? = null,
    @kotlinx.serialization.SerialName("completed") val completed: Int? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<TraktShowSeasonProgressDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktShowSeasonProgressDto(
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktShowEpisodeProgressDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktShowEpisodeProgressDto(
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("completed") val completed: Boolean? = null,
    @kotlinx.serialization.SerialName("last_watched_at") val lastWatchedAt: String? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryRemoveRequestDto(
    @kotlinx.serialization.SerialName("movies") val movies: List<TraktMovieDto>? = null,
    @kotlinx.serialization.SerialName("shows") val shows: List<TraktHistoryShowRemoveDto>? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktEpisodeDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryShowRemoveDto(
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<TraktHistorySeasonRemoveDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktHistorySeasonRemoveDto(
    @kotlinx.serialization.SerialName("number") val number: Int,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktHistoryEpisodeRemoveDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryEpisodeRemoveDto(
    @kotlinx.serialization.SerialName("number") val number: Int
)

@kotlinx.serialization.Serializable
data class TraktHistoryRemoveResponseDto(
    @kotlinx.serialization.SerialName("deleted") val deleted: TraktHistoryRemoveCountDto? = null,
    @kotlinx.serialization.SerialName("not_found") val notFound: TraktHistoryRemoveNotFoundDto? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryRemoveCountDto(
    @kotlinx.serialization.SerialName("movies") val movies: Int? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: Int? = null,
    @kotlinx.serialization.SerialName("shows") val shows: Int? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: Int? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryRemoveNotFoundDto(
    @kotlinx.serialization.SerialName("movies") val movies: List<TraktMovieDto>? = null,
    @kotlinx.serialization.SerialName("shows") val shows: List<TraktShowDto>? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<Map<String, @kotlinx.serialization.Contextual Any?>>? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktEpisodeDto>? = null,
    @kotlinx.serialization.SerialName("ids") val ids: List<Long>? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryAddRequestDto(
    @kotlinx.serialization.SerialName("movies") val movies: List<TraktHistoryMovieAddDto>? = null,
    @kotlinx.serialization.SerialName("shows") val shows: List<TraktHistoryShowAddDto>? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<TraktHistorySeasonAddDto>? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktHistoryEpisodeAddDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryMovieAddDto(
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("year") val year: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null,
    @kotlinx.serialization.SerialName("watched_at") val watchedAt: String? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryShowAddDto(
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("year") val year: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<TraktHistorySeasonAddDto>? = null,
    @kotlinx.serialization.SerialName("watched_at") val watchedAt: String? = null
)

@kotlinx.serialization.Serializable
data class TraktHistorySeasonAddDto(
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktHistoryEpisodeAddDto>? = null,
    @kotlinx.serialization.SerialName("watched_at") val watchedAt: String? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryEpisodeAddDto(
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null,
    @kotlinx.serialization.SerialName("watched_at") val watchedAt: String? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryAddResponseDto(
    @kotlinx.serialization.SerialName("added") val added: TraktHistoryRemoveCountDto? = null,
    @kotlinx.serialization.SerialName("not_found") val notFound: TraktHistoryAddNotFoundDto? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryAddNotFoundDto(
    @kotlinx.serialization.SerialName("movies") val movies: List<TraktMovieDto>? = null,
    @kotlinx.serialization.SerialName("shows") val shows: List<TraktShowDto>? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<TraktHistorySeasonAddDto>? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktEpisodeDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktHistoryItemDto(
    @kotlinx.serialization.SerialName("id") val id: Long? = null,
    @kotlinx.serialization.SerialName("watched_at") val watchedAt: String? = null,
    @kotlinx.serialization.SerialName("action") val action: String? = null,
    @kotlinx.serialization.SerialName("movie") val movie: TraktMovieDto? = null,
    @kotlinx.serialization.SerialName("show") val show: TraktShowDto? = null,
    @kotlinx.serialization.SerialName("episode") val episode: TraktEpisodeDto? = null
)

@kotlinx.serialization.Serializable
data class TraktHiddenItemDto(
    @kotlinx.serialization.SerialName("hidden_at") val hiddenAt: String? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("show") val show: TraktShowDto? = null,
    @kotlinx.serialization.SerialName("movie") val movie: TraktMovieDto? = null
)
