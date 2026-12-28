/** The two pieces of the For you screen its other pages lean on. */
package com.nuvio.tv.ui.screens.scout

import com.nuvio.tv.core.scout.ScoutPickDetail
import com.nuvio.tv.domain.model.ContentType
import com.nuvio.tv.domain.model.MetaPreview
import com.nuvio.tv.domain.model.PosterShape
import com.nuvio.tv.domain.model.ScoutPick

data class ScoutShownPick(val pick: ScoutPick, val detail: ScoutPickDetail? = null, val suitsEveryone: Boolean = false, val reason: String? = null, val people: Int = 1)

internal fun ScoutPick.toPreview() = MetaPreview(
    id = "tmdb:$tmdbId", type = if (tv) ContentType.SERIES else ContentType.MOVIE, rawType = if (tv) "series" else "movie", name = name,
    poster = poster, posterShape = PosterShape.POSTER, background = backdrop, logo = null, description = overview,
    releaseInfo = released?.take(4), released = released, imdbRating = rating, voteCount = votes, genres = emptyList()
)
