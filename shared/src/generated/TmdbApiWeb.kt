package com.nuvio.tv.data.remote.api

import retrofit2.Response
import retrofit2.*

class TmdbApiWeb(private val http: WebHttp, private val base: String) : TmdbApi {
    override suspend fun findByExternalId(externalId: String, apiKey: String, externalSource: String, language: String?): Response<TmdbFindResponse> =
        http.ask("GET", base, "find/{external_id}") { path("external_id", externalId); query("api_key", apiKey); query("external_source", externalSource); query("language", language) }.answer<TmdbFindResponse>()

    override suspend fun getMovieExternalIds(movieId: Int, apiKey: String): Response<TmdbExternalIdsResponse> =
        http.ask("GET", base, "movie/{movie_id}/external_ids") { path("movie_id", movieId); query("api_key", apiKey) }.answer<TmdbExternalIdsResponse>()

    override suspend fun getTvExternalIds(tvId: Int, apiKey: String): Response<TmdbExternalIdsResponse> =
        http.ask("GET", base, "tv/{tv_id}/external_ids") { path("tv_id", tvId); query("api_key", apiKey) }.answer<TmdbExternalIdsResponse>()

    override suspend fun getMovieVideos(movieId: Int, apiKey: String, language: String): Response<TmdbVideosResponse> =
        http.ask("GET", base, "movie/{movie_id}/videos") { path("movie_id", movieId); query("api_key", apiKey); query("language", language) }.answer<TmdbVideosResponse>()

    override suspend fun getTvVideos(tvId: Int, apiKey: String, language: String): Response<TmdbVideosResponse> =
        http.ask("GET", base, "tv/{tv_id}/videos") { path("tv_id", tvId); query("api_key", apiKey); query("language", language) }.answer<TmdbVideosResponse>()

    override suspend fun getMovieDetails(movieId: Int, apiKey: String, language: String?): Response<TmdbDetailsResponse> =
        http.ask("GET", base, "movie/{movie_id}") { path("movie_id", movieId); query("api_key", apiKey); query("language", language) }.answer<TmdbDetailsResponse>()

    override suspend fun getTvDetails(tvId: Int, apiKey: String, language: String?): Response<TmdbDetailsResponse> =
        http.ask("GET", base, "tv/{tv_id}") { path("tv_id", tvId); query("api_key", apiKey); query("language", language) }.answer<TmdbDetailsResponse>()

    override suspend fun getMovieCredits(movieId: Int, apiKey: String, language: String?): Response<TmdbCreditsResponse> =
        http.ask("GET", base, "movie/{movie_id}/credits") { path("movie_id", movieId); query("api_key", apiKey); query("language", language) }.answer<TmdbCreditsResponse>()

    override suspend fun getTvCredits(tvId: Int, apiKey: String, language: String?): Response<TmdbCreditsResponse> =
        http.ask("GET", base, "tv/{tv_id}/credits") { path("tv_id", tvId); query("api_key", apiKey); query("language", language) }.answer<TmdbCreditsResponse>()

    override suspend fun getTvAggregateCredits(tvId: Int, apiKey: String, language: String?): Response<TmdbAggregateCreditsResponse> =
        http.ask("GET", base, "tv/{tv_id}/aggregate_credits") { path("tv_id", tvId); query("api_key", apiKey); query("language", language) }.answer<TmdbAggregateCreditsResponse>()

    override suspend fun getMovieImages(movieId: Int, apiKey: String, includeImageLanguage: String): Response<TmdbImagesResponse> =
        http.ask("GET", base, "movie/{movie_id}/images") { path("movie_id", movieId); query("api_key", apiKey); query("include_image_language", includeImageLanguage) }.answer<TmdbImagesResponse>()

    override suspend fun getTvImages(tvId: Int, apiKey: String, includeImageLanguage: String): Response<TmdbImagesResponse> =
        http.ask("GET", base, "tv/{tv_id}/images") { path("tv_id", tvId); query("api_key", apiKey); query("include_image_language", includeImageLanguage) }.answer<TmdbImagesResponse>()

    override suspend fun getMovieReleaseDates(movieId: Int, apiKey: String): Response<TmdbMovieReleaseDatesResponse> =
        http.ask("GET", base, "movie/{movie_id}/release_dates") { path("movie_id", movieId); query("api_key", apiKey) }.answer<TmdbMovieReleaseDatesResponse>()

    override suspend fun getTvContentRatings(tvId: Int, apiKey: String): Response<TmdbTvContentRatingsResponse> =
        http.ask("GET", base, "tv/{tv_id}/content_ratings") { path("tv_id", tvId); query("api_key", apiKey) }.answer<TmdbTvContentRatingsResponse>()

    override suspend fun getMovieRecommendations(movieId: Int, apiKey: String, language: String?, page: Int): Response<TmdbRecommendationsResponse> =
        http.ask("GET", base, "movie/{movie_id}/recommendations") { path("movie_id", movieId); query("api_key", apiKey); query("language", language); query("page", page) }.answer<TmdbRecommendationsResponse>()

    override suspend fun getMovieFacts(movieId: Int, apiKey: String, language: String?): Response<ScoutTitleFacts> =
        http.ask("GET", base, "movie/{movie_id}?append_to_response=keywords,credits,release_dates") { path("movie_id", movieId); query("api_key", apiKey); query("language", language) }.answer<ScoutTitleFacts>()

    override suspend fun getTvFacts(tvId: Int, apiKey: String, language: String?): Response<ScoutTitleFacts> =
        http.ask("GET", base, "tv/{tv_id}?append_to_response=keywords,credits,content_ratings") { path("tv_id", tvId); query("api_key", apiKey); query("language", language) }.answer<ScoutTitleFacts>()

    override suspend fun getTrendingWeek(apiKey: String, language: String?, page: Int): Response<TmdbRecommendationsResponse> =
        http.ask("GET", base, "trending/all/week") { query("api_key", apiKey); query("language", language); query("page", page) }.answer<TmdbRecommendationsResponse>()

    override suspend fun discoverPlayableMovies(apiKey: String, language: String?, page: Int, from: String, to: String, firstOutFrom: String, votes: Int): Response<TmdbDiscoverResponse> =
        http.ask("GET", base, "discover/movie?sort_by=popularity.desc&with_release_type=4%7C5") { query("api_key", apiKey); query("language", language); query("page", page); query("release_date.gte", from); query("release_date.lte", to); query("primary_release_date.gte", firstOutFrom); query("vote_count.gte", votes) }.answer<TmdbDiscoverResponse>()

    override suspend fun discoverAiringTv(apiKey: String, language: String?, page: Int, from: String, to: String, firstOutFrom: String, votes: Int): Response<TmdbDiscoverResponse> =
        http.ask("GET", base, "discover/tv?sort_by=popularity.desc&without_genres=10763,10764,10766,10767") { query("api_key", apiKey); query("language", language); query("page", page); query("air_date.gte", from); query("air_date.lte", to); query("first_air_date.gte", firstOutFrom); query("vote_count.gte", votes) }.answer<TmdbDiscoverResponse>()

    override suspend fun getTvRecommendations(tvId: Int, apiKey: String, language: String?, page: Int): Response<TmdbRecommendationsResponse> =
        http.ask("GET", base, "tv/{tv_id}/recommendations") { path("tv_id", tvId); query("api_key", apiKey); query("language", language); query("page", page) }.answer<TmdbRecommendationsResponse>()

    override suspend fun getCollectionDetails(collectionId: Int, apiKey: String, language: String?): Response<TmdbCollectionResponse> =
        http.ask("GET", base, "collection/{collection_id}") { path("collection_id", collectionId); query("api_key", apiKey); query("language", language) }.answer<TmdbCollectionResponse>()

    override suspend fun getTvSeasonDetails(tvId: Int, seasonNumber: Int, apiKey: String, language: String?): Response<TmdbSeasonResponse> =
        http.ask("GET", base, "tv/{tv_id}/season/{season_number}") { path("tv_id", tvId); path("season_number", seasonNumber); query("api_key", apiKey); query("language", language) }.answer<TmdbSeasonResponse>()

    override suspend fun getPersonDetails(personId: Int, apiKey: String, language: String?): Response<TmdbPersonResponse> =
        http.ask("GET", base, "person/{person_id}") { path("person_id", personId); query("api_key", apiKey); query("language", language) }.answer<TmdbPersonResponse>()

    override suspend fun getPersonCombinedCredits(personId: Int, apiKey: String, language: String?): Response<TmdbPersonCreditsResponse> =
        http.ask("GET", base, "person/{person_id}/combined_credits") { path("person_id", personId); query("api_key", apiKey); query("language", language) }.answer<TmdbPersonCreditsResponse>()

    override suspend fun getCompanyDetails(companyId: Int, apiKey: String): Response<TmdbCompanyDetailsResponse> =
        http.ask("GET", base, "company/{company_id}") { path("company_id", companyId); query("api_key", apiKey) }.answer<TmdbCompanyDetailsResponse>()

    override suspend fun getNetworkDetails(networkId: Int, apiKey: String): Response<TmdbNetworkDetailsResponse> =
        http.ask("GET", base, "network/{network_id}") { path("network_id", networkId); query("api_key", apiKey) }.answer<TmdbNetworkDetailsResponse>()

    override suspend fun discoverMovies(apiKey: String, language: String?, page: Int, sortBy: String?, withCompanies: String?, releaseDateLte: String?, voteCountGte: Int?, withGenres: String?, releaseDateGte: String?, voteAverageGte: Double?, voteAverageLte: Double?, withOriginalLanguage: String?, withOriginCountry: String?, withKeywords: String?, year: Int?, watchRegion: String?, withWatchProviders: String?, withWatchMonetizationTypes: String?, withoutCompanies: String?, withoutGenres: String?, withoutKeywords: String?, withoutWatchProviders: String?, voteCountLte: Int?, withRuntimeLte: Int?, withRuntimeGte: Int?, certificationCountry: String?, certificationLte: String?): Response<TmdbDiscoverResponse> =
        http.ask("GET", base, "discover/movie") { query("api_key", apiKey); query("language", language); query("page", page); query("sort_by", sortBy); query("with_companies", withCompanies); query("primary_release_date.lte", releaseDateLte); query("vote_count.gte", voteCountGte); query("with_genres", withGenres); query("primary_release_date.gte", releaseDateGte); query("vote_average.gte", voteAverageGte); query("vote_average.lte", voteAverageLte); query("with_original_language", withOriginalLanguage); query("with_origin_country", withOriginCountry); query("with_keywords", withKeywords); query("year", year); query("watch_region", watchRegion); query("with_watch_providers", withWatchProviders); query("with_watch_monetization_types", withWatchMonetizationTypes); query("without_companies", withoutCompanies); query("without_genres", withoutGenres); query("without_keywords", withoutKeywords); query("without_watch_providers", withoutWatchProviders); query("vote_count.lte", voteCountLte); query("with_runtime.lte", withRuntimeLte); query("with_runtime.gte", withRuntimeGte); query("certification_country", certificationCountry); query("certification.lte", certificationLte) }.answer<TmdbDiscoverResponse>()

    override suspend fun discoverCountryMovies(apiKey: String, language: String?, page: Int, sortBy: String?, releaseDateLte: String?, releaseDateGte: String?, voteCountGte: Int?, voteAverageGte: Double?, withGenres: String?, withoutGenres: String?, withOriginCountry: String?, withOriginalLanguage: String?, watchRegion: String?, withWatchMonetizationTypes: String?, certificationCountry: String?, certificationLte: String?, region: String?, withReleaseType: String?, regionalReleaseGte: String?, regionalReleaseLte: String?): Response<TmdbDiscoverResponse> =
        http.ask("GET", base, "discover/movie") { query("api_key", apiKey); query("language", language); query("page", page); query("sort_by", sortBy); query("primary_release_date.lte", releaseDateLte); query("primary_release_date.gte", releaseDateGte); query("vote_count.gte", voteCountGte); query("vote_average.gte", voteAverageGte); query("with_genres", withGenres); query("without_genres", withoutGenres); query("with_origin_country", withOriginCountry); query("with_original_language", withOriginalLanguage); query("watch_region", watchRegion); query("with_watch_monetization_types", withWatchMonetizationTypes); query("certification_country", certificationCountry); query("certification.lte", certificationLte); query("region", region); query("with_release_type", withReleaseType); query("release_date.gte", regionalReleaseGte); query("release_date.lte", regionalReleaseLte) }.answer<TmdbDiscoverResponse>()

    override suspend fun discoverTv(apiKey: String, language: String?, page: Int, sortBy: String?, withCompanies: String?, withNetworks: String?, firstAirDateLte: String?, voteCountGte: Int?, withGenres: String?, firstAirDateGte: String?, voteAverageGte: Double?, voteAverageLte: Double?, withOriginalLanguage: String?, withOriginCountry: String?, withKeywords: String?, firstAirDateYear: Int?, withStatus: String?, watchRegion: String?, withWatchProviders: String?, withWatchMonetizationTypes: String?, withoutCompanies: String?, withoutGenres: String?, withoutKeywords: String?, withoutWatchProviders: String?, voteCountLte: Int?, withRuntimeLte: Int?, withRuntimeGte: Int?, certificationCountry: String?, certificationLte: String?, withType: String?): Response<TmdbDiscoverResponse> =
        http.ask("GET", base, "discover/tv") { query("api_key", apiKey); query("language", language); query("page", page); query("sort_by", sortBy); query("with_companies", withCompanies); query("with_networks", withNetworks); query("first_air_date.lte", firstAirDateLte); query("vote_count.gte", voteCountGte); query("with_genres", withGenres); query("first_air_date.gte", firstAirDateGte); query("vote_average.gte", voteAverageGte); query("vote_average.lte", voteAverageLte); query("with_original_language", withOriginalLanguage); query("with_origin_country", withOriginCountry); query("with_keywords", withKeywords); query("first_air_date_year", firstAirDateYear); query("with_status", withStatus); query("watch_region", watchRegion); query("with_watch_providers", withWatchProviders); query("with_watch_monetization_types", withWatchMonetizationTypes); query("without_companies", withoutCompanies); query("without_genres", withoutGenres); query("without_keywords", withoutKeywords); query("without_watch_providers", withoutWatchProviders); query("vote_count.lte", voteCountLte); query("with_runtime.lte", withRuntimeLte); query("with_runtime.gte", withRuntimeGte); query("certification_country", certificationCountry); query("certification.lte", certificationLte); query("with_type", withType) }.answer<TmdbDiscoverResponse>()

    override suspend fun getListDetails(listId: Int, apiKey: String, language: String?, page: Int): Response<TmdbListDetailsResponse> =
        http.ask("GET", base, "list/{list_id}") { path("list_id", listId); query("api_key", apiKey); query("language", language); query("page", page) }.answer<TmdbListDetailsResponse>()

    override suspend fun searchMovies(apiKey: String, query: String, language: String?, includeAdult: Boolean): Response<TmdbDiscoverResponse> =
        http.ask("GET", base, "search/movie") { query("api_key", apiKey); query("query", query); query("language", language); query("include_adult", includeAdult) }.answer<TmdbDiscoverResponse>()

    override suspend fun searchTv(apiKey: String, query: String, language: String?, includeAdult: Boolean): Response<TmdbDiscoverResponse> =
        http.ask("GET", base, "search/tv") { query("api_key", apiKey); query("query", query); query("language", language); query("include_adult", includeAdult) }.answer<TmdbDiscoverResponse>()

    override suspend fun searchCompanies(apiKey: String, query: String, page: Int): Response<TmdbCompanySearchResponse> =
        http.ask("GET", base, "search/company") { query("api_key", apiKey); query("query", query); query("page", page) }.answer<TmdbCompanySearchResponse>()

    override suspend fun searchCollections(apiKey: String, query: String, language: String?, page: Int, includeAdult: Boolean): Response<TmdbCollectionSearchResponse> =
        http.ask("GET", base, "search/collection") { query("api_key", apiKey); query("query", query); query("language", language); query("page", page); query("include_adult", includeAdult) }.answer<TmdbCollectionSearchResponse>()

    override suspend fun getWatchProviders(apiKey: String, region: String): Response<TmdbWatchProvidersResponse> =
        http.ask("GET", base, "watch/providers/tv") { query("api_key", apiKey); query("watch_region", region) }.answer<TmdbWatchProvidersResponse>()

    override suspend fun getMovieGenres(apiKey: String, language: String?): Response<TmdbGenresResponse> =
        http.ask("GET", base, "genre/movie/list") { query("api_key", apiKey); query("language", language) }.answer<TmdbGenresResponse>()

    override suspend fun getTvGenres(apiKey: String, language: String?): Response<TmdbGenresResponse> =
        http.ask("GET", base, "genre/tv/list") { query("api_key", apiKey); query("language", language) }.answer<TmdbGenresResponse>()

    override suspend fun searchKeywords(apiKey: String, query: String, page: Int): Response<TmdbKeywordSearchResponse> =
        http.ask("GET", base, "search/keyword") { query("api_key", apiKey); query("query", query); query("page", page) }.answer<TmdbKeywordSearchResponse>()

    override suspend fun getMovieAlternativeTitles(movieId: Int, apiKey: String): Response<TmdbAlternativeTitlesResponse> =
        http.ask("GET", base, "movie/{movie_id}/alternative_titles") { path("movie_id", movieId); query("api_key", apiKey) }.answer<TmdbAlternativeTitlesResponse>()

    override suspend fun getTvAlternativeTitles(tvId: Int, apiKey: String): Response<TmdbAlternativeTitlesResponse> =
        http.ask("GET", base, "tv/{tv_id}/alternative_titles") { path("tv_id", tvId); query("api_key", apiKey) }.answer<TmdbAlternativeTitlesResponse>()

    override suspend fun getMovieDetailsWithPosters(movieId: Int, apiKey: String, language: String, posterLanguages: String): Response<TmdbDetailsWithPostersResponse> =
        http.ask("GET", base, "movie/{movie_id}?append_to_response=images") { path("movie_id", movieId); query("api_key", apiKey); query("language", language); query("include_image_language", posterLanguages) }.answer<TmdbDetailsWithPostersResponse>()

    override suspend fun getTvDetailsWithPosters(tvId: Int, apiKey: String, language: String, posterLanguages: String): Response<TmdbDetailsWithPostersResponse> =
        http.ask("GET", base, "tv/{tv_id}?append_to_response=images") { path("tv_id", tvId); query("api_key", apiKey); query("language", language); query("include_image_language", posterLanguages) }.answer<TmdbDetailsWithPostersResponse>()

    override suspend fun getMovieNames(movieId: Int, apiKey: String): Response<TmdbMovieNamesResponse> =
        http.ask("GET", base, "movie/{movie_id}?append_to_response=alternative_titles,translations") { path("movie_id", movieId); query("api_key", apiKey) }.answer<TmdbMovieNamesResponse>()

    override suspend fun searchTvNames(apiKey: String, query: String): Response<TmdbTvSearchResponse> =
        http.ask("GET", base, "search/tv") { query("api_key", apiKey); query("query", query) }.answer<TmdbTvSearchResponse>()
}
