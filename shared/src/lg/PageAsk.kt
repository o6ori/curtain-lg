package lg

import com.nuvio.tv.core.network.NetworkResult
import com.nuvio.tv.domain.model.*
import com.nuvio.tv.domain.repository.MetaRepository
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.serialization.Serializable

/** What only the page can answer, asked the same way as the network (js/core/shared/sharedAsk.js), under "curtain:". */
object PageAsk {
    @Serializable private data class Mark(val id: String, val type: String, val name: String, val poster: String?, val background: String?, val description: String?, val released: String?, val on: Boolean)

    suspend fun mark(what: String, title: MetaPreview, on: Boolean): Boolean {
        val said = Mark(title.id, title.apiType, title.name, title.poster, title.background, title.description, title.released, on)
        return Wire.ask("POST", "curtain:$what", emptyMap(), "application/json" to Texts.json.encodeToString(Mark.serializer(), said), LIMIT_MS).status == 200
    }

    suspend fun meta(type: String, id: String): String? =
        Wire.ask("GET", "curtain:meta/" + part(type) + "/" + part(id), emptyMap(), null, LIMIT_MS).takeIf { it.status == 200 }?.text

    private fun part(text: String): String = js("encodeURIComponent(text)") as String
    private const val LIMIT_MS = 20_000
}

/** A show's page as the page reads it, with its episodes: for mixes. */
class AskedMeta : MetaRepository {
    @Serializable private data class Episode(
        val id: String, val title: String = "", val released: String? = null, val thumbnail: String? = null, val season: Int? = null,
        val episode: Int? = null, val overview: String? = null, val runtime: Int? = null, val available: Boolean? = null
    )
    @Serializable private data class Show(
        val id: String, val type: String, val name: String = "", val poster: String? = null, val background: String? = null, val logo: String? = null,
        val description: String? = null, val releaseInfo: String? = null, val genres: List<String> = emptyList(), val videos: List<Episode> = emptyList()
    )
    private val kept = LinkedHashMap<String, Meta>()

    override fun getMetaFromAllAddons(type: String, id: String, sourceAddonBaseUrl: String?): Flow<NetworkResult<Meta>> = flow {
        emit(NetworkResult.Loading)
        val known = kept["$type/$id"] ?: try {
            PageAsk.meta(type, id)?.let { read(it) }?.also { kept["$type/$id"] = it }
        } catch (stopped: CancellationException) {
            throw stopped
        } catch (_: Throwable) {
            null
        }
        while (kept.size > MOST_KEPT) kept.remove(kept.keys.first())
        emit(if (known == null) NetworkResult.Error("No answer") else NetworkResult.Success(known))
    }

    private fun read(text: String): Meta {
        val show = Texts.json.decodeFromString(Show.serializer(), text)
        return Meta(
            id = show.id, type = ContentType.fromString(show.type), rawType = show.type, name = show.name, poster = show.poster,
            posterShape = PosterShape.POSTER, background = show.background, logo = show.logo, description = show.description,
            releaseInfo = show.releaseInfo, imdbRating = null, genres = show.genres, runtime = null, director = emptyList(), cast = emptyList(),
            videos = show.videos.map {
                Video(
                    id = it.id, title = it.title, released = it.released, thumbnail = it.thumbnail, season = it.season, episode = it.episode,
                    overview = it.overview, runtime = it.runtime, available = it.available
                )
            },
            country = null, awards = null, language = null, links = emptyList()
        )
    }

    override fun getMeta(addonBaseUrl: String, type: String, id: String) = getMetaFromAllAddons(type, id, null)
    override fun getMetaFromPrimaryAddon(type: String, id: String) = getMetaFromAllAddons(type, id, null)
    override suspend fun addonClaimsMeta(id: String) = false
    override suspend fun getEpisodeSchedule(type: String, id: String): EpisodeScheduleResult = throw UnsupportedOperationException("The page does this")
    override fun getCachedMeta(type: String, id: String): Meta? = kept["$type/$id"]
    override fun clearCache() = kept.clear()

    private companion object { const val MOST_KEPT = 60 }
}
