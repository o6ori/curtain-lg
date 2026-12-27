package lg

import com.nuvio.tv.core.network.NetworkResult
import com.nuvio.tv.core.poster.CustomPosterScreen
import com.nuvio.tv.core.ratinglimit.RatingLimits
import com.nuvio.tv.core.ratinglimit.rowForKids
import com.nuvio.tv.data.mapper.toDomain
import com.nuvio.tv.data.mapper.toDomainOrNull
import com.nuvio.tv.data.remote.dto.AddonManifestDto
import com.nuvio.tv.data.remote.dto.CatalogResponseDto
import com.nuvio.tv.domain.model.*
import com.nuvio.tv.domain.repository.*
import java.net.URLEncoder
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map

/** The add-ons, as the page has them installed. The page installs and removes; the shared code only reads. */
class PageAddons : AddonRepository {
    private val installed = MutableStateFlow<List<Addon>?>(null)
    private val loaded = MutableStateFlow(false)
    override val installedAddonsLoaded: StateFlow<Boolean> get() = loaded
    override fun getInstalledAddons(): Flow<List<Addon>> = installed.filterNotNull()
    fun now(): List<Addon> = installed.value.orEmpty()

    fun set(addons: List<Pair<String, AddonManifestDto>>, off: Set<String>) {
        installed.value = addons.map { (url, manifest) -> manifest.toDomain(url).copy(enabled = url !in off) }
        loaded.value = true
    }

    override suspend fun fetchAddon(baseUrl: String): NetworkResult<Addon> = NetworkResult.Error("The page fetches add-ons")
    override suspend fun addAddon(url: String) = notHere()
    override suspend fun removeAddon(url: String) = notHere()
    override suspend fun setAddonOrder(urls: List<String>) = notHere()
    override suspend fun setAddonEnabled(url: String, enabled: Boolean) = notHere()
}

private fun notHere(): Nothing = throw UnsupportedOperationException("The page does this")

/** An add-on's rows, for the rows Curtain makes out of them. What was read a short while ago is not asked for again. */
class PageCatalogs : CatalogRepository {
    private class Kept(val at: Double, val answer: CatalogResponseDto)
    private val kept = LinkedHashMap<String, Kept>()

    override suspend fun clearCaches() = kept.clear()

    override fun getCatalog(
        addonBaseUrl: String, addonId: String, addonName: String, catalogId: String, catalogName: String, type: String, skip: Int,
        skipStep: Int, extraArgs: Map<String, String>, supportsSkip: Boolean, posterScreen: CustomPosterScreen
    ): Flow<NetworkResult<CatalogRow>> = flow {
        emit(NetworkResult.Loading)
        val answer = try {
            read(address(addonBaseUrl, type, catalogId, skip, extraArgs))
        } catch (stopped: CancellationException) {
            throw stopped
        } catch (problem: Throwable) {
            emit(NetworkResult.Error(problem.message ?: "No answer"))
            return@flow
        }
        val items = answer.metas.mapNotNull { it?.toDomainOrNull(type, addonBaseUrl) }
        val row = CatalogRow(
            addonId = addonId, addonName = addonName, addonBaseUrl = addonBaseUrl, catalogId = catalogId, catalogName = catalogName,
            type = ContentType.fromString(type), rawType = type, items = items, hasMore = supportsSkip && items.isNotEmpty(),
            currentPage = if (skipStep > 0) skip / skipStep else 0, supportsSkip = supportsSkip, skipStep = skipStep,
            nextSkip = skip + answer.metas.size, extraArgs = extraArgs
        )
        emit(NetworkResult.Success(rowForKids(RatingLimits.gate, row)))
    }

    private suspend fun read(url: String): CatalogResponseDto {
        val now = kotlin.js.Date.now()
        kept[url]?.takeIf { now - it.at < KEEP_MS }?.let { return it.answer }
        val answer = Wire.ask("GET", url, emptyMap(), null, LIMIT_MS)
        if (answer.status !in 200..299) throw java.io.IOException("HTTP ${answer.status}")
        val read = Texts.json.decodeFromString(CatalogResponseDto.serializer(), answer.text)
        kept[url] = Kept(now, read)
        while (kept.size > MOST_KEPT) kept.remove(kept.keys.first())
        return read
    }

    internal fun address(base: String, type: String, id: String, skip: Int, extra: Map<String, String>): String {
        val whole = base.trimEnd('/')
        val path = whole.substringBefore('?').trimEnd('/')
        val query = whole.removePrefix(whole.substringBefore('?'))
        val more = LinkedHashMap(extra).also { if (skip > 0 && "skip" !in it) it["skip"] = skip.toString() }
        val end = if (more.isEmpty()) "" else "/" + more.entries.joinToString("&") { "${part(it.key)}=${part(it.value)}" }
        return "$path/catalog/$type/$id$end.json$query"
    }

    private fun part(text: String) = URLEncoder.encode(text, "UTF-8").replace("+", "%20")

    private companion object {
        const val KEEP_MS = 90_000
        const val MOST_KEPT = 40
        const val LIMIT_MS = 30_000
    }
}

/** What was watched and how far, as the page keeps it. */
class PageProgress : WatchProgressRepository {
    val progress = MutableStateFlow<List<WatchProgress>>(emptyList())
    val watched = MutableStateFlow<List<WatchedItem>>(emptyList())

    override val allProgress: Flow<List<WatchProgress>> get() = progress
    override val continueWatching: Flow<List<WatchProgress>> = progress.map { all -> all.filter { it.isInProgress() } }
    override val watchedItems: Flow<List<WatchedItem>> get() = watched
    override fun getProgress(contentId: String) = progress.map { all -> all.firstOrNull { it.contentId == contentId } }
    override fun getEpisodeProgress(contentId: String, season: Int, episode: Int) =
        progress.map { all -> all.firstOrNull { it.contentId == contentId && it.season == season && it.episode == episode } }
    override fun getAllEpisodeProgress(contentId: String) = progress.map { all ->
        all.filter { it.contentId == contentId && it.season != null && it.episode != null }.associateBy { it.season!! to it.episode!! }
    }
    override fun getAiredEpisodeOrder(contentId: String): Flow<List<Pair<Int, Int>>> = flowOf(emptyList())
    override fun observeNextUpSeeds(): Flow<List<WatchProgress>> = flowOf(emptyList())
    override fun observeRemoteProgressLoaded(): Flow<Boolean> = flowOf(true)
    override fun observeRemoteProgressLoaded(profileId: Int): Flow<Boolean> = flowOf(true)
    override fun observeOptimisticContinueWatchingUpdates(): Flow<WatchProgress> = kotlinx.coroutines.flow.emptyFlow()
    override suspend fun prepareNextUpSeed(progress: WatchProgress) = progress
    override fun isWatched(contentId: String, videoId: String?, season: Int?, episode: Int?): Flow<Boolean> =
        watched.map { all -> all.any { it.contentId == contentId && it.season == season && it.episode == episode } }
    override fun observeWatchedMovieIds(): Flow<Set<String>> =
        watched.map { all -> all.filter { it.contentType == "movie" }.map { it.contentId }.toSet() }
    override suspend fun getWatchedShowEpisodes(): Map<String, Set<Pair<Int, Int>>> =
        watched.value.filter { it.season != null && it.episode != null }.groupBy { it.contentId }
            .mapValues { (_, items) -> items.map { it.season!! to it.episode!! }.toSet() }
    override suspend fun getShowIdSiblings(): Map<String, Set<String>> = emptyMap()
    override suspend fun saveProgress(progress: WatchProgress, syncRemote: Boolean) = notHere()
    override suspend fun saveProgressBatch(progressList: List<WatchProgress>, syncRemote: Boolean) = notHere()
    override suspend fun removeProgress(contentId: String, season: Int?, episode: Int?) = notHere()
    override suspend fun removeFromHistory(contentId: String, videoId: String?, season: Int?, episode: Int?, wholeSeries: Boolean) = notHere()
    override suspend fun markAsCompleted(progress: WatchProgress, broadcastTrackingHistory: Boolean) = notHere()
    override suspend fun markAsCompletedBatch(progressList: List<WatchProgress>) = notHere()
    override suspend fun removeFromHistoryBatch(contentId: String, videoId: String?, episodes: List<Triple<Int, Int, String?>>) = notHere()
    override suspend fun clearAll() = notHere()
    override fun isDroppedShow(contentId: String) = false
    override fun hasActiveTrackingProgressProvider() = false
    override fun activeProviderOwnsCompletedHistoryProjection() = false
    override fun activeProviderContinueWatchingCutoffEpochMs(daysCap: Int, nowEpochMs: Long): Long? = null
    override fun shouldUseAsNextUpSeed(progress: WatchProgress, nowEpochMs: Long) = false
    override suspend fun normalizeParentContentId(parentContentId: String, videoId: String?) = parentContentId
}

/** My List, as the page keeps it. */
class PageLibrary : LibraryRepository {
    val items = MutableStateFlow<List<LibraryEntry>>(emptyList())
    override val libraryItems: Flow<List<LibraryEntry>> get() = items
    override val listTabs: Flow<List<LibraryListTab>> = flowOf(emptyList())
}

/** Title pages are read by the page itself. The shared code goes on with what TMDB says. */
class PageMeta : MetaRepository {
    private val none: Flow<NetworkResult<Meta>> = flowOf(NetworkResult.Error("Not asked", NetworkResult.META_NOT_FOUND_CODE))
    override fun getMeta(addonBaseUrl: String, type: String, id: String) = none
    override fun getMetaFromAllAddons(type: String, id: String, sourceAddonBaseUrl: String?) = none
    override fun getMetaFromPrimaryAddon(type: String, id: String) = none
    override suspend fun addonClaimsMeta(id: String) = false
    override suspend fun getEpisodeSchedule(type: String, id: String): EpisodeScheduleResult = notHere()
    override fun getCachedMeta(type: String, id: String): Meta? = null
    override fun clearCache() {}
}
