package com.nuvio.tv.data.remote.dto

import jvm.*


@kotlinx.serialization.Serializable
data class MetaResponseDto(
    @kotlinx.serialization.SerialName("meta") val meta: MetaDto? = null
)

@kotlinx.serialization.Serializable
data class MetaDto(
    @kotlinx.serialization.SerialName("id") val id: String,
    @kotlinx.serialization.SerialName("type") val type: String,
    @kotlinx.serialization.SerialName("name") val name: String,
    @kotlinx.serialization.SerialName("poster") val poster: String? = null,
    @kotlinx.serialization.SerialName("posterShape") val posterShape: String? = null,
    @kotlinx.serialization.SerialName("background") val background: String? = null,
    @kotlinx.serialization.SerialName("logo") val logo: String? = null,
    @kotlinx.serialization.SerialName("landscapePoster") val landscapePoster: String? = null,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("releaseInfo") val releaseInfo: String? = null,
    @kotlinx.serialization.SerialName("released") val released: String? = null,
    @kotlinx.serialization.SerialName("status") val status: String? = null,
    @kotlinx.serialization.SerialName("imdbRating") val imdbRating: String? = null,
    @kotlinx.serialization.SerialName("imdb_id") val imdbId: String? = null,
    @kotlinx.serialization.SerialName("slug") val slug: String? = null,
    @kotlinx.serialization.SerialName("genres") val genres: List<String>? = null,
    @kotlinx.serialization.SerialName("runtime") val runtime: String? = null,
    // Stremio addons are inconsistent here (string vs list). Keep it tolerant.
    @kotlinx.serialization.SerialName("director") val director: @kotlinx.serialization.Contextual Any? = null,
    // Addons are inconsistent: may be `writer` (string/list) or `writers`.
    @kotlinx.serialization.SerialName("writer") val writer: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("writers") val writers: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("cast") val cast: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("videos") val videos: List<VideoDto>? = null,
    @kotlinx.serialization.SerialName("country") val country: String? = null,
    @kotlinx.serialization.SerialName("awards") val awards: String? = null,
    @kotlinx.serialization.SerialName("language") val language: String? = null,
    @kotlinx.serialization.SerialName("links") val links: List<MetaLinkDto>? = null,
    @kotlinx.serialization.SerialName("trailers") val trailers: List<MetaTrailerDto>? = null,
    @kotlinx.serialization.SerialName("behaviorHints") val behaviorHints: MetaBehaviorHintsDto? = null,
    @kotlinx.serialization.SerialName("trailerStreams") val trailerStreams: List<TrailerStreamDto>? = null,
    @kotlinx.serialization.SerialName("app_extras") val appExtras: AppExtrasDto? = null,
    @kotlinx.serialization.SerialName("_rawPosterUrl") val rawPosterUrl: String? = null,
    @kotlinx.serialization.SerialName("_hasPoster") val hasPoster: Boolean? = null,
    @kotlinx.serialization.SerialName("_hasBackground") val hasBackground: Boolean? = null,
    @kotlinx.serialization.SerialName("_hasLandscapePoster") val hasLandscapePoster: Boolean? = null,
    @kotlinx.serialization.SerialName("_hasLogo") val hasLogo: Boolean? = null,
    @kotlinx.serialization.SerialName("_hasLinks") val hasLinks: Boolean? = null,
    @kotlinx.serialization.SerialName("_hasVideos") val hasVideos: Boolean? = null
)

@kotlinx.serialization.Serializable
data class TrailerStreamDto(
    @kotlinx.serialization.SerialName("ytId") val ytId: String? = null,
    @kotlinx.serialization.SerialName("url") val url: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("thumbnail") val thumbnail: String? = null
)

@kotlinx.serialization.Serializable
data class AppExtrasDto(
    @kotlinx.serialization.SerialName("cast") val cast: List<AppExtrasCastMemberDto>? = null,
    @kotlinx.serialization.SerialName("directors") val directors: List<AppExtrasCastMemberDto>? = null,
    @kotlinx.serialization.SerialName("writers") val writers: List<AppExtrasCastMemberDto>? = null,
    @kotlinx.serialization.SerialName("releaseDates") val releaseDates: MetaReleaseDatesEnvelopeDto? = null,
    @kotlinx.serialization.SerialName("certificationLocal") val certificationLocal: String? = null,
    @kotlinx.serialization.SerialName("certification") val certification: String? = null,
    @kotlinx.serialization.SerialName("seasonPosters") val seasonPosters: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("seasonPosterByNumber") val seasonPosterByNumber: @kotlinx.serialization.Contextual Any? = null
)

@kotlinx.serialization.Serializable
data class AppExtrasCastMemberDto(
    @kotlinx.serialization.SerialName("name") val name: String,
    @kotlinx.serialization.SerialName("character") val character: String? = null,
    @kotlinx.serialization.SerialName("photo") val photo: String? = null,
    @kotlinx.serialization.SerialName("tmdbId") val tmdbId: Int? = null
)

@kotlinx.serialization.Serializable
data class VideoDto(
    @kotlinx.serialization.SerialName("id") val id: String,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("released") val released: String? = null,
    @kotlinx.serialization.SerialName("thumbnail") val thumbnail: String? = null,
    @kotlinx.serialization.SerialName("streams") val streams: List<StreamDto>? = null,
    @kotlinx.serialization.SerialName("season") val season: Int? = null,
    @kotlinx.serialization.SerialName("episode") val episode: Int? = null,
    @kotlinx.serialization.SerialName("number") val number: Int? = null,
    @kotlinx.serialization.SerialName("overview") val overview: String? = null,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("runtime") val runtime: String? = null,
    @kotlinx.serialization.SerialName("rating") val rating: String? = null,
    @kotlinx.serialization.SerialName("available") val available: Boolean? = null,
    @kotlinx.serialization.SerialName("seasonPoster") val seasonPoster: String? = null,
    @kotlinx.serialization.SerialName("season_poster_path") val seasonPosterPath: String? = null,
    // Anime catalogs number episodes their own way and give the IMDb id and numbering beside them.
    // Read as any JSON value, so one addon's unusual form cannot fail the whole meta.
    @kotlinx.serialization.SerialName("imdb_id") val imdbId: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("imdbSeason") val imdbSeason: @kotlinx.serialization.Contextual Any? = null,
    @kotlinx.serialization.SerialName("imdbEpisode") val imdbEpisode: @kotlinx.serialization.Contextual Any? = null
)

@kotlinx.serialization.Serializable
data class MetaLinkDto(
    @kotlinx.serialization.SerialName("name") val name: String,
    @kotlinx.serialization.SerialName("category") val category: String,
    @kotlinx.serialization.SerialName("url") val url: String? = null
)

@kotlinx.serialization.Serializable
data class MetaTrailerDto(
    @kotlinx.serialization.SerialName("source") val source: String? = null,
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("ytId") val ytId: String? = null,
    @kotlinx.serialization.SerialName("lang") val lang: String? = null,
    @kotlinx.serialization.SerialName("url") val url: String? = null,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("thumbnail") val thumbnail: String? = null
)

@kotlinx.serialization.Serializable
data class MetaBehaviorHintsDto(
    @kotlinx.serialization.SerialName("defaultVideoId") val defaultVideoId: String? = null,
    @kotlinx.serialization.SerialName("hasScheduledVideos") val hasScheduledVideos: Boolean? = null
)

@kotlinx.serialization.Serializable
data class MetaReleaseDatesEnvelopeDto(
    @kotlinx.serialization.SerialName("results") val results: List<MetaReleaseDateCountryDto>? = null
)

@kotlinx.serialization.Serializable
data class MetaReleaseDateCountryDto(
    @kotlinx.serialization.SerialName("iso_3166_1") val iso31661: String,
    @kotlinx.serialization.SerialName("release_dates") val releaseDates: List<MetaReleaseDateDto>? = null
)

@kotlinx.serialization.Serializable
data class MetaReleaseDateDto(
    @kotlinx.serialization.SerialName("certification") val certification: String? = null,
    @kotlinx.serialization.SerialName("descriptors") val descriptors: List<String>? = null,
    @kotlinx.serialization.SerialName("iso_639_1") val iso6391: String? = null,
    @kotlinx.serialization.SerialName("note") val note: String? = null,
    @kotlinx.serialization.SerialName("release_date") val releaseDate: String? = null,
    @kotlinx.serialization.SerialName("type") val type: Int? = null
)
