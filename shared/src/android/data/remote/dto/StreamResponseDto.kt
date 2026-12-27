package com.nuvio.tv.data.remote.dto

import jvm.*


@kotlinx.serialization.Serializable
data class StreamResponseDto(
    @kotlinx.serialization.SerialName("streams") val streams: List<StreamDto>? = null
)

@kotlinx.serialization.Serializable
data class StreamDto(
    @kotlinx.serialization.SerialName("name") val name: String? = null,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("url") val url: String? = null,
    @kotlinx.serialization.SerialName("nzbUrl") val nzbUrl: String? = null,
    @kotlinx.serialization.SerialName("servers") val servers: List<String>? = null,
    @kotlinx.serialization.SerialName("fileMustInclude") val fileMustInclude: String? = null,
    @kotlinx.serialization.SerialName("ytId") val ytId: String? = null,
    @kotlinx.serialization.SerialName("infoHash") val infoHash: String? = null,
    @kotlinx.serialization.SerialName("fileIdx") val fileIdx: Int? = null,
    @kotlinx.serialization.SerialName("externalUrl") val externalUrl: String? = null,
    @kotlinx.serialization.SerialName("behaviorHints") val behaviorHints: BehaviorHintsDto? = null,
    @kotlinx.serialization.SerialName("sources") val sources: List<String>? = null,
    @kotlinx.serialization.SerialName("subtitles") val subtitles: List<SubtitleDto>? = null,
    @kotlinx.serialization.SerialName("clientResolve") val clientResolve: StreamClientResolveDto? = null
)

@kotlinx.serialization.Serializable
data class StreamClientResolveDto(
    @kotlinx.serialization.SerialName("type") val type: String? = null,
    @kotlinx.serialization.SerialName("infoHash") val infoHash: String? = null,
    @kotlinx.serialization.SerialName("fileIdx") val fileIdx: Int? = null,
    @kotlinx.serialization.SerialName("magnetUri") val magnetUri: String? = null,
    @kotlinx.serialization.SerialName("sources") val sources: List<String>? = null,
    @kotlinx.serialization.SerialName("torrentName") val torrentName: String? = null,
    @kotlinx.serialization.SerialName("filename") val filename: String? = null,
    @kotlinx.serialization.SerialName("mediaType") val mediaType: String? = null,
    @kotlinx.serialization.SerialName("mediaId") val mediaId: String? = null,
    @kotlinx.serialization.SerialName("mediaOnlyId") val mediaOnlyId: String? = null,
    @kotlinx.serialization.SerialName("title") val title: String? = null,
    @kotlinx.serialization.SerialName("season") val season: Int? = null,
    @kotlinx.serialization.SerialName("episode") val episode: Int? = null,
    @kotlinx.serialization.SerialName("service") val service: String? = null,
    @kotlinx.serialization.SerialName("serviceIndex") val serviceIndex: Int? = null,
    @kotlinx.serialization.SerialName("serviceExtension") val serviceExtension: String? = null,
    @kotlinx.serialization.SerialName("isCached") val isCached: Boolean? = null,
    @kotlinx.serialization.SerialName("stream") val stream: StreamClientResolveStreamDto? = null
)

@kotlinx.serialization.Serializable
data class StreamClientResolveStreamDto(
    @kotlinx.serialization.SerialName("raw") val raw: StreamClientResolveRawDto? = null
)

@kotlinx.serialization.Serializable
data class StreamClientResolveRawDto(
    @kotlinx.serialization.SerialName("torrentName") val torrentName: String? = null,
    @kotlinx.serialization.SerialName("filename") val filename: String? = null,
    @kotlinx.serialization.SerialName("size") val size: Long? = null,
    @kotlinx.serialization.SerialName("folderSize") val folderSize: Long? = null,
    @kotlinx.serialization.SerialName("tracker") val tracker: String? = null,
    @kotlinx.serialization.SerialName("indexer") val indexer: String? = null,
    @kotlinx.serialization.SerialName("network") val network: String? = null,
    @kotlinx.serialization.SerialName("parsed") val parsed: StreamClientResolveParsedDto? = null
)

@kotlinx.serialization.Serializable
data class StreamClientResolveParsedDto(
    @kotlinx.serialization.SerialName("raw_title") val rawTitle: String? = null,
    @kotlinx.serialization.SerialName("parsed_title") val parsedTitle: String? = null,
    @kotlinx.serialization.SerialName("year") val year: Int? = null,
    @kotlinx.serialization.SerialName("resolution") val resolution: String? = null,
    @kotlinx.serialization.SerialName("seasons") val seasons: List<Int>? = null,
    @kotlinx.serialization.SerialName("episodes") val episodes: List<Int>? = null,
    @kotlinx.serialization.SerialName("quality") val quality: String? = null,
    @kotlinx.serialization.SerialName("hdr") val hdr: List<String>? = null,
    @kotlinx.serialization.SerialName("codec") val codec: String? = null,
    @kotlinx.serialization.SerialName("audio") val audio: List<String>? = null,
    @kotlinx.serialization.SerialName("channels") val channels: List<String>? = null,
    @kotlinx.serialization.SerialName("languages") val languages: List<String>? = null,
    @kotlinx.serialization.SerialName("group") val group: String? = null,
    @kotlinx.serialization.SerialName("network") val network: String? = null,
    @kotlinx.serialization.SerialName("edition") val edition: String? = null,
    @kotlinx.serialization.SerialName("duration") val duration: Long? = null,
    @kotlinx.serialization.SerialName("bit_depth") val bitDepth: String? = null,
    @kotlinx.serialization.SerialName("extended") val extended: Boolean? = null,
    @kotlinx.serialization.SerialName("theatrical") val theatrical: Boolean? = null,
    @kotlinx.serialization.SerialName("remastered") val remastered: Boolean? = null,
    @kotlinx.serialization.SerialName("unrated") val unrated: Boolean? = null
)

@kotlinx.serialization.Serializable
data class BehaviorHintsDto(
    @kotlinx.serialization.SerialName("notWebReady") val notWebReady: Boolean? = null,
    @kotlinx.serialization.SerialName("bingeGroup") val bingeGroup: String? = null,
    @kotlinx.serialization.SerialName("countryWhitelist") val countryWhitelist: List<String>? = null,
    @kotlinx.serialization.SerialName("proxyHeaders") val proxyHeaders: ProxyHeadersDto? = null,
    @kotlinx.serialization.SerialName("videoHash") val videoHash: String? = null,
    @kotlinx.serialization.SerialName("videoSize") val videoSize: Long? = null,
    @kotlinx.serialization.SerialName("filename") val filename: String? = null,
    @kotlinx.serialization.SerialName("audioDelayMs") val audioDelayMs: Double? = null,
    @kotlinx.serialization.SerialName("audioDelayLanguage") val audioDelayLanguage: String? = null,
    // Object, array or string: normalized by toStreamClearKeys.
    @kotlinx.serialization.SerialName("clearKeys") val clearKeys: @kotlinx.serialization.Contextual Any? = null
)

@kotlinx.serialization.Serializable
data class ProxyHeadersDto(
    @kotlinx.serialization.SerialName("request") val request: Map<String, String>? = null,
    @kotlinx.serialization.SerialName("response") val response: Map<String, String>? = null
)

@kotlinx.serialization.Serializable
data class SubtitleDto(
    @kotlinx.serialization.SerialName("id") val id: String? = null,
    @kotlinx.serialization.SerialName("url") val url: String,
    @kotlinx.serialization.SerialName("lang") val lang: String,
    @kotlinx.serialization.SerialName("label") val label: String? = null,
    @kotlinx.serialization.SerialName("headers") val headers: Map<String, String>? = null
)

