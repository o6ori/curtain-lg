package lg

import android.content.Context
import com.nuvio.tv.core.tracking.PendingTrackerMark
import com.nuvio.tv.core.tracking.PendingTrackerMarkStore
import com.nuvio.tv.core.tracking.TrackerMarkRetryCore
import com.nuvio.tv.core.tracking.TrackingHistoryItem
import com.nuvio.tv.core.tracking.TrackingMediaReference
import com.nuvio.tv.core.tracking.TrackingProviderId
import com.nuvio.tv.core.tracking.TrackingScrobbleEvent
import com.nuvio.tv.core.tracking.TrackingScrobbleFailure
import com.nuvio.tv.core.tracking.buildTrackingMediaReference
import com.nuvio.tv.data.anilist.AniListAuth
import com.nuvio.tv.data.anilist.AniListHistoryWriter
import com.nuvio.tv.data.anilist.AniListList
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject

/** What the page asks of AniList: the end of an episode or a film, marks set by hand, and a score. */
class AniList(context: Context, val auth: AniListAuth, private val list: AniListList, private val activeProfile: () -> Int, private val scope: CoroutineScope) {
    private val history = AniListHistoryWriter(auth, list)
    private val retry = TrackerMarkRetryCore(
        Waiting(context), { id -> history.takeIf { id == TrackingProviderId.ANILIST } }, { auth.state.value.isSignedIn }, activeProfile, jvm.System::currentTimeMillis
    )
    private var trying: Job? = null

    /** Sends [media] as watched. What AniList did not take is kept and sent later. */
    suspend fun watched(media: List<TrackingMediaReference>) {
        val account = auth.state.value.takeIf { it.isSignedIn } ?: return
        val episodes = media.filterNot { TrackingHistoryItem(it).isWholeSeriesMark }
        if (episodes.isEmpty()) return
        val failure = runCatching { list.watched(account, episodes) }.exceptionOrNull() ?: return
        episodes.forEach { retry.noteFailedStops(account.profileId, TrackingScrobbleEvent(it, 100.0), listOf(TrackingScrobbleFailure(TrackingProviderId.ANILIST, failure))) }
        retrySoon()
    }

    suspend fun rate(media: TrackingMediaReference, rating: Int?): Boolean {
        val account = auth.state.value.takeIf { it.isSignedIn } ?: return false
        return runCatching { list.rate(account, media, rating) }.getOrDefault(false)
    }

    fun retrySoon() {
        if (trying?.isActive == true) return
        trying = scope.launch {
            for (waitMs in longArrayOf(60_000L, 5 * 60_000L, 30 * 60_000L)) {
                if (retry.waiting() == 0) break
                delay(waitMs)
                runCatching { retry.retry() }
            }
        }
    }
}

/** What crosses from the page: { id, type, videoId, title, year, season, episode }. */
fun mediaOf(one: dynamic): TrackingMediaReference = buildTrackingMediaReference(
    contentType = one.type as? String ?: "movie", parentMetaId = one.id as? String ?: "", videoId = one.videoId as? String, title = one.title as? String,
    releaseInfo = one.year?.toString() as? String, seasonNumber = one.season as? Int, episodeNumber = one.episode as? Int
)

private class Waiting(context: Context) : PendingTrackerMarkStore {
    private val file = context.getSharedPreferences("tracker_mark_retry", Context.MODE_PRIVATE)

    override fun read(): List<PendingTrackerMark> = runCatching {
        val all = JSONArray(file.getString("marks", null) ?: return emptyList())
        (0 until all.length()).map { at ->
            val one = all.getJSONObject(at)
            val season = one.optInt("season", -1).takeIf { it >= 0 }
            val episode = one.optInt("episode", -1).takeIf { it >= 0 }
            val media = buildTrackingMediaReference(one.optString("type"), one.optString("id"), one.optString("video").ifEmpty { null }, seasonNumber = season, episodeNumber = episode)
            PendingTrackerMark(one.optInt("profile"), one.optString("provider"), media, one.optString("at").toLong(), one.optInt("attempts"))
        }
    }.getOrDefault(emptyList())

    override fun write(marks: List<PendingTrackerMark>) {
        val all = JSONArray()
        marks.forEach { mark ->
            all.put(
                JSONObject().put("profile", mark.profileId).put("provider", mark.provider).put("at", mark.watchedAtEpochMs.toString()).put("attempts", mark.attempts)
                    .put("type", mark.media.catalog?.contentType.orEmpty()).put("id", mark.media.catalog?.contentId.orEmpty()).put("video", mark.media.catalog?.videoId.orEmpty())
                    .put("season", mark.media.episode?.season ?: -1).put("episode", mark.media.episode?.number ?: -1)
            )
        }
        file.edit().putString("marks", if (marks.isEmpty()) null else all.toString()).apply()
    }
}
