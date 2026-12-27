package com.nuvio.tv.data.remote.api

import jvm.*

import retrofit2.Response

interface TmdbApi {
    
        suspend fun findByExternalId(
        externalId: String,
        apiKey: String,
        externalSource: String = "imdb_id",
        language: String? = null
    ): Response<TmdbFindResponse>
    
        suspend fun getMovieExternalIds(
        movieId: Int,
        apiKey: String
    ): Response<TmdbExternalIdsResponse>
    
        suspend fun getTvExternalIds(
        tvId: Int,
        apiKey: String
    ): Response<TmdbExternalIdsResponse>

        suspend fun getMovieVideos(
        movieId: Int,
        apiKey: String,
        language: String = "en-US"
    ): Response<TmdbVideosResponse>

        suspend fun getTvVideos(
        tvId: Int,
        apiKey: String,
        language: String = "en-US"
    ): Response<TmdbVideosResponse>

        suspend fun getMovieDetails(
        movieId: Int,
        apiKey: String,
        language: String? = null
    ): Response<TmdbDetailsResponse>

        suspend fun getTvDetails(
        tvId: Int,
        apiKey: String,
        language: String? = null
    ): Response<TmdbDetailsResponse>

        suspend fun getMovieCredits(
        movieId: Int,
        apiKey: String,
        language: String? = null
    ): Response<TmdbCreditsResponse>

        suspend fun getTvCredits(
        tvId: Int,
        apiKey: String,
        language: String? = null
    ): Response<TmdbCreditsResponse>

        suspend fun getTvAggregateCredits(
        tvId: Int,
        apiKey: String,
        language: String? = null
    ): Response<TmdbAggregateCreditsResponse>

        suspend fun getMovieImages(
        movieId: Int,
        apiKey: String,
        includeImageLanguage: String = "en,null"
    ): Response<TmdbImagesResponse>

        suspend fun getTvImages(
        tvId: Int,
        apiKey: String,
        includeImageLanguage: String = "en,null"
    ): Response<TmdbImagesResponse>

        suspend fun getMovieReleaseDates(
        movieId: Int,
        apiKey: String
    ): Response<TmdbMovieReleaseDatesResponse>

        suspend fun getTvContentRatings(
        tvId: Int,
        apiKey: String
    ): Response<TmdbTvContentRatingsResponse>

        suspend fun getMovieRecommendations(
        movieId: Int,
        apiKey: String,
        language: String? = null,
        page: Int = 1
    ): Response<TmdbRecommendationsResponse>

        suspend fun getMovieFacts(
        movieId: Int,
        apiKey: String,
        language: String? = null
    ): Response<ScoutTitleFacts>

        suspend fun getTvFacts(
        tvId: Int,
        apiKey: String,
        language: String? = null
    ): Response<ScoutTitleFacts>

        suspend fun getTrendingWeek(
        apiKey: String,
        language: String? = null,
        page: Int = 1
    ): Response<TmdbRecommendationsResponse>

        suspend fun discoverPlayableMovies(
        apiKey: String,
        language: String? = null,
        page: Int = 1,
        from: String,
        to: String,
        /** Films that are out again, such as an anniversary edition, are not new. */
        firstOutFrom: String,
        votes: Int
    ): Response<TmdbDiscoverResponse>

        suspend fun discoverAiringTv(
        apiKey: String,
        language: String? = null,
        page: Int = 1,
        from: String,
        to: String,
        firstOutFrom: String,
        votes: Int
    ): Response<TmdbDiscoverResponse>

        suspend fun getTvRecommendations(
        tvId: Int,
        apiKey: String,
        language: String? = null,
        page: Int = 1
    ): Response<TmdbRecommendationsResponse>

        suspend fun getCollectionDetails(
        collectionId: Int,
        apiKey: String,
        language: String? = null
    ): Response<TmdbCollectionResponse>

        suspend fun getTvSeasonDetails(
        tvId: Int,
        seasonNumber: Int,
        apiKey: String,
        language: String? = null
    ): Response<TmdbSeasonResponse>

        suspend fun getPersonDetails(
        personId: Int,
        apiKey: String,
        language: String? = null
    ): Response<TmdbPersonResponse>

        suspend fun getPersonCombinedCredits(
        personId: Int,
        apiKey: String,
        language: String? = null
    ): Response<TmdbPersonCreditsResponse>

        suspend fun getCompanyDetails(
        companyId: Int,
        apiKey: String
    ): Response<TmdbCompanyDetailsResponse>

        suspend fun getNetworkDetails(
        networkId: Int,
        apiKey: String
    ): Response<TmdbNetworkDetailsResponse>

        suspend fun discoverMovies(
        apiKey: String,
        language: String? = null,
        page: Int = 1,
        sortBy: String? = null,
        withCompanies: String? = null,
        releaseDateLte: String? = null,
        voteCountGte: Int? = null,
        withGenres: String? = null,
        releaseDateGte: String? = null,
        voteAverageGte: Double? = null,
        voteAverageLte: Double? = null,
        withOriginalLanguage: String? = null,
        withOriginCountry: String? = null,
        withKeywords: String? = null,
        year: Int? = null,
        watchRegion: String? = null,
        withWatchProviders: String? = null,
        withWatchMonetizationTypes: String? = null,
        withoutCompanies: String? = null,
        withoutGenres: String? = null,
        withoutKeywords: String? = null,
        withoutWatchProviders: String? = null,
        voteCountLte: Int? = null,
        withRuntimeLte: Int? = null,
        withRuntimeGte: Int? = null,
        certificationCountry: String? = null,
        certificationLte: String? = null
    ): Response<TmdbDiscoverResponse>

        suspend fun discoverCountryMovies(
        apiKey: String,
        language: String? = null,
        page: Int = 1,
        sortBy: String? = null,
        releaseDateLte: String? = null,
        releaseDateGte: String? = null,
        voteCountGte: Int? = null,
        voteAverageGte: Double? = null,
        withGenres: String? = null,
        withoutGenres: String? = null,
        withOriginCountry: String? = null,
        withOriginalLanguage: String? = null,
        watchRegion: String? = null,
        withWatchMonetizationTypes: String? = null,
        certificationCountry: String? = null,
        certificationLte: String? = null,
        region: String? = null,
        withReleaseType: String? = null,
        regionalReleaseGte: String? = null,
        regionalReleaseLte: String? = null
    ): Response<TmdbDiscoverResponse>

        suspend fun discoverTv(
        apiKey: String,
        language: String? = null,
        page: Int = 1,
        sortBy: String? = null,
        withCompanies: String? = null,
        withNetworks: String? = null,
        firstAirDateLte: String? = null,
        voteCountGte: Int? = null,
        withGenres: String? = null,
        firstAirDateGte: String? = null,
        voteAverageGte: Double? = null,
        voteAverageLte: Double? = null,
        withOriginalLanguage: String? = null,
        withOriginCountry: String? = null,
        withKeywords: String? = null,
        firstAirDateYear: Int? = null,
        withStatus: String? = null,
        watchRegion: String? = null,
        withWatchProviders: String? = null,
        withWatchMonetizationTypes: String? = null,
        withoutCompanies: String? = null,
        withoutGenres: String? = null,
        withoutKeywords: String? = null,
        withoutWatchProviders: String? = null,
        voteCountLte: Int? = null,
        withRuntimeLte: Int? = null,
        withRuntimeGte: Int? = null,
        certificationCountry: String? = null,
        certificationLte: String? = null,
        withType: String? = null
    ): Response<TmdbDiscoverResponse>

        suspend fun getListDetails(
        listId: Int,
        apiKey: String,
        language: String? = null,
        page: Int = 1
    ): Response<TmdbListDetailsResponse>

        suspend fun searchMovies(
        apiKey: String,
        query: String,
        language: String? = null,
        includeAdult: Boolean = false
    ): Response<TmdbDiscoverResponse>

        suspend fun searchTv(
        apiKey: String,
        query: String,
        language: String? = null,
        includeAdult: Boolean = false
    ): Response<TmdbDiscoverResponse>

        suspend fun searchCompanies(
        apiKey: String,
        query: String,
        page: Int = 1
    ): Response<TmdbCompanySearchResponse>

        suspend fun searchCollections(
        apiKey: String,
        query: String,
        language: String? = null,
        page: Int = 1,
        includeAdult: Boolean = false
    ): Response<TmdbCollectionSearchResponse>

    /** The services TMDB has titles for in a country. */
        suspend fun getWatchProviders(
        apiKey: String,
        region: String
    ): Response<TmdbWatchProvidersResponse>

        suspend fun getMovieGenres(
        apiKey: String,
        language: String? = null
    ): Response<TmdbGenresResponse>

        suspend fun getTvGenres(
        apiKey: String,
        language: String? = null
    ): Response<TmdbGenresResponse>

        suspend fun searchKeywords(
        apiKey: String,
        query: String,
        page: Int = 1
    ): Response<TmdbKeywordSearchResponse>

        suspend fun getMovieAlternativeTitles(
        movieId: Int,
        apiKey: String
    ): Response<TmdbAlternativeTitlesResponse>

        suspend fun getTvAlternativeTitles(
        tvId: Int,
        apiKey: String
    ): Response<TmdbAlternativeTitlesResponse>

    /** A movie's details in [language] with its posters in [posterLanguages], in one request. */
        suspend fun getMovieDetailsWithPosters(
        movieId: Int,
        apiKey: String,
        language: String,
        posterLanguages: String
    ): Response<TmdbDetailsWithPostersResponse>

        suspend fun getTvDetailsWithPosters(
        tvId: Int,
        apiKey: String,
        language: String,
        posterLanguages: String
    ): Response<TmdbDetailsWithPostersResponse>

    /** A movie's title and year with every other name it goes by, in one request. */
        suspend fun getMovieNames(
        movieId: Int,
        apiKey: String
    ): Response<TmdbMovieNamesResponse>

    /** Shows whose names match [query]: other shows of a show's name. */
        suspend fun searchTvNames(
        apiKey: String,
        query: String
    ): Response<TmdbTvSearchResponse>
}

@kotlinx.serialization.Serializable
data class TmdbTvSearchResponse(
    @kotlinx.serialization.SerialName("results") val results: List<TmdbTvSearchResult>? = null
)

@kotlinx.serialization.Serializable
data class TmdbTvSearchResult(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("first_air_date") val firstAirDate: String? = null,
    @kotlinx.serialization.SerialName("origin_country") val originCountry: List<String>? = null,
    @kotlinx.serialization.SerialName("vote_count") val voteCount: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbMovieNamesResponse(
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("original_title") val originalTitle: String? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null,
    @kotlinx.serialization.SerialName("alternative_titles") val alternativeTitles: TmdbAlternativeTitlesResponse? = null,
    @kotlinx.serialization.SerialName("translations") val translations: TmdbTranslationsResponse? = null,
    @kotlinx.serialization.SerialName("original_language") val originalLanguage: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbTranslationsResponse(
    @kotlinx.serialization.SerialName("translations") val translations: List<TmdbTranslation>? = null
)

@kotlinx.serialization.Serializable
data class TmdbTranslation(
    @kotlinx.serialization.SerialName("data") val data: TmdbTranslationData? = null
)

@kotlinx.serialization.Serializable
data class TmdbTranslationData(
    @kotlinx.serialization.SerialName("title") val title: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbAlternativeTitlesResponse(
    @kotlinx.serialization.SerialName("titles") val movieTitles: List<TmdbAlternativeTitle>? = null,
    @kotlinx.serialization.SerialName("results") val tvTitles: List<TmdbAlternativeTitle>? = null
)

@kotlinx.serialization.Serializable
data class TmdbAlternativeTitle(
    @kotlinx.serialization.SerialName("iso_3166_1") val countryCode: String? = null,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbFindResponse(
    @kotlinx.serialization.SerialName("movie_results") val movieResults: List<TmdbFindResult>? = null,
    @kotlinx.serialization.SerialName("tv_results") val tvResults: List<TmdbFindResult>? = null,
    @kotlinx.serialization.SerialName("tv_episode_results") val tvEpisodeResults: List<TmdbFindResult>? = null,
    @kotlinx.serialization.SerialName("tv_season_results") val tvSeasonResults: List<TmdbFindResult>? = null
)

@kotlinx.serialization.Serializable
data class TmdbFindResult(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("media_type") val mediaType: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbExternalIdsResponse(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("imdb_id") val imdbId: String? = null,
    @kotlinx.serialization.SerialName("tvdb_id") val tvdbId: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbVideosResponse(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("results") val results: List<TmdbVideoResult> = emptyList()
)

@kotlinx.serialization.Serializable
data class TmdbVideoResult(
    @kotlinx.serialization.SerialName("iso_639_1") val iso6391: String? = null,
    @kotlinx.serialization.SerialName("iso_3166_1") val iso31661: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("key") val key: String? = null,
    @kotlinx.serialization.SerialName("site") val site: String? = null,
    @kotlinx.serialization.SerialName("size") val size: Int? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("official") val official: Boolean? = null,
    @kotlinx.serialization.SerialName("published_at") val publishedAt: String? = null,
    @kotlinx.serialization.SerialName("id") val id: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbDetailsResponse(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_title") val originalTitle: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("genres") val genres: List<TmdbGenre>? = null,
    @kotlinx.serialization.SerialName("created_by") val createdBy: List<TmdbCreatedBy>? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null,
    @kotlinx.serialization.SerialName("first_air_date") val firstAirDate: String? = null,
    @kotlinx.serialization.SerialName("runtime") val runtime: Int? = null,
    @kotlinx.serialization.SerialName("episode_run_time") val episodeRunTime: List<Int>? = null,
    @kotlinx.serialization.SerialName("vote_average") val voteAverage: Double? = null,
    @kotlinx.serialization.SerialName("vote_count") val voteCount: Int? = null,
    @kotlinx.serialization.SerialName("production_companies") val productionCompanies: List<TmdbCompany>? = null,
    @kotlinx.serialization.SerialName("networks") val networks: List<TmdbNetwork>? = null,
    @kotlinx.serialization.SerialName("production_countries") val productionCountries: List<TmdbCountry>? = null,
    @kotlinx.serialization.SerialName("origin_country") val originCountry: List<String>? = null,
    @kotlinx.serialization.SerialName("original_language") val originalLanguage: String? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("last_air_date") val lastAirDate: String? = null,
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("belongs_to_collection") val belongsToCollection: TmdbCollectionSummary? = null,
    @kotlinx.serialization.SerialName("next_episode_to_air") val nextEpisodeToAir: TmdbEpisodeToAir? = null,
    @kotlinx.serialization.SerialName("last_episode_to_air") val lastEpisodeToAir: TmdbEpisodeToAir? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<TmdbSeasonSummary>? = null
)

@kotlinx.serialization.Serializable
data class TmdbSeasonSummary(
    @kotlinx.serialization.SerialName("season_number") val seasonNumber: Int? = null,
    @kotlinx.serialization.SerialName("episode_count") val episodeCount: Int? = null,
    @kotlinx.serialization.SerialName("air_date") val airDate: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbEpisodeToAir(
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("air_date") val airDate: String? = null,
    @kotlinx.serialization.SerialName("season_number") val seasonNumber: Int? = null,
    @kotlinx.serialization.SerialName("episode_number") val episodeNumber: Int? = null,
    @kotlinx.serialization.SerialName("episode_type") val episodeType: String? = null,
    @kotlinx.serialization.SerialName("runtime") val runtime: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbCreatedBy(
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("profile_path") val profilePath: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbGenre(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String
)

@kotlinx.serialization.Serializable
data class TmdbCompany(
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("logo_path") val logoPath: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbNetwork(
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("logo_path") val logoPath: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbCreditsResponse(
    @kotlinx.serialization.SerialName("cast") val cast: List<TmdbCastMember>? = null,
    @kotlinx.serialization.SerialName("crew") val crew: List<TmdbCrewMember>? = null
)

@kotlinx.serialization.Serializable
data class TmdbAggregateCreditsResponse(
    @kotlinx.serialization.SerialName("cast") val cast: List<TmdbAggregateCastMember>? = null,
    @kotlinx.serialization.SerialName("crew") val crew: List<TmdbAggregateCrewMember>? = null
)

@kotlinx.serialization.Serializable
data class TmdbAggregateCastMember(
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("roles") val roles: List<TmdbAggregateRole>? = null,
    @kotlinx.serialization.SerialName("profile_path") val profilePath: String? = null,
    @kotlinx.serialization.SerialName("total_episode_count") val totalEpisodeCount: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbAggregateRole(
    @kotlinx.serialization.SerialName("character") val character: String? = null,
    @kotlinx.serialization.SerialName("episode_count") val episodeCount: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbAggregateCrewMember(
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("jobs") val jobs: List<TmdbAggregateJob>? = null,
    @kotlinx.serialization.SerialName("profile_path") val profilePath: String? = null,
    @kotlinx.serialization.SerialName("department") val department: String? = null,
    @kotlinx.serialization.SerialName("total_episode_count") val totalEpisodeCount: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbAggregateJob(
    @kotlinx.serialization.SerialName("job") val job: String? = null,
    @kotlinx.serialization.SerialName("episode_count") val episodeCount: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbCastMember(
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("character") val character: String? = null,
    @kotlinx.serialization.SerialName("profile_path") val profilePath: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbCrewMember(
    @kotlinx.serialization.SerialName("id") val id: Int? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("job") val job: String? = null,
    @kotlinx.serialization.SerialName("department") val department: String? = null,
    @kotlinx.serialization.SerialName("profile_path") val profilePath: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbDetailsWithPostersResponse(
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("images") val images: TmdbPosterImages? = null
)

@kotlinx.serialization.Serializable
data class TmdbPosterImages(
    @kotlinx.serialization.SerialName("posters") val posters: List<TmdbImage>? = null
)

@kotlinx.serialization.Serializable
data class TmdbImagesResponse(
    @kotlinx.serialization.SerialName("logos") val logos: List<TmdbImage>? = null,
    @kotlinx.serialization.SerialName("backdrops") val backdrops: List<TmdbImage>? = null
)

@kotlinx.serialization.Serializable
data class TmdbMovieReleaseDatesResponse(
    @kotlinx.serialization.SerialName("results") val results: List<TmdbMovieReleaseDateCountry>? = null
)

@kotlinx.serialization.Serializable
data class TmdbMovieReleaseDateCountry(
    @kotlinx.serialization.SerialName("iso_3166_1") val iso31661: String? = null,
    @kotlinx.serialization.SerialName("release_dates") val releaseDates: List<TmdbMovieReleaseDateItem>? = null
)

@kotlinx.serialization.Serializable
data class TmdbMovieReleaseDateItem(
    @kotlinx.serialization.SerialName("certification") val certification: String? = null,
    @kotlinx.serialization.SerialName("type") val type: Int? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbTvContentRatingsResponse(
    @kotlinx.serialization.SerialName("results") val results: List<TmdbTvContentRatingItem>? = null
)

@kotlinx.serialization.Serializable
data class TmdbTvContentRatingItem(
    @kotlinx.serialization.SerialName("iso_3166_1") val iso31661: String? = null,
    @kotlinx.serialization.SerialName("rating") val rating: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbImage(
    @kotlinx.serialization.SerialName("file_path") val filePath: String? = null,
    @kotlinx.serialization.SerialName("iso_639_1") val iso6391: String? = null,
    @kotlinx.serialization.SerialName("iso_3166_1") val iso31661: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbCountry(
    @kotlinx.serialization.SerialName("iso_3166_1") val iso31661: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbSeasonResponse(
    @kotlinx.serialization.SerialName("season_number") val seasonNumber: Int? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TmdbEpisode>? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbEpisode(
    @kotlinx.serialization.SerialName("episode_number") val episodeNumber: Int? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("still_path") val stillPath: String? = null,
    @kotlinx.serialization.SerialName("air_date") val airDate: String? = null,
    @kotlinx.serialization.SerialName("runtime") val runtime: Int? = null,
    @kotlinx.serialization.SerialName("season_number") val seasonNumber: Int? = null,
    @kotlinx.serialization.SerialName("episode_type") val episodeType: String? = null,
    @kotlinx.serialization.SerialName("id") val id: Long? = null
)

@kotlinx.serialization.Serializable
data class TmdbRecommendationsResponse(
    @kotlinx.serialization.SerialName("results") val results: List<TmdbRecommendationResult>? = null
)

@kotlinx.serialization.Serializable
data class TmdbDiscoverResponse(
    @kotlinx.serialization.SerialName("page") val page: Int? = null,
    @kotlinx.serialization.SerialName("results") val results: List<TmdbDiscoverResult>? = null,
    @kotlinx.serialization.SerialName("total_pages") val totalPages: Int? = null,
    @kotlinx.serialization.SerialName("total_results") val totalResults: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbListDetailsResponse(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("item_count") val itemCount: Int? = null,
    @kotlinx.serialization.SerialName("items") val items: List<TmdbListItem>? = null,
    @kotlinx.serialization.SerialName("page") val page: Int? = null,
    @kotlinx.serialization.SerialName("total_pages") val totalPages: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbListItem(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_title") val originalTitle: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("media_type") val mediaType: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null,
    @kotlinx.serialization.SerialName("first_air_date") val firstAirDate: String? = null,
    @kotlinx.serialization.SerialName("vote_average") val voteAverage: Double? = null,
    @kotlinx.serialization.SerialName("vote_count") val voteCount: Int? = null,
    @kotlinx.serialization.SerialName("genre_ids") val genreIds: List<Int>? = null
)

@kotlinx.serialization.Serializable
data class TmdbCompanySearchResponse(
    @kotlinx.serialization.SerialName("page") val page: Int? = null,
    @kotlinx.serialization.SerialName("results") val results: List<TmdbCompanySearchResult>? = null,
    @kotlinx.serialization.SerialName("total_pages") val totalPages: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbCompanySearchResult(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("logo_path") val logoPath: String? = null,
    @kotlinx.serialization.SerialName("origin_country") val originCountry: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbCollectionSearchResponse(
    @kotlinx.serialization.SerialName("page") val page: Int? = null,
    @kotlinx.serialization.SerialName("results") val results: List<TmdbCollectionSearchResult>? = null,
    @kotlinx.serialization.SerialName("total_pages") val totalPages: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbCollectionSearchResult(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbGenresResponse(
    @kotlinx.serialization.SerialName("genres") val genres: List<TmdbGenre>? = null
)

@kotlinx.serialization.Serializable
data class TmdbKeywordSearchResponse(
    @kotlinx.serialization.SerialName("page") val page: Int? = null,
    @kotlinx.serialization.SerialName("results") val results: List<TmdbKeywordSearchResult>? = null,
    @kotlinx.serialization.SerialName("total_pages") val totalPages: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbKeywordSearchResult(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbDiscoverResult(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_title") val originalTitle: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null,
    @kotlinx.serialization.SerialName("first_air_date") val firstAirDate: String? = null,
    @kotlinx.serialization.SerialName("vote_average") val voteAverage: Double? = null,
    @kotlinx.serialization.SerialName("vote_count") val voteCount: Int? = null,
    @kotlinx.serialization.SerialName("genre_ids") val genreIds: List<Int>? = null,
    @kotlinx.serialization.SerialName("origin_country") val originCountry: List<String>? = null,
    @kotlinx.serialization.SerialName("popularity") val popularity: Double? = null,
    @kotlinx.serialization.SerialName("original_language") val originalLanguage: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbRecommendationResult(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_title") val originalTitle: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("media_type") val mediaType: String? = null,
    @kotlinx.serialization.SerialName("original_language") val originalLanguage: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null,
    @kotlinx.serialization.SerialName("first_air_date") val firstAirDate: String? = null,
    @kotlinx.serialization.SerialName("vote_average") val voteAverage: Double? = null,
    @kotlinx.serialization.SerialName("genre_ids") val genreIds: List<Int>? = null,
    @kotlinx.serialization.SerialName("vote_count") val voteCount: Int? = null
)

// ── Person / Cast Detail DTOs ──

@kotlinx.serialization.Serializable
data class TmdbPersonResponse(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("biography") val biography: String? = null,
    @kotlinx.serialization.SerialName("birthday") val birthday: String? = null,
    @kotlinx.serialization.SerialName("deathday") val deathday: String? = null,
    @kotlinx.serialization.SerialName("place_of_birth") val placeOfBirth: String? = null,
    @kotlinx.serialization.SerialName("profile_path") val profilePath: String? = null,
    @kotlinx.serialization.SerialName("known_for_department") val knownForDepartment: String? = null,
    @kotlinx.serialization.SerialName("also_known_as") val alsoKnownAs: List<String>? = null,
    @kotlinx.serialization.SerialName("imdb_id") val imdbId: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbPersonCreditsResponse(
    @kotlinx.serialization.SerialName("cast") val cast: List<TmdbPersonCreditCast>? = null,
    @kotlinx.serialization.SerialName("crew") val crew: List<TmdbPersonCreditCrew>? = null
)

@kotlinx.serialization.Serializable
data class TmdbPersonCreditCast(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_title") val originalTitle: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("media_type") val mediaType: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null,
    @kotlinx.serialization.SerialName("first_air_date") val firstAirDate: String? = null,
    @kotlinx.serialization.SerialName("character") val character: String? = null,
    @kotlinx.serialization.SerialName("vote_average") val voteAverage: Double? = null,
    @kotlinx.serialization.SerialName("vote_count") val voteCount: Int? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("genre_ids") val genreIds: List<Int>? = null
)

@kotlinx.serialization.Serializable
data class TmdbPersonCreditCrew(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("original_title") val originalTitle: String? = null,
    @kotlinx.serialization.SerialName("original_name") val originalName: String? = null,
    @kotlinx.serialization.SerialName("media_type") val mediaType: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null,
    @kotlinx.serialization.SerialName("first_air_date") val firstAirDate: String? = null,
    @kotlinx.serialization.SerialName("job") val job: String? = null,
    @kotlinx.serialization.SerialName("vote_average") val voteAverage: Double? = null,
    @kotlinx.serialization.SerialName("vote_count") val voteCount: Int? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("genre_ids") val genreIds: List<Int>? = null,
    @kotlinx.serialization.SerialName("original_language") val originalLanguage: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbCollectionResponse(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null,
    @kotlinx.serialization.SerialName("parts") val parts: List<TmdbCollectionPart>? = null
)

@kotlinx.serialization.Serializable
data class TmdbCollectionPart(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("original_title") val originalTitle: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null,
    @kotlinx.serialization.SerialName("vote_average") val voteAverage: Double? = null,
    @kotlinx.serialization.SerialName("vote_count") val voteCount: Int? = null
)

@kotlinx.serialization.Serializable
data class TmdbCollectionSummary(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbCompanyDetailsResponse(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("headquarters") val headquarters: String? = null,
    @kotlinx.serialization.SerialName("homepage") val homepage: String? = null,
    @kotlinx.serialization.SerialName("logo_path") val logoPath: String? = null,
    @kotlinx.serialization.SerialName("origin_country") val originCountry: String? = null
)

@kotlinx.serialization.Serializable
data class TmdbWatchProvidersResponse(@kotlinx.serialization.SerialName("results") val results: List<TmdbWatchProvider>? = null)

@kotlinx.serialization.Serializable
data class TmdbWatchProvider(@kotlinx.serialization.SerialName("provider_id") val id: Int? = null)

@kotlinx.serialization.Serializable
data class TmdbNetworkDetailsResponse(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("headquarters") val headquarters: String? = null,
    @kotlinx.serialization.SerialName("homepage") val homepage: String? = null,
    @kotlinx.serialization.SerialName("logo_path") val logoPath: String? = null,
    @kotlinx.serialization.SerialName("origin_country") val originCountry: String? = null
)
