package com.nuvio.tv.core.player

import com.nuvio.tv.domain.model.WatchProgress
import com.nuvio.tv.domain.repository.WatchProgressRepository
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine

class PlaybackShuffleState(val watched: Set<Pair<Int, Int>>, val progress: Map<Pair<Int, Int>, WatchProgress>)

/** What a mix has to know of a show: the episodes seen, and how far each one is. LG has no shuffled playing of one show. */
class EpisodeShufflePlayback(private val progress: WatchProgressRepository) {
    fun observe(profileId: Int, contentId: String, contentType: String): Flow<PlaybackShuffleState> =
        combine(progress.getAllEpisodeProgress(contentId), progress.watchedItems) { far, seen ->
            PlaybackShuffleState(
                seen.filter { it.contentId == contentId && it.season != null && it.episode != null }.map { it.season!! to it.episode!! }.toSet() +
                    far.filterValues { it.isCompleted() }.keys,
                far
            )
        }
}
