package com.nuvio.tv.core.poster

import com.nuvio.tv.domain.model.MetaPreview

/** No custom poster addresses on LG, so a title keeps its poster. */
fun MetaPreview.withCustomPosterUrl(pattern: String): MetaPreview = this
fun List<MetaPreview>.withCustomPosterUrls(pattern: String): List<MetaPreview> = this
