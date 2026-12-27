package com.nuvio.tv.data.remote.api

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
import retrofit2.*

class TraktApiWeb(private val http: WebHttp, private val base: String) : TraktApi {
    override suspend fun requestDeviceCode(body: TraktDeviceCodeRequestDto): Response<TraktDeviceCodeResponseDto> =
        http.ask("POST", base, "\${TRAKT_AUTH_URL}oauth/device/code") { json(body) }.answer<TraktDeviceCodeResponseDto>()

    override suspend fun requestDeviceToken(body: TraktDeviceTokenRequestDto): Response<TraktTokenResponseDto> =
        http.ask("POST", base, "\${TRAKT_AUTH_URL}oauth/device/token") { json(body) }.answer<TraktTokenResponseDto>()

    override suspend fun refreshToken(body: TraktRefreshTokenRequestDto): Response<TraktTokenResponseDto> =
        http.ask("POST", base, "\${TRAKT_AUTH_URL}oauth/token") { json(body) }.answer<TraktTokenResponseDto>()

    override suspend fun revokeToken(body: TraktRevokeRequestDto): Response<Unit> =
        http.ask("POST", base, "\${TRAKT_AUTH_URL}oauth/revoke") { json(body) }.empty()

    override suspend fun getUserSettings(authorization: String): Response<TraktUserSettingsResponseDto> =
        http.ask("GET", base, "users/settings") { header("Authorization", authorization) }.answer<TraktUserSettingsResponseDto>()

    override suspend fun getUserStats(authorization: String, id: String): Response<TraktUserStatsResponseDto> =
        http.ask("GET", base, "users/{id}/stats") { header("Authorization", authorization); path("id", id) }.answer<TraktUserStatsResponseDto>()

    override suspend fun scrobbleStart(authorization: String, body: TraktScrobbleRequestDto): Response<TraktScrobbleResponseDto> =
        http.ask("POST", base, "scrobble/start") { header("Authorization", authorization); json(body) }.answer<TraktScrobbleResponseDto>()

    override suspend fun scrobbleStop(authorization: String, body: TraktScrobbleRequestDto): Response<TraktScrobbleResponseDto> =
        http.ask("POST", base, "scrobble/stop") { header("Authorization", authorization); json(body) }.answer<TraktScrobbleResponseDto>()

    override suspend fun getLastActivities(authorization: String): Response<TraktLastActivitiesResponseDto> =
        http.ask("GET", base, "sync/last_activities") { header("Authorization", authorization) }.answer<TraktLastActivitiesResponseDto>()

    override suspend fun getRatings(authorization: String, type: String, page: Int, limit: Int): Response<List<TraktRatingItemDto>> =
        http.ask("GET", base, "sync/ratings/{type}") { header("Authorization", authorization); path("type", type); query("page", page); query("limit", limit) }.answer<List<TraktRatingItemDto>>()

    override suspend fun addRatings(authorization: String, body: TraktRatingsRequestDto): Response<TraktHistoryAddResponseDto> =
        http.ask("POST", base, "sync/ratings") { header("Authorization", authorization); json(body) }.answer<TraktHistoryAddResponseDto>()

    override suspend fun removeRatings(authorization: String, body: TraktRatingsRequestDto): Response<TraktHistoryRemoveResponseDto> =
        http.ask("POST", base, "sync/ratings/remove") { header("Authorization", authorization); json(body) }.answer<TraktHistoryRemoveResponseDto>()

    override suspend fun getPlayback(authorization: String, type: String, startAt: String?, endAt: String?, page: Int?, limit: Int?): Response<List<TraktPlaybackItemDto>> =
        http.ask("GET", base, "sync/playback/{type}") { header("Authorization", authorization); path("type", type); query("start_at", startAt); query("end_at", endAt); query("page", page); query("limit", limit) }.answer<List<TraktPlaybackItemDto>>()

    override suspend fun getWatched(authorization: String, type: String, extended: String?, page: Int, limit: Int): Response<List<TraktWatchedMovieItemDto>> =
        http.ask("GET", base, "sync/watched/{type}") { header("Authorization", authorization); path("type", type); query("extended", extended); query("page", page); query("limit", limit) }.answer<List<TraktWatchedMovieItemDto>>()

    override suspend fun getWatchedShows(authorization: String, extended: String?, page: Int, limit: Int): Response<List<TraktWatchedShowItemDto>> =
        http.ask("GET", base, "sync/watched/shows") { header("Authorization", authorization); query("extended", extended); query("page", page); query("limit", limit) }.answer<List<TraktWatchedShowItemDto>>()

    override suspend fun getHiddenItems(authorization: String, section: String, type: String?, page: Int, limit: Int): Response<List<TraktHiddenItemDto>> =
        http.ask("GET", base, "users/hidden/{section}") { header("Authorization", authorization); path("section", section); query("type", type); query("page", page); query("limit", limit) }.answer<List<TraktHiddenItemDto>>()

    override suspend fun getEpisodeHistory(authorization: String, page: Int, limit: Int, startAt: String?, endAt: String?): Response<List<TraktUserEpisodeHistoryItemDto>> =
        http.ask("GET", base, "sync/history/episodes") { header("Authorization", authorization); query("page", page); query("limit", limit); query("start_at", startAt); query("end_at", endAt) }.answer<List<TraktUserEpisodeHistoryItemDto>>()

    override suspend fun addHistory(authorization: String, body: TraktHistoryAddRequestDto): Response<TraktHistoryAddResponseDto> =
        http.ask("POST", base, "sync/history") { header("Authorization", authorization); json(body) }.answer<TraktHistoryAddResponseDto>()

    override suspend fun getHistoryById(authorization: String, type: String, id: String): Response<List<TraktHistoryItemDto>> =
        http.ask("GET", base, "sync/history/{type}/{id}") { header("Authorization", authorization); path("type", type); path("id", id) }.answer<List<TraktHistoryItemDto>>()

    override suspend fun getShowProgressWatched(authorization: String, id: String, hidden: Boolean, specials: Boolean, countSpecials: Boolean): Response<TraktShowProgressResponseDto> =
        http.ask("GET", base, "shows/{id}/progress/watched") { header("Authorization", authorization); path("id", id); query("hidden", hidden); query("specials", specials); query("count_specials", countSpecials) }.answer<TraktShowProgressResponseDto>()

    override suspend fun getShowSeasons(authorization: String, id: String, extended: String?): Response<List<TraktSeasonDto>> =
        http.ask("GET", base, "shows/{id}/seasons") { header("Authorization", authorization); path("id", id); query("extended", extended) }.answer<List<TraktSeasonDto>>()

    override suspend fun getMyShowsCalendar(authorization: String, startDate: String, days: Int, extended: String): Response<List<TraktCalendarShowDto>> =
        http.ask("GET", base, "calendars/my/shows/{start_date}/{days}") { header("Authorization", authorization); path("start_date", startDate); path("days", days); query("extended", extended) }.answer<List<TraktCalendarShowDto>>()

    override suspend fun getShowSeasonEpisodes(id: String, season: Int, extended: String): Response<List<TraktCalendarEpisodeDto>> =
        http.ask("GET", base, "shows/{id}/seasons/{season}") { path("id", id); path("season", season); query("extended", extended) }.answer<List<TraktCalendarEpisodeDto>>()

    override suspend fun getShowNextEpisode(id: String, extended: String): Response<TraktCalendarEpisodeDto> =
        http.ask("GET", base, "shows/{id}/next_episode") { path("id", id); query("extended", extended) }.answer<TraktCalendarEpisodeDto>()

    override suspend fun getMovieComments(authorization: String, id: String, sort: String, page: Int, limit: Int): Response<List<TraktCommentDto>> =
        http.ask("GET", base, "movies/{id}/comments/{sort}") { header("Authorization", authorization); path("id", id); path("sort", sort); query("page", page); query("limit", limit) }.answer<List<TraktCommentDto>>()

    override suspend fun getShowComments(authorization: String, id: String, sort: String, page: Int, limit: Int): Response<List<TraktCommentDto>> =
        http.ask("GET", base, "shows/{id}/comments/{sort}") { header("Authorization", authorization); path("id", id); path("sort", sort); query("page", page); query("limit", limit) }.answer<List<TraktCommentDto>>()

    override suspend fun getEpisodeComments(authorization: String, id: String, season: Int, episode: Int, sort: String, page: Int, limit: Int): Response<List<TraktCommentDto>> =
        http.ask("GET", base, "shows/{id}/seasons/{season}/episodes/{episode}/comments/{sort}") { header("Authorization", authorization); path("id", id); path("season", season); path("episode", episode); path("sort", sort); query("page", page); query("limit", limit) }.answer<List<TraktCommentDto>>()

    override suspend fun getMovieRelated(authorization: String?, id: String, extended: String, page: Int, limit: Int): Response<List<TraktMovieDto>> =
        http.ask("GET", base, "movies/{id}/related") { header("Authorization", authorization); path("id", id); query("extended", extended); query("page", page); query("limit", limit) }.answer<List<TraktMovieDto>>()

    override suspend fun getShowRelated(authorization: String?, id: String, extended: String, page: Int, limit: Int): Response<List<TraktShowDto>> =
        http.ask("GET", base, "shows/{id}/related") { header("Authorization", authorization); path("id", id); query("extended", extended); query("page", page); query("limit", limit) }.answer<List<TraktShowDto>>()

    override suspend fun searchById(authorization: String, idType: String, id: String, type: String): Response<List<TraktSearchResultDto>> =
        http.ask("GET", base, "search/{id_type}/{id}") { header("Authorization", authorization); path("id_type", idType); path("id", id); query("type", type) }.answer<List<TraktSearchResultDto>>()

    override suspend fun searchLists(authorization: String?, query: String, extended: String, page: Int, limit: Int): Response<List<TraktSearchResultDto>> =
        http.ask("GET", base, "search/list") { header("Authorization", authorization); query("query", query); query("extended", extended); query("page", page); query("limit", limit) }.answer<List<TraktSearchResultDto>>()

    override suspend fun getTrendingLists(authorization: String?, extended: String, page: Int, limit: Int): Response<List<TraktProminentListDto>> =
        http.ask("GET", base, "lists/trending") { header("Authorization", authorization); query("extended", extended); query("page", page); query("limit", limit) }.answer<List<TraktProminentListDto>>()

    override suspend fun getPopularLists(authorization: String?, extended: String, page: Int, limit: Int): Response<List<TraktProminentListDto>> =
        http.ask("GET", base, "lists/popular") { header("Authorization", authorization); query("extended", extended); query("page", page); query("limit", limit) }.answer<List<TraktProminentListDto>>()

    override suspend fun getPublicList(authorization: String?, id: String, extended: String): Response<TraktListSummaryDto> =
        http.ask("GET", base, "lists/{id}") { header("Authorization", authorization); path("id", id); query("extended", extended) }.answer<TraktListSummaryDto>()

    override suspend fun getPublicListItems(authorization: String?, id: String, type: String, extended: String, page: Int, limit: Int, sortBy: String?, sortHow: String?): Response<List<TraktListItemDto>> =
        http.ask("GET", base, "lists/{id}/items/{type}") { header("Authorization", authorization); path("id", id); path("type", type); query("extended", extended); query("page", page); query("limit", limit); query("sort_by", sortBy); query("sort_how", sortHow) }.answer<List<TraktListItemDto>>()

    override suspend fun deletePlayback(authorization: String, playbackId: Long): Response<Unit> =
        http.ask("DELETE", base, "sync/playback/{id}") { header("Authorization", authorization); path("id", playbackId) }.empty()

    override suspend fun removeHistory(authorization: String, body: TraktHistoryRemoveRequestDto): Response<TraktHistoryRemoveResponseDto> =
        http.ask("POST", base, "sync/history/remove") { header("Authorization", authorization); json(body) }.answer<TraktHistoryRemoveResponseDto>()

    override suspend fun getUserLists(authorization: String, id: String): Response<List<TraktListSummaryDto>> =
        http.ask("GET", base, "users/{id}/lists") { header("Authorization", authorization); path("id", id) }.answer<List<TraktListSummaryDto>>()

    override suspend fun createUserList(authorization: String, id: String, body: TraktCreateOrUpdateListRequestDto): Response<TraktListSummaryDto> =
        http.ask("POST", base, "users/{id}/lists") { header("Authorization", authorization); path("id", id); json(body) }.answer<TraktListSummaryDto>()

    override suspend fun updateUserList(authorization: String, id: String, listId: String, body: TraktCreateOrUpdateListRequestDto): Response<TraktListSummaryDto> =
        http.ask("PUT", base, "users/{id}/lists/{list_id}") { header("Authorization", authorization); path("id", id); path("list_id", listId); json(body) }.answer<TraktListSummaryDto>()

    override suspend fun deleteUserList(authorization: String, id: String, listId: String): Response<Unit> =
        http.ask("DELETE", base, "users/{id}/lists/{list_id}") { header("Authorization", authorization); path("id", id); path("list_id", listId) }.empty()

    override suspend fun reorderUserLists(authorization: String, id: String, body: TraktReorderListsRequestDto): Response<TraktReorderListsResponseDto> =
        http.ask("POST", base, "users/{id}/lists/reorder") { header("Authorization", authorization); path("id", id); json(body) }.answer<TraktReorderListsResponseDto>()

    override suspend fun getUserListItems(authorization: String, id: String, listId: String, type: String, extended: String, page: Int, limit: Int, sortBy: String?, sortHow: String?): Response<List<TraktListItemDto>> =
        http.ask("GET", base, "users/{id}/lists/{list_id}/items/{type}") { header("Authorization", authorization); path("id", id); path("list_id", listId); path("type", type); query("extended", extended); query("page", page); query("limit", limit); query("sort_by", sortBy); query("sort_how", sortHow) }.answer<List<TraktListItemDto>>()

    override suspend fun addUserListItems(authorization: String, id: String, listId: String, body: TraktListItemsMutationRequestDto): Response<TraktListItemsMutationResponseDto> =
        http.ask("POST", base, "users/{id}/lists/{list_id}/items") { header("Authorization", authorization); path("id", id); path("list_id", listId); json(body) }.answer<TraktListItemsMutationResponseDto>()

    override suspend fun removeUserListItems(authorization: String, id: String, listId: String, body: TraktListItemsMutationRequestDto): Response<TraktListItemsMutationResponseDto> =
        http.ask("POST", base, "users/{id}/lists/{list_id}/items/remove") { header("Authorization", authorization); path("id", id); path("list_id", listId); json(body) }.answer<TraktListItemsMutationResponseDto>()

    override suspend fun getWatchlist(authorization: String, type: String, page: Int, limit: Int): Response<List<TraktListItemDto>> =
        http.ask("GET", base, "sync/watchlist/{type}") { header("Authorization", authorization); path("type", type); query("page", page); query("limit", limit) }.answer<List<TraktListItemDto>>()

    override suspend fun getUserWatchlist(authorization: String, id: String, type: String, sort: String, extended: String, page: Int, limit: Int): Response<List<TraktListItemDto>> =
        http.ask("GET", base, "users/{id}/watchlist/{type}/{sort}") { header("Authorization", authorization); path("id", id); path("type", type); path("sort", sort); query("extended", extended); query("page", page); query("limit", limit) }.answer<List<TraktListItemDto>>()

    override suspend fun addToWatchlist(authorization: String, body: TraktListItemsMutationRequestDto): Response<TraktListItemsMutationResponseDto> =
        http.ask("POST", base, "sync/watchlist") { header("Authorization", authorization); json(body) }.answer<TraktListItemsMutationResponseDto>()

    override suspend fun removeFromWatchlist(authorization: String, body: TraktListItemsMutationRequestDto): Response<TraktListItemsMutationResponseDto> =
        http.ask("POST", base, "sync/watchlist/remove") { header("Authorization", authorization); json(body) }.answer<TraktListItemsMutationResponseDto>()
}
