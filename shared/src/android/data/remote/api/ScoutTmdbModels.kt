package com.nuvio.tv.data.remote.api

import jvm.*

import com.nuvio.tv.core.scout.ScoutKeyword

@kotlinx.serialization.Serializable
data class ScoutTitleFacts(
    @kotlinx.serialization.SerialName("id") val id: Int,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("poster_path") val posterPath: String? = null,
    @kotlinx.serialization.SerialName("vote_average") val voteAverage: Double? = null,
    @kotlinx.serialization.SerialName("genres") val genres: List<TmdbGenre>? = null,
    @kotlinx.serialization.SerialName("created_by") val createdBy: List<TmdbCreatedBy>? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null,
    @kotlinx.serialization.SerialName("first_air_date") val firstAirDate: String? = null,
    @kotlinx.serialization.SerialName("runtime") val runtime: Int? = null,
    @kotlinx.serialization.SerialName("episode_run_time") val episodeRunTime: List<Int>? = null,
    @kotlinx.serialization.SerialName("vote_count") val voteCount: Int? = null,
    @kotlinx.serialization.SerialName("original_language") val originalLanguage: String? = null,
    @kotlinx.serialization.SerialName("production_countries") val productionCountries: List<TmdbCountry>? = null,
    @kotlinx.serialization.SerialName("origin_country") val originCountry: List<String>? = null,
    @kotlinx.serialization.SerialName("backdrop_path") val backdropPath: String? = null,
    @kotlinx.serialization.SerialName("belongs_to_collection") val collection: ScoutCollectionRef? = null,
    @kotlinx.serialization.SerialName("keywords") val keywords: ScoutKeywordList? = null,
    @kotlinx.serialization.SerialName("credits") val credits: TmdbCreditsResponse? = null,
    @kotlinx.serialization.SerialName("release_dates") val releaseDates: TmdbMovieReleaseDatesResponse? = null,
    @kotlinx.serialization.SerialName("content_ratings") val contentRatings: TmdbTvContentRatingsResponse? = null
)

@kotlinx.serialization.Serializable
data class ScoutCollectionRef(@kotlinx.serialization.SerialName("id") val id: Int)

@kotlinx.serialization.Serializable
data class ScoutKeywordList(
    @kotlinx.serialization.SerialName("keywords") val keywords: List<ScoutKeyword>? = null,
    @kotlinx.serialization.SerialName("results") val results: List<ScoutKeyword>? = null
)
