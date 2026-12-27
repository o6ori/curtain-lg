package com.nuvio.tv.data.remote.dto.trakt

import jvm.*


@kotlinx.serialization.Serializable
data class TraktIdsDto(
    @kotlinx.serialization.SerialName("trakt") val trakt: Int? = null,
    @kotlinx.serialization.SerialName("slug") val slug: String? = null,
    @kotlinx.serialization.SerialName("imdb") val imdb: String? = null,
    @kotlinx.serialization.SerialName("tmdb") val tmdb: Int? = null,
    @kotlinx.serialization.SerialName("tvdb") val tvdb: Int? = null
)

@kotlinx.serialization.Serializable
data class TraktMovieDto(
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("year") val year: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null,
    @kotlinx.serialization.SerialName("tagline") val tagline: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("released") val released: String? = null,
    @kotlinx.serialization.SerialName("runtime") val runtime: Int? = null,
    @kotlinx.serialization.SerialName("country") val country: String? = null,
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("rating") val rating: Double? = null,
    @kotlinx.serialization.SerialName("genres") val genres: List<String>? = null,
    @kotlinx.serialization.SerialName("certification") val certification: String? = null,
    @kotlinx.serialization.SerialName("languages") val languages: List<String>? = null,
    @kotlinx.serialization.SerialName("original_title") val originalTitle: String? = null,
    @kotlinx.serialization.SerialName("images") val images: TraktImagesDto? = null
)

@kotlinx.serialization.Serializable
data class TraktShowDto(
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("year") val year: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null,
    @kotlinx.serialization.SerialName("tagline") val tagline: String? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("first_aired") val firstAired: String? = null,
    @kotlinx.serialization.SerialName("runtime") val runtime: Int? = null,
    @kotlinx.serialization.SerialName("network") val network: String? = null,
    @kotlinx.serialization.SerialName("country") val country: String? = null,
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("rating") val rating: Double? = null,
    @kotlinx.serialization.SerialName("genres") val genres: List<String>? = null,
    @kotlinx.serialization.SerialName("certification") val certification: String? = null,
    @kotlinx.serialization.SerialName("languages") val languages: List<String>? = null,
    @kotlinx.serialization.SerialName("original_title") val originalTitle: String? = null,
    @kotlinx.serialization.SerialName("images") val images: TraktImagesDto? = null
)

@kotlinx.serialization.Serializable
data class TraktImagesDto(
    @kotlinx.serialization.SerialName("fanart") val fanart: List<String>? = null,
    @kotlinx.serialization.SerialName("poster") val poster: List<String>? = null,
    @kotlinx.serialization.SerialName("logo") val logo: List<String>? = null,
    @kotlinx.serialization.SerialName("clearart") val clearart: List<String>? = null,
    @kotlinx.serialization.SerialName("banner") val banner: List<String>? = null,
    @kotlinx.serialization.SerialName("thumb") val thumb: List<String>? = null
)

@kotlinx.serialization.Serializable
data class TraktSeasonDto(
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<TraktEpisodeDto>? = null
)

@kotlinx.serialization.Serializable
data class TraktEpisodeDto(
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("season") val season: Int? = null,
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("ids") val ids: TraktIdsDto? = null,
    @kotlinx.serialization.SerialName("first_aired") val firstAired: String? = null
)
