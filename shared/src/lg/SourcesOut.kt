package lg

import com.nuvio.tv.core.player.AutoPlaySelection
import com.nuvio.tv.core.streamrules.*
import com.nuvio.tv.data.local.PlayerSettings
import com.nuvio.tv.data.local.StreamAutoPlayMode
import com.nuvio.tv.data.local.StreamAutoPlaySource
import com.nuvio.tv.data.local.StreamListSort
import com.nuvio.tv.domain.model.Stream
import java.util.IdentityHashMap
import kotlinx.serialization.Serializable

/** The player settings of the page that say which source plays. */
@Serializable
internal class PlayerIn(
    val mode: StreamAutoPlayMode = StreamAutoPlayMode.QUALITY_RANK, val source: StreamAutoPlaySource = StreamAutoPlaySource.ALL_SOURCES,
    val addons: Set<String> = emptySet(), val regex: String = "", val sort: StreamListSort = StreamListSort.BEST_QUALITY_FIRST, val seconds: Int = 3
) {
    fun settings() = PlayerSettings(mode, source, addons, emptySet(), regex, sort, seconds)
}

/** What webOS says about the TV. A codec that is left out counts as not checked. */
@Serializable
internal class TvIn(
    val dolbyVision: Boolean = false, val hdr10: Boolean = false, val hdr10Plus: Boolean = false, val hlg: Boolean = false,
    val codecs: Map<VideoCodec, CodecVerdict> = emptyMap(), val hi10p: CodecVerdict = CodecVerdict.NOT_CHECKED,
    val dd: Boolean? = null, val ddp: Boolean? = null, val trueHd: Boolean? = null, val dts: Boolean? = null, val dtsHd: Boolean? = null,
    val channels: Int? = null, val mbps: Double? = null, val steady: Boolean = true, val lowMemory: Boolean = false
)

/** The title the sources are for. */
@Serializable
internal class TitleIn(
    val type: String? = null, val contentId: String? = null, val videoId: String? = null, val season: Int? = null, val episode: Int? = null,
    val genres: List<String> = emptyList(), val language: String? = null, val minutes: Int? = null, val airing: Boolean = false
) {
    val ref get() = TitleRef.of(type, contentId, videoId, season, episode, genres, language)
    val lengthMs get() = TitleKind.lengthMs(minutes)
    val airingSeason get() = season.takeIf { airing }
}

/** [purpose] is one of [Purpose]; [tried] are the places in the list of sources that did not play. */
@Serializable
internal class AskIn(
    val purpose: Purpose = Purpose.LIST, val sort: ListSort? = null, val installed: Set<String> = emptySet(), val bingeGroup: String? = null,
    val bingeGroupOnly: Boolean = false, val tried: List<Int> = emptyList()
)

private fun reasons(list: List<Reason>): Array<dynamic> = list.map { reason ->
    val out = js("({})")
    out.kind = reason.kind.name
    out.arg = reason.arg
    out
}.toTypedArray()

/**
 * Orders [streams] and picks one, by place in the list: { style, shown: [{ at, tier, reasons, also }], hidden, nothingMatched, pick, great }.
 * On the Fire TV the source list and the player ask the same rules the same way.
 */
internal fun sourcesOut(streams: List<Stream>, title: TitleIn, ask: AskIn, player: PlayerSettings, base: StreamRules): dynamic {
    val rules = AutoPlaySelection.rulesFor(AutoPlayRules.from(player, ask.installed), null, base)
    val place = IdentityHashMap<Stream, Int>()
    streams.forEachIndexed { at, stream -> place[stream] = at }
    val list = StreamChoice.rank(
        streams, rules, sortOverride = ask.sort, runtimeMs = title.lengthMs, originalLanguage = title.language,
        anime = TitleKind.isAnime(title.type, title.genres, title.contentId ?: title.videoId), airingSeason = title.airingSeason
    )
    fun one(ranked: RankedStream): dynamic {
        val out = js("({})")
        out.at = place[ranked.stream]
        out.tier = ranked.tier.name
        out.reasons = reasons(ranked.reasons)
        out.also = ranked.alsoOn.mapNotNull { place[it] }.toTypedArray()
        out.resolution = ranked.traits.resolution
        out.group = ranked.traits.group
        out.ready = ranked.traits.readiness.name
        return out
    }
    val out = js("({})")
    out.style = rules.style.name
    out.shown = list.shown.map(::one).toTypedArray()
    out.hidden = list.hidden.map(::one).toTypedArray()
    out.nothingMatched = list.nothingMatched
    val pick = if (ask.purpose == Purpose.LIST) null else StreamChoice.pick(
        list, rules, ask.purpose, PickContext(ask.bingeGroup, ask.bingeGroupOnly, ask.tried.mapNotNull(streams::getOrNull).toSet())
    )
    out.pick = pick?.let { place[it.stream] }
    out.why = pick?.let { reasons(it.reasons) }
    // So good that Play need not wait for the add-ons still searching; for a list, about its first source.
    out.great = (pick?.stream ?: list.shown.firstOrNull()?.stream)?.let { StreamChoice.isGreat(list, it, rules, title.language) } ?: false
    return out
}
