package com.nuvio.tv.data.remote.dto

import jvm.*


@kotlinx.serialization.Serializable
data class CatalogResponseDto(
    @kotlinx.serialization.SerialName("metas") val metas: List<MetaPreviewDto?> = emptyList(),
    /**
     * Stremio addons may declare a response TTL alongside the metas. It is
     * logged next to the in-memory catalogue cache TTL
     * (CatalogRepositoryImpl.CATALOG_CACHE_TTL_MS, 90 s) but not acted on yet.
     */
    @kotlinx.serialization.SerialName("cacheMaxAge") val cacheMaxAge: Long? = null
)

@kotlinx.serialization.Serializable
data class MetaPreviewDto(
    @kotlinx.serialization.SerialName("id") val id: String? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("poster") val poster: String? = null,
    @kotlinx.serialization.SerialName("posterShape") val posterShape: String? = null,
    @kotlinx.serialization.SerialName("background") val background: String? = null,
    @kotlinx.serialization.SerialName("logo") val logo: String? = null,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("releaseInfo") val releaseInfo: String? = null,
    @kotlinx.serialization.SerialName("imdbRating") val imdbRating: String? = null,
    @kotlinx.serialization.SerialName("genres") val genres: List<String>? = null,
    @kotlinx.serialization.SerialName("runtime") val runtime: String? = null,
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("released") val released: String? = null,
    @kotlinx.serialization.SerialName("country") val country: String? = null,
    @kotlinx.serialization.SerialName("imdb_id") val imdbId: String? = null,
    @kotlinx.serialization.SerialName("slug") val slug: String? = null,
    @kotlinx.serialization.SerialName("landscapePoster") val landscapePoster: String? = null,
    @kotlinx.serialization.SerialName("_rawPosterUrl") val rawPosterUrl: String? = null,
    @kotlinx.serialization.SerialName("director") val director: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("writer") val writer: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("writers") val writers: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("links") val links: List<MetaLinkDto>? = null,
    @kotlinx.serialization.SerialName("trailers") val trailers: List<MetaTrailerDto>? = null,
    @kotlinx.serialization.SerialName("behaviorHints") val behaviorHints: MetaBehaviorHintsDto? = null,
    @kotlinx.serialization.SerialName("trailerStreams") val trailerStreams: List<TrailerStreamDto>? = null
)
