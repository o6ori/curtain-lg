package com.nuvio.tv.data.remote.api

import jvm.*

import com.nuvio.tv.data.remote.dto.trakt.TraktCalendarEpisodeDto
import com.nuvio.tv.data.remote.dto.trakt.TraktCalendarShowDto
import com.nuvio.tv.data.remote.dto.trakt.TraktDeviceCodeRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktDeviceCodeResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktDeviceTokenRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktLastActivitiesResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktHistoryRemoveRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktHistoryRemoveResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktHistoryAddRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktHistoryAddResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktHistoryItemDto
import com.nuvio.tv.data.remote.dto.trakt.TraktCommentDto
import com.nuvio.tv.data.remote.dto.trakt.TraktCreateOrUpdateListRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktListItemDto
import com.nuvio.tv.data.remote.dto.trakt.TraktListItemsMutationRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktListItemsMutationResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktListSummaryDto
import com.nuvio.tv.data.remote.dto.trakt.TraktMovieDto
import com.nuvio.tv.data.remote.dto.trakt.TraktPlaybackItemDto
import com.nuvio.tv.data.remote.dto.trakt.TraktRatingItemDto
import com.nuvio.tv.data.remote.dto.trakt.TraktRatingsRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktProminentListDto
import com.nuvio.tv.data.remote.dto.trakt.TraktReorderListsRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktReorderListsResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktRefreshTokenRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktRevokeRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktScrobbleRequestDto
import com.nuvio.tv.data.remote.dto.trakt.TraktScrobbleResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktSearchResultDto
import com.nuvio.tv.data.remote.dto.trakt.TraktSeasonDto
import com.nuvio.tv.data.remote.dto.trakt.TraktShowDto
import com.nuvio.tv.data.remote.dto.trakt.TraktShowProgressResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktTokenResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktUserEpisodeHistoryItemDto
import com.nuvio.tv.data.remote.dto.trakt.TraktUserSettingsResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktUserStatsResponseDto
import com.nuvio.tv.data.remote.dto.trakt.TraktWatchedMovieItemDto
import com.nuvio.tv.data.remote.dto.trakt.TraktWatchedShowItemDto
import com.nuvio.tv.data.remote.dto.trakt.TraktHiddenItemDto
import retrofit2.Response

/** Trakt takes sign-in, renewal and sign-out calls only here from February 2027. Everything else stays on the API host. */
internal const val TRAKT_AUTH_URL = "https://auth.trakt.tv/"

interface TraktApi {

        suspend fun requestDeviceCode(
        body: TraktDeviceCodeRequestDto
    ): Response<TraktDeviceCodeResponseDto>

        suspend fun requestDeviceToken(
        body: TraktDeviceTokenRequestDto
    ): Response<TraktTokenResponseDto>

        suspend fun refreshToken(
        body: TraktRefreshTokenRequestDto
    ): Response<TraktTokenResponseDto>

        suspend fun revokeToken(
        body: TraktRevokeRequestDto
    ): Response<Unit>

        suspend fun getUserSettings(
        authorization: String
    ): Response<TraktUserSettingsResponseDto>

        suspend fun getUserStats(
        authorization: String,
        id: String
    ): Response<TraktUserStatsResponseDto>

        suspend fun scrobbleStart(
        authorization: String,
        body: TraktScrobbleRequestDto
    ): Response<TraktScrobbleResponseDto>

        suspend fun scrobbleStop(
        authorization: String,
        body: TraktScrobbleRequestDto
    ): Response<TraktScrobbleResponseDto>

        suspend fun getLastActivities(
        authorization: String
    ): Response<TraktLastActivitiesResponseDto>

        suspend fun getRatings(
        authorization: String,
        type: String,
        page: Int,
        limit: Int
    ): Response<List<TraktRatingItemDto>>

        suspend fun addRatings(
        authorization: String,
        body: TraktRatingsRequestDto
    ): Response<TraktHistoryAddResponseDto>

        suspend fun removeRatings(
        authorization: String,
        body: TraktRatingsRequestDto
    ): Response<TraktHistoryRemoveResponseDto>

        suspend fun getPlayback(
        authorization: String,
        type: String,
        startAt: String? = null,
        endAt: String? = null,
        page: Int? = null,
        limit: Int? = null
    ): Response<List<TraktPlaybackItemDto>>

        suspend fun getWatched(
        authorization: String,
        type: String,
        extended: String? = null,
        page: Int = 1,
        limit: Int = 250
    ): Response<List<TraktWatchedMovieItemDto>>

        suspend fun getWatchedShows(
        authorization: String,
        extended: String? = null,
        page: Int = 1,
        limit: Int = 250
    ): Response<List<TraktWatchedShowItemDto>>

        suspend fun getHiddenItems(
        authorization: String,
        section: String,
        type: String? = null,
        page: Int = 1,
        limit: Int = 1000
    ): Response<List<TraktHiddenItemDto>>

        suspend fun getEpisodeHistory(
        authorization: String,
        page: Int = 1,
        limit: Int = 1000,
        startAt: String? = null,
        endAt: String? = null
    ): Response<List<TraktUserEpisodeHistoryItemDto>>

        suspend fun addHistory(
        authorization: String,
        body: TraktHistoryAddRequestDto
    ): Response<TraktHistoryAddResponseDto>

        suspend fun getHistoryById(
        authorization: String,
        type: String,
        id: String
    ): Response<List<TraktHistoryItemDto>>

        suspend fun getShowProgressWatched(
        authorization: String,
        id: String,
        hidden: Boolean = false,
        specials: Boolean = false,
        countSpecials: Boolean = false
    ): Response<TraktShowProgressResponseDto>

        suspend fun getShowSeasons(
        authorization: String,
        id: String,
        extended: String? = null
    ): Response<List<TraktSeasonDto>>

        suspend fun getMyShowsCalendar(
        authorization: String,
        startDate: String,
        days: Int,
        extended: String = "full"
    ): Response<List<TraktCalendarShowDto>>

        suspend fun getShowSeasonEpisodes(
        id: String,
        season: Int,
        extended: String = "full"
    ): Response<List<TraktCalendarEpisodeDto>>

        suspend fun getShowNextEpisode(
        id: String,
        extended: String = "full"
    ): Response<TraktCalendarEpisodeDto>

        suspend fun getMovieComments(
        authorization: String,
        id: String,
        sort: String = "likes",
        page: Int = 1,
        limit: Int = 10
    ): Response<List<TraktCommentDto>>

        suspend fun getShowComments(
        authorization: String,
        id: String,
        sort: String = "likes",
        page: Int = 1,
        limit: Int = 10
    ): Response<List<TraktCommentDto>>

        suspend fun getEpisodeComments(
        authorization: String,
        id: String,
        season: Int,
        episode: Int,
        sort: String = "likes",
        page: Int = 1,
        limit: Int = 10
    ): Response<List<TraktCommentDto>>

        suspend fun getMovieRelated(
        authorization: String? = null,
        id: String,
        extended: String = "full,images",
        page: Int = 1,
        limit: Int = 20
    ): Response<List<TraktMovieDto>>

        suspend fun getShowRelated(
        authorization: String? = null,
        id: String,
        extended: String = "full,images",
        page: Int = 1,
        limit: Int = 20
    ): Response<List<TraktShowDto>>

        suspend fun searchById(
        authorization: String,
        idType: String,
        id: String,
        type: String
    ): Response<List<TraktSearchResultDto>>

        suspend fun searchLists(
        authorization: String? = null,
        query: String,
        extended: String = "full,images",
        page: Int = 1,
        limit: Int = 20
    ): Response<List<TraktSearchResultDto>>

        suspend fun getTrendingLists(
        authorization: String? = null,
        extended: String = "full,images",
        page: Int = 1,
        limit: Int = 20
    ): Response<List<TraktProminentListDto>>

        suspend fun getPopularLists(
        authorization: String? = null,
        extended: String = "full,images",
        page: Int = 1,
        limit: Int = 20
    ): Response<List<TraktProminentListDto>>

        suspend fun getPublicList(
        authorization: String? = null,
        id: String,
        extended: String = "full,images"
    ): Response<TraktListSummaryDto>

        suspend fun getPublicListItems(
        authorization: String? = null,
        id: String,
        type: String,
        extended: String = "full,images",
        page: Int = 1,
        limit: Int = 1000,
        sortBy: String? = null,
        sortHow: String? = null
    ): Response<List<TraktListItemDto>>

        suspend fun deletePlayback(
        authorization: String,
        playbackId: Long
    ): Response<Unit>

        suspend fun removeHistory(
        authorization: String,
        body: TraktHistoryRemoveRequestDto
    ): Response<TraktHistoryRemoveResponseDto>

        suspend fun getUserLists(
        authorization: String,
        id: String
    ): Response<List<TraktListSummaryDto>>

        suspend fun createUserList(
        authorization: String,
        id: String,
        body: TraktCreateOrUpdateListRequestDto
    ): Response<TraktListSummaryDto>

        suspend fun updateUserList(
        authorization: String,
        id: String,
        listId: String,
        body: TraktCreateOrUpdateListRequestDto
    ): Response<TraktListSummaryDto>

        suspend fun deleteUserList(
        authorization: String,
        id: String,
        listId: String
    ): Response<Unit>

        suspend fun reorderUserLists(
        authorization: String,
        id: String,
        body: TraktReorderListsRequestDto
    ): Response<TraktReorderListsResponseDto>

        suspend fun getUserListItems(
        authorization: String,
        id: String,
        listId: String,
        type: String,
        extended: String = "full,images",
        page: Int = 1,
        limit: Int = 1000,
        sortBy: String? = null,
        sortHow: String? = null
    ): Response<List<TraktListItemDto>>

        suspend fun addUserListItems(
        authorization: String,
        id: String,
        listId: String,
        body: TraktListItemsMutationRequestDto
    ): Response<TraktListItemsMutationResponseDto>

        suspend fun removeUserListItems(
        authorization: String,
        id: String,
        listId: String,
        body: TraktListItemsMutationRequestDto
    ): Response<TraktListItemsMutationResponseDto>

        suspend fun getWatchlist(
        authorization: String,
        type: String,
        page: Int = 1,
        limit: Int = 1000
    ): Response<List<TraktListItemDto>>

        suspend fun getUserWatchlist(
        authorization: String,
        id: String,
        type: String,
        sort: String = "rank",
        extended: String = "full,images",
        page: Int = 1,
        limit: Int = 1000
    ): Response<List<TraktListItemDto>>

        suspend fun addToWatchlist(
        authorization: String,
        body: TraktListItemsMutationRequestDto
    ): Response<TraktListItemsMutationResponseDto>

        suspend fun removeFromWatchlist(
        authorization: String,
        body: TraktListItemsMutationRequestDto
    ): Response<TraktListItemsMutationResponseDto>
}
