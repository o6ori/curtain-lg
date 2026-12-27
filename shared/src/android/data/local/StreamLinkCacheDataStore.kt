package com.nuvio.tv.data.local

import jvm.*


data class CachedStreamLink(
    val url: String,
    val streamName: String,
    val headers: Map<String, String>,
    val cachedAtMs: Long,
    val filename: String? = null,
    val videoHash: String? = null,
    val videoSize: Long? = null,
    val infoHash: String? = null,
    val fileIdx: Int? = null,
    val sources: List<String>? = null,
    val bingeGroup: String? = null,
    val contentLanguage: String? = null,
    val year: String? = null,
    /** A built-in Usenet release: opened again from its NZB, with its title and post time. */
    val nzbUrl: String? = null,
    val releaseTitle: String? = null,
    val publishedAt: Long? = null,
    val audioDelayMs: Int? = null,
    val audioDelayLanguage: String? = null,
    val clearKeys: String? = null,
    val addonName: String? = null,
    val addonLogo: String? = null,
    val streamDescription: String? = null,
    /** The season and episode the Usenet release was searched by, when the episode's own numbering differs. */
    val usenetSeason: Int? = null,
    val usenetEpisode: Int? = null
)

