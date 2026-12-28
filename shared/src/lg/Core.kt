@file:Suppress("NON_EXPORTABLE_TYPE")

package lg

import android.content.Context
import com.nuvio.tv.LocaleCache
import com.nuvio.tv.R
import com.nuvio.tv.core.link.SourceLink
import com.nuvio.tv.core.link.addonBaseUrl
import com.nuvio.tv.core.link.linkTitle
import com.nuvio.tv.core.link.normalizeSourceLink
import com.nuvio.tv.core.link.videoLink
import com.nuvio.tv.core.catalog.*
import com.nuvio.tv.core.debrid.*
import com.nuvio.tv.core.network.NetworkResult
import com.nuvio.tv.core.player.EpisodeShufflePlayback
import com.nuvio.tv.core.player.PlayerSessionTracker
import com.nuvio.tv.core.player.ScreensaverController
import com.nuvio.tv.core.profile.LocalProfilePins
import com.nuvio.tv.core.profile.OfflinePinStore
import com.nuvio.tv.core.profile.PinAsk
import com.nuvio.tv.core.profile.PinAskStore
import com.nuvio.tv.core.profile.ProfileManager
import com.nuvio.tv.core.ratinglimit.KidsLock
import com.nuvio.tv.core.ratinglimit.LimitGuard
import com.nuvio.tv.core.ratinglimit.RatingCheck
import com.nuvio.tv.core.ratinglimit.RatingLimit
import com.nuvio.tv.core.sports.SportsMenu
import com.nuvio.tv.core.sync.SetProfilePinResult
import com.nuvio.tv.data.local.ProfileLockStateDataStore
import com.nuvio.tv.domain.model.UserProfile
import com.nuvio.tv.core.ratinglimit.RatingLimitGate
import com.nuvio.tv.core.ratinglimit.RatingLimits
import com.nuvio.tv.core.scout.*
import com.nuvio.tv.core.scout.sync.ScoutRatingSync
import com.nuvio.tv.core.scout.ask.*
import com.nuvio.tv.core.aitranslate.AiSubtitleService
import com.nuvio.tv.core.privacy.PrivateViewing
import com.nuvio.tv.core.secret.SecretBox
import com.nuvio.tv.core.sports.*
import com.nuvio.tv.core.streamrules.*
import com.nuvio.tv.data.local.PinnedSourceStore
import com.nuvio.tv.data.local.PlayerSettingsDataStore
import com.nuvio.tv.data.local.StreamChoiceSettingsDataStore
import com.nuvio.tv.core.tracking.TrackerApps
import com.nuvio.tv.data.anilist.AniListApi
import com.nuvio.tv.data.anilist.AniListAuth
import com.nuvio.tv.data.anilist.AniListIds
import com.nuvio.tv.data.anilist.AniListList
import com.nuvio.tv.data.anilist.AniListTokenFile
import com.nuvio.tv.data.local.AuthSessionNoticeDataStore
import com.nuvio.tv.data.repository.SimklIdResolver
import com.nuvio.tv.data.simkl.SimklApiConfiguration
import com.nuvio.tv.core.tmdb.*
import com.nuvio.tv.data.local.*
import com.nuvio.tv.data.remote.api.*
import com.nuvio.tv.data.remote.dto.AddonManifestDto
import com.nuvio.tv.data.repository.TraktAuthService
import com.nuvio.tv.domain.model.*
import com.nuvio.tv.ui.navigation.RemoteIdle
import com.nuvio.tv.ui.screens.home.*
import com.nuvio.tv.ui.screens.scout.ScoutCountryViewModel
import com.nuvio.tv.ui.screens.sports.SportsViewModel
import com.nuvio.tv.ui.util.asStable
import com.squareup.moshi.Moshi
import com.nuvio.tv.core.warnings.ContentWarnings
import com.nuvio.tv.core.warnings.ContentWarningsAnswer
import dagger.Lazy
import java.time.ZoneId
import java.util.Locale
import kotlin.js.Promise
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.promise
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.decodeFromDynamic
import kotlinx.serialization.json.encodeToDynamic
import kotlinx.serialization.serializer
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.OkHttpClient
import retrofit2.WebHttp

/** To and from JavaScript. `type` is a name add-ons use themselves, so the kind of a value goes by another. */
@PublishedApi
internal val crossing = Json(Texts.json) { classDiscriminator = "kind"; explicitNulls = true }
@PublishedApi internal val crossingIn = Json(Texts.json) { classDiscriminator = "kind" }


internal inline fun <reified T> T.out(): dynamic = crossing.encodeToDynamic(crossing.serializersModule.serializer<T>(), this)

/** Through text, because only that way a value that is left out counts as null. */
internal inline fun <reified T> into(value: dynamic): T =
    crossingIn.decodeFromString(crossingIn.serializersModule.serializer<T>(), js("JSON").stringify(value) as String)

private fun <T : Any> lazily(make: () -> T): Lazy<T> {
    val made = lazy(make)
    return Lazy { made.value }
}

/** Everything the two apps share, put together by hand; on the Fire TV, Hilt does this. */
class Parts(context: Context, traktPass: () -> String?, signedInToTrakt: Boolean) {
    private val web = WebHttp()
    private val client = OkHttpClient.Builder().build()
    val profiles = ProfileManager()
    val factory = ProfileDataStoreFactory()
    val addons = PageAddons()
    val catalogs = PageCatalogs()
    val progress = PageProgress()
    val library = PageLibrary()
    private val meta = PageMeta()
    val layout = LayoutPreferenceDataStore()
    val watchedItems = WatchedItemsPreferences()
    val startedItems = WatchProgressPreferences(progress.allProgress)
    val tmdb = TmdbApiWeb(web, "https://api.themoviedb.org/3/")
    val tmdbService = TmdbService(tmdb, TmdbIdStore(context))
    val tmdbSettings = TmdbSettingsDataStore(factory, profiles)
    private val metadata = TmdbMetadataService(tmdb, Dispatchers.Default)
    val scoutStore = ScoutStore(factory, profiles)
    val gate = RatingLimitGate(context, tmdb, tmdbService, profiles).also { RatingLimits.gate = it }
    val pinStore = OfflinePinStore(context)
    val pins = LocalProfilePins(pinStore)
    val pinAsks = PinAskStore(context)
    val locks = ProfileLockStateDataStore(pins)
    val kidsLock = KidsLock(gate, profiles, locks, KidsLock.Clock())
    val folders = ScoutFolderSupport(scoutStore, profiles, lazily { progress }, lazily { library }, lazily { tmdbService })
    val taste = ScoutTasteRepository(context, tmdb, tmdbService, progress, scoutStore, profiles)
    // Asking in words, with the viewer's own key.
    val privacy = PrivateViewing()
    val vault = AskKeyVault(context, lazily { profiles })
    val aiCost = AiSubtitleService(context, profiles)
    val aiStore = ScoutAiStore(context, profiles)
    val door by lazy { AskDoor(context, vault, lazily { gate }, profiles) }
    val resolver = TmdbCollectionSourceResolver(context, tmdb, tmdbSettings)
    val askRows = AskRowsStore(factory, profiles)
    val asking: AskService by lazy {
        AskService(
            context, OkHttpAskTransport(), TmdbAskTitleLookup(tmdb, tmdbSettings), art, door, lazily { progress }, resolver,
            setOf(ScoutAskTasteSource(context, scoutStore, aiStore)), lazily { aiCost }
        )
    }
    val askRunner by lazy { AskRunner(askRows, asking, gate, privacy) }
    private val moodAi = ScoutMoodAiStore(context, profiles, aiStore, vault)
    private val aiTags = ScoutAiTags(context, moodAi, lazily { asking })
    private val picks = ScoutPicksBuilder(
        context, tmdb, lazily { taste }, lazily { ScoutPicksAi(aiStore, vault, lazily { asking }) }, profiles, tmdbService,
        lazily { TraktApiWeb(web, "https://api.trakt.tv/") }, lazily { TraktAuthService(traktPass) },
        lazily { TraktAuthDataStore(flowOf(signedInToTrakt)) }, lazily { aiTags }
    )
    val hidden = HiddenTitlesStore(factory, profiles, lazily { tmdbService })
    val engine = ScoutEngine(
        context, tmdb, tmdbService, tmdbSettings, lazily { progress }, watchedItems, lazily { startedItems },
        scoutStore, profiles, folders, picks, lazily { ScoutMoodCheck(moodAi, lazily { finder }, lazily { asking }, profiles, lazily { readyMixes }) }, lazily { gate }, lazily { aiTags }, lazily { ScreensaverController() },
        lazily { hidden }
    )
    val finder: ScoutPicksFinder = ScoutPicksFinder(context, tmdb, tmdbSettings, engine, scoutStore, moodAi)
    val art = ScoutArtwork(
        tmdbService, metadata, tmdbSettings, layout, lazily { meta }, ScoutAddonArt(context, scoutStore, tmdbService, lazily { meta })
    )
    val mixStore = ScoutMixStore(factory, profiles)
    val readyMixes: ScoutReadyMixBuilder by lazy { ScoutReadyMixBuilder(context, finder, tmdbService, mixStore, moodAi) }
    val scout = ScoutCatalogProvider(art, context, engine, scoutStore, resolver, folders, picks, lazily { ScoutRatingSync() })
    private val moods = MoodRows(scout, lazily { finder }, context)
    val builtIn = BuiltInCatalogs(setOf(
        TopTenRows(lazily { addons }, lazily { catalogs }, context), scout, ServiceCards(context, tmdb), moods,
        PageRows(lazily { addons }, lazily { catalogs }, lazily { moods }, context),
        AskCatalogProvider(askRows, lazily { asking }, lazily { gate }), ScoutMixCatalogProvider(context, mixStore, scoutStore, gate)
    ))
    val debridSettings = DebridSettingsDataStore(factory, profiles)
    private val allDebrid = AllDebridApiWeb(web, "https://api.alldebrid.com/")
    val accounts = DebridAccounts(context, debridSettings, RealDebridApiWeb(web, "https://api.real-debrid.com/rest/1.0/"), RealDebridAuth(), allDebrid)
    val allDebridLinks = AllDebridDirectDebridResolver(debridSettings, allDebrid, AllDebridFileSelector(), accounts)
    private val deepbrid = DeepbridApiWeb(web, "https://www.deepbrid.com/api/v1/")
    val deepbridLinks = DeepbridDirectDebridResolver(debridSettings, deepbrid)
    private val linkSnappy = LinkSnappyApiWeb(web, "https://linksnappy.com/api/")
    val linkSnappySignIn = LinkSnappySignIn(linkSnappy)
    val linkSnappyLinks = LinkSnappyDirectDebridResolver(debridSettings, linkSnappy, client)
    val tv = DeviceFactsSource()
    val player = PlayerSettingsDataStore()
    val choices = StreamChoiceSettingsDataStore(factory, profiles)
    val pinnedSources = PinnedSourceStore(factory, profiles)
    val apps = TrackerApps()
    /** Without a Simkl id there is nobody to tell which anime a title is; then neither SeaDex nor AniList is asked about it. */
    private val simkl = SimklIdResolver(client, SimklApiConfiguration(apps::simklId, "curtain", "1"))
    val notices = AuthSessionNoticeDataStore()
    val aniListFile = AniListTokenFile(context)
    private val aniListAuth = AniListAuth(aniListFile, AniListApi(client), profiles, notices)
    val aniList = AniList(context, aniListAuth, AniListList(aniListAuth, AniListIds(apps, simkl)), { profiles.activeProfileId.value }, CoroutineScope(SupervisorJob() + Dispatchers.Default))
    val best = SeaDexLookup(simkl, SeaDexClient(client, "https://seadex.moe"))
    val rules = StreamRulesRepository(choices, player, debridSettings, tv, lazily { best }, pinnedSources)
    val scores = ScoreSettings(context, SecretBox.device)
    val reader = SportsReader(client, Moshi.Builder().build())
    val sportsLinks = SportsLinks(context, reader, SecretBox.device)
    val sportsMenu = SportsMenu(sportsLinks, profiles, gate, locks, kidsLock, scores)
    val scoreService = Highlightly(client, scores, context, Highlightly.BASE.toHttpUrl(), jvm.System::currentTimeMillis)
    val schedule = SportsSchedule(context, scoreService, scores, { ZoneId.systemDefault() }, jvm.System::currentTimeMillis)
    val country by lazy {
        ScoutCountryViewModel(context, ScoutCountryShelfSource(context, tmdb, tmdbSettings, finder, engine, scoutStore), finder, art, scoutStore)
    }
    val forYou by lazy { ForYou(finder, art, gate, scoutStore, folders, profiles, { country }, { door.suits() }) }
    val pages by lazy {
        ScoutPages(
            context, this,
            ScoutPages.MixParts(
                ScoutMixLibrary(context, AskedMeta(), EpisodeShufflePlayback(progress), progress, tmdbService, finder),
                ScoutMixSuggestions(tmdb, tmdbService, tmdbSettings, folders, art), player
            )
        )
    }
    val sports by lazy { SportsViewModel(sportsLinks, reader, schedule, scores) }
}

/**
 * The one door between the page and the shared code. Plain JavaScript values go in and come out; what takes time is a
 * promise, and what can change is told to a listener, which gives back a way to stop listening.
 */
@JsExport
class CurtainCore(options: dynamic) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val context = Context()
    private val parts: Parts
    private val warnings by lazy { ContentWarnings(context, OkHttpClient.Builder().build()) }

    init {
        val saved = HashMap<String, String>()
        names(options.saved).forEach { saved[it] = options.saved[it] as String }
        Shelf.open(saved) { name, text -> options.changed(name, text) }
        Wire.ask = { verb, url, headers, kind, content, limit -> options.ask(verb, url, headers, kind, content, limit) as Promise<dynamic> }
        Texts.open(Texts.json.decodeFromDynamic(serializer<Map<String, Map<String, String>>>(), options.texts))
        names(options.assets).forEach { Assets.put(it, options.assets[it] as String) }
        (options.pictures as? Array<String>)?.forEach { Assets.know(it) }
        language(options.language as? String ?: "en")
        TmdbKey.init(context)
        parts = Parts(context, { options.traktPass?.call(null) as? String }, options.trakt == true)
        parts.profiles.pick(options.profile as? Int ?: 1)
    }

    private fun names(value: dynamic): Array<String> = if (value == null) emptyArray() else js("Object").keys(value) as Array<String>

    fun language(tag: String) {
        Locale.setDefault(Locale.forLanguageTag(tag))
        LocaleCache.localeTag = tag
    }

    fun profile(id: Int) {
        if (id != parts.profiles.activeProfileId.value) parts.pages.closeAll()
        parts.profiles.pick(id)
    }
    /** [{ id, name }], the main one first. A profile that is gone leaves no PIN and no limit for the next one in its place. */
    fun setProfiles(list: Array<dynamic>) {
        parts.profiles.profiles.value = list.map { UserProfile(it.id as Int, it.name as? String ?: "", "") }
    }

    fun forgetProfile(id: Int) {
        parts.gate.forgetProfile(id)
        parts.aniListFile.removeProfile(id)
        partyFriends.forgetProfile(id)
        parts.vault.removeProfile(id)
        parts.aiCost.forgetProfile(id)
        forgetPin(id)
    }

    // Trackers. Trakt, Simkl and MDBList are the page's own; AniList is asked from here.

    fun setSimklId(id: String) { parts.apps.simkl = id }

    /** Tells [tell] who is signed in to AniList, now and with every change: { signedIn, name, ended }; [ended] once when AniList took it back. */
    fun aniList(tell: (dynamic) -> Unit, ended: () -> Unit): () -> Unit {
        parts.notices.tell = ended
        parts.aniList.retrySoon()
        val job = parts.aniList.auth.state.onEach { account ->
            val out = js("({})")
            out.signedIn = account.isSignedIn
            out.name = account.name
            out.ended = account.ended
            tell(out)
        }.launchIn(scope)
        return { job.cancel() }
    }

    fun signInToAniList(token: String): Promise<String> = scope.promise { parts.aniList.auth.signIn(token).name }
    fun signOutOfAniList() = parts.aniList.auth.signOut()
    /** [media]: [{ id, type, videoId, title, year, season, episode }]. What can't be sent now is sent later. */
    fun aniListWatched(media: Array<dynamic>): Promise<Unit> = scope.promise { parts.aniList.watched(media.map { mediaOf(it) }) }
    /** [rating] from 1 to 10, or null for none. Whether AniList has it now. */
    fun aniListRate(media: dynamic, rating: Int?): Promise<Boolean> = scope.promise { parts.aniList.rate(mediaOf(media), rating) }

    // PINs. They are kept on this TV alone, as a hash.

    /** { "1": true, ... } */
    fun pins(): dynamic {
        val out = js("({})")
        parts.locks.now.forEach { (id, set) -> out[id.toString()] = set }
        return out
    }

    /** Whether [pin] is kept from now on; false when [currentPin] is not the one that was there. */
    fun setPin(id: Int, pin: String, currentPin: String?): Boolean =
        (parts.pins.set(id, pin, currentPin) is SetProfilePinResult.Success).also {
            if (it && currentPin.isNullOrBlank()) parts.pinAsks.forgetProfile(id)
            parts.locks.readAgain()
        }

    fun clearPin(id: Int, currentPin: String?): Boolean = parts.pins.clear(id, currentPin).also {
        if (it) parts.pinAsks.forgetProfile(id)
        parts.locks.readAgain()
    }

    fun forgetPin(id: Int) {
        parts.pinStore.forget(id)
        parts.pinAsks.forgetProfile(id)
        parts.locks.readAgain()
    }

    /** { unlocked, retryAfterSeconds } */
    fun checkPin(id: Int, pin: String): dynamic {
        val answer = parts.pins.verify(id, pin)
        val out = js("({})")
        out.unlocked = answer.unlocked
        out.retryAfterSeconds = answer.retryAfterSeconds
        return out
    }

    /** When the PIN of a profile is asked: { now, choices, toOpen, atStart } */
    fun pinAsk(id: Int): dynamic {
        val ask = parts.pinAsks.askFor(id)
        val hasPin = parts.locks.now[id] == true
        val out = js("({})")
        out.now = ask.name
        out.choices = PinAsk.choicesFor(id == 1).map { it.name }.toTypedArray()
        out.toOpen = ask.toOpen(hasPin)
        out.atStart = ask.atStart(hasPin)
        return out
    }

    fun setPinAsk(id: Int, ask: String) = parts.pinAsks.set(id, PinAsk.valueOf(ask))

    // What a profile may watch

    /** { now, choices: [{ code, label }] }, where a missing code is no limit. */
    fun limit(id: Int): dynamic {
        val out = js("({})")
        out.now = parts.gate.limitFor(id)?.code
        out.choices = RatingLimit.entries.map { limit ->
            val choice = js("({})")
            choice.code = limit.code
            choice.label = limit.label
            choice
        }.toTypedArray()
        return out
    }

    fun setLimit(id: Int, code: String?) = parts.gate.setLimit(id, RatingLimit.fromCode(code))

    /** Whether the main profile's PIN must be asked before a profile is added, or before [id] is removed. */
    fun mainPinToAdd(): Boolean = LimitGuard.toAdd(parts.profiles.profiles.value, parts.locks.now) != null
    fun mainPinToRemove(id: Int): Boolean {
        val all = parts.profiles.profiles.value
        val profile = all.firstOrNull { it.id == id } ?: return false
        return LimitGuard.toDelete(profile, all, parts.gate.limits.value, parts.locks.now) != null
    }

    /** null when the profile in use may play the title, else { limit, certification, hasPin }. */
    fun mayPlay(contentId: String, type: String): Promise<dynamic> = scope.promise {
        val answer = parts.gate.check(parts.profiles.activeProfileId.value, contentId, type) as? RatingCheck.NeedsPin ?: return@promise null
        val out = js("({})")
        out.limit = answer.limit.label
        out.certification = answer.certification
        out.hasPin = parts.locks.now[1] == true
        out
    }

    fun letPlay(contentId: String, type: String) = parts.gate.unlock(parts.profiles.activeProfileId.value, contentId, type)

    /** Which of [items] ({ id, type }) the profile in use may see, or null when it may see all. A kids profile sees what fits; others only find it. */
    fun fitting(items: Array<dynamic>, finding: Boolean): Promise<Array<dynamic>?> = scope.promise {
        val limit = parts.gate.activeLimit()?.takeIf { finding || it == RatingLimit.KIDS } ?: return@promise null
        val rated = items.filter { (it.type as? String)?.trim()?.lowercase() in setOf("movie", "series") }
        parts.gate.keepFitting(limit, rated) { (it.id as String) to (it.type as String) }.toTypedArray()
    }

    /** Tells whether a kids profile sees nothing because there is no TMDB key to look ratings up with. */
    fun kidsNeedKey(tell: (Boolean) -> Unit): () -> Unit {
        val job = parts.gate.kidsNeedKey.distinctUntilChanged().onEach { tell(it) }.launchIn(scope)
        return { job.cancel() }
    }

    /** Whether the main profile's PIN is asked before settings, add-ons, Sports and the list of sources. */
    fun kidsLocked(): Boolean = parts.kidsLock.isLocked(parts.locks.now)
    fun openKidsLock() = parts.kidsLock.open()
    fun kidsPageOpened() = parts.kidsLock.entered()
    fun kidsPageLeft() = parts.kidsLock.left()

    fun playing(open: Boolean) = PlayerSessionTracker.set(open)
    fun keyPressed() = RemoteIdle.onKey()

    /** [{ url, manifest, enabled }] in the order they are installed. */
    fun setAddons(list: Array<dynamic>) = parts.addons.set(
        list.map { it.url as String to into<AddonManifestDto>(it.manifest) },
        list.filter { it.enabled == false }.map { it.url as String }.toSet()
    )

    fun setProgress(list: dynamic) { parts.progress.progress.value = into(list) }
    fun setWatched(list: dynamic) { parts.progress.watched.value = into(list) }
    fun setLibrary(list: dynamic) { parts.library.items.value = into(list) }

    fun saveTmdbKey(typed: String): Boolean = TmdbKey.looksRight(typed).also { if (it) TmdbKey.save(typed) }
    fun hasTmdbKey(): Boolean = TmdbKey.value.isNotBlank()

    /** Tells [tell] which rows Home has, in order: { addons, collections, order }. */
    fun rows(savedOrder: Array<String>, turnedOff: Array<String>, tell: (dynamic) -> Unit): () -> Unit {
        val job = combine(parts.addons.getInstalledAddons(), parts.builtIn.addons, parts.builtIn.collections) { installed, own, tiles ->
            val all = installed.enabledAddons() + own
            val off = turnedOff.toSet() + parts.builtIn.hiddenByDefaultKeys(own)
            val keys = all.flatMap { addon ->
                addon.catalogs.filter {
                    it.shouldShowOnHome() && !isHomeCatalogDisabled(off, addon.baseUrl, addon.id, it.apiType, it.id, it.name)
                }.map { catalogRowLegacyKey(addon.id, it.apiType, it.id) }
            }
            val here = LinkedHashSet(keys + tiles.map { "collection_${it.id}" })
            val out = js("({})")
            out.addons = own.out()
            out.collections = tiles.out()
            out.order = (parts.builtIn.withDefaultFirst(savedOrder.toList()).filter { it in here } + here).distinct().toTypedArray()
            out
        }.onEach { tell(it) }.launchIn(scope)
        return { job.cancel() }
    }

    /** One of the rows Curtain makes itself. */
    fun row(addonId: String, catalogId: String, type: String, skip: Int): Promise<dynamic> = scope.promise {
        val addon = parts.builtIn.addons.first().firstOrNull { it.id == addonId } ?: return@promise null
        val catalog = addon.catalogs.firstOrNull { it.id == catalogId && it.apiType == type }
        parts.builtIn.provider(addon.baseUrl)?.catalog(addon.baseUrl, addon.id, addon.name, catalogId, catalog?.name.orEmpty(), type, skip, emptyMap(), "")?.out()
    }

    /** Tells [changed] when a row of [addonId] should be read again. */
    fun rowChanges(addonId: String, changed: () -> Unit): () -> Unit {
        val job = parts.builtIn.rowChanges(addonId).onEach { changed() }.launchIn(scope)
        return { job.cancel() }
    }

    /** The titles behind a tile of a collection: a page of one of its sources. */
    fun source(source: dynamic, page: Int): Promise<dynamic> = scope.promise {
        val answer = parts.resolver.resolve(into<CollectionSource>(source) as TmdbCollectionSource, page).first { it !is NetworkResult.Loading }
        (answer as? NetworkResult.Success)?.data?.out()
    }

    /** Which of [rows] ({ key, title, titleOnItsPage, addonId, catalogId, type, loading, items: [{ id, type }] }) stand on [page], and with what. */
    fun onPage(page: String, rows: Array<dynamic>): Array<dynamic> {
        val shelf = HomeShelf.entries.first { it.route == page }
        val given = rows.map { row ->
            HeroCarouselRow(
                key = row.key as String, title = row.title as? String ?: "", titleOnItsPage = row.titleOnItsPage as? String,
                addonId = row.addonId as? String, catalogId = row.catalogId as? String, apiType = row.type as? String, isLoading = row.loading == true,
                items = (row.items as Array<dynamic>).map { ModernCarouselItem(ModernPayload.Catalog(it.id as String, it.type as String), null) }.asStable()
            )
        }
        return ShelfRows(shelf).of(ModernHomePresentationState(given.asStable())).rows.map { row ->
            val out = js("({})")
            out.key = row.key
            out.title = row.title
            out.items = row.items.map { (it.payload as ModernPayload.Catalog).itemId }.toTypedArray()
            out
        }.toTypedArray()
    }

    // For you

    /** Tells [tell] what the For you page shows, now and with every change. */
    fun forYou(tell: (dynamic) -> Unit): () -> Unit {
        parts.forYou.start(parts.profiles.activeProfileId.value)
        val job = parts.forYou.page.onEach { tell(it.out()) }.launchIn(scope)
        return { job.cancel() }
    }

    fun forYouFocus(kind: String, key: String) = parts.forYou.focus(kind, key)
    fun forYouPress(kind: String, key: String) = parts.forYou.press(kind, key)
    /** Whether there was something to go back from. */
    fun forYouBack(): Boolean = parts.forYou.back()

    /**
     * Another profile that watches along, with what it has [watched] and [started]: { unlocked, retryAfterSeconds }, as
     * [checkPin] says it. Without a [pin] one that has a PIN stays out.
     */
    fun forYouJoin(id: Int, pin: String?, watched: dynamic, started: dynamic): dynamic {
        val answer = if (parts.locks.now[id] == true) checkPin(id, pin.orEmpty()) else js("({ unlocked: true })")
        if (answer.unlocked == true) {
            parts.watchedItems.watched.value = parts.watchedItems.watched.value + (id to into<List<WatchedItem>>(watched))
            parts.startedItems.others[id] = into(started)
            parts.forYou.join(id)
        }
        return answer
    }

    // The pages next to For you: "taste", "one", "filters", "country", "ready", "own", "mix", "playMix", "ask" and "ai"

    /** Tells [tell] what the page shows, now and with every change, and [go] where a press leads (SheetOut and SheetWay). */
    fun scoutPage(page: String, id: String, tell: (dynamic) -> Unit, go: (dynamic) -> Unit): () -> Unit {
        val job = parts.pages.show(page, id, { tell(it.out()) }, { go(it.out()) })
        return { job.cancel() }
    }

    fun scoutHidden(page: String, id: String) = parts.pages.hide(page, id)
    fun scoutStand(page: String, id: String, kind: String, key: String) = parts.pages.stand(page, id, kind, key)
    fun scoutPress(page: String, id: String, kind: String, key: String) = parts.pages.press(page, id, kind, key)
    /** What was typed for an item that asks for something. */
    fun scoutGiven(page: String, id: String, kind: String, key: String, text: String) = parts.pages.given(page, id, kind, key, text)
    /** Whether the page had something of its own to go back from. */
    fun scoutBack(page: String, id: String): Boolean = parts.pages.back(page, id)
    fun scoutClose(page: String, id: String) = parts.pages.close(page, id)
    /** How an episode of a mix ended: "left", "watched", "ended" or "nolinks". */
    fun mixReturned(mixId: String, contentId: String, videoId: String, how: String) = parts.pages.returned(mixId, contentId, videoId, how)

    private fun showOf(item: dynamic): MetaPreview {
        val id = item.id as String
        return MetaPreview(
            id = id, type = ContentType.SERIES, rawType = "series", name = item.title as? String ?: "", poster = item.poster as? String, posterShape = PosterShape.POSTER,
            background = item.background as? String, logo = null, description = null, releaseInfo = null, imdbRating = null, genres = emptyList(), imdbId = id.takeIf { it.startsWith("tt") }
        )
    }
    /** Adding [item] ({ id, title, poster, background }), a show, to a mix: { title, fresh, mixes: [SheetItem] }, where one that holds it is `on`. */
    fun mixesFor(item: dynamic): Promise<dynamic> = scope.promise {
        val show = showOf(item)
        val out = js("({})")
        out.title = Texts.say(R.string.scout_mixes_add_title, show.name)
        out.fresh = Texts.say(R.string.scout_mixes_new)
        out.mixes = parts.pages.mixesFor(show).out()
        out
    }
    fun toggleInMix(mixId: String?, item: dynamic): Promise<Unit> = scope.promise { parts.pages.toggleInMix(mixId, showOf(item)) }

    fun privateViewing(on: Boolean) { parts.privacy.now = on }

    // AI with the viewer's own key

    /** { services: [{ id, name, line, hasKey }], active, limits: [cents], limit, spent (cents), suits }; never a key. */
    fun aiNow(): dynamic {
        val keys = parts.vault.current()
        val out = js("({})")
        out.services = AskProvider.entries.map {
            val one = js("({})")
            one.id = it.id
            one.name = ScoutWords.name(it)
            one.line = ScoutWords.line(it)
            one.hasKey = it in keys.configs
            one
        }.toTypedArray()
        out.active = keys.active?.id
        out.limits = AiSubtitleService.LIMIT_CHOICES_CENTS.toTypedArray()
        out.limit = parts.aiCost.dailyLimitCents
        out.spent = parts.aiCost.spentTodayMicroUsd().toDouble() / 10_000
        out.suits = parts.door.suits()
        return out
    }

    fun setAiLimit(cents: Int?) { parts.aiCost.dailyLimitCents = cents }

    /** A word of SetupAnswer. A key is tried first, and kept unless it is wrong. */
    fun saveAiKey(service: String, key: String): Promise<String> = scope.promise {
        val config = AskConfig(AskProvider.fromId(service) ?: return@promise "REFUSED", key.trim())
        val answer = parts.asking.testKey(config)
        val failure = (answer as? AskKeyTest.Failed)?.failure
        if (failure == AskFailure.BAD_KEY) return@promise "REFUSED"
        if (failure == AskFailure.NETWORK) return@promise "UNREACHABLE"
        parts.vault.save(config, makeActive = parts.vault.current().active == null)
        "SAVED"
    }

    // What the profile chose for its picks

    /** Tells [tell] the profile's ScoutSettings, now and with every change. */
    fun scoutSettings(tell: (dynamic) -> Unit): () -> Unit {
        val job = parts.scoutStore.profile.map { it.settings }.distinctUntilChanged().onEach { tell(it.out()) }.launchIn(scope)
        return { job.cancel() }
    }

    /** [name] is a field of ScoutSettings and [value] what it becomes. */
    fun changeScout(name: String, value: dynamic): Promise<Unit> = scope.promise {
        parts.scoutStore.update { now ->
            val next = now.out()
            next[name] = value
            into<ScoutSettings>(next)
        }
    }

    /** What can be left out: { genres, languages }, each a list of { id, name }. Without TMDB there are no genres. */
    fun scoutChoices(): Promise<dynamic> = scope.promise {
        fun choice(id: Any, name: String): dynamic = js("({ id: id, name: name })")
        val genres = runCatching {
            parts.resolver.genres(TmdbCollectionMediaType.MOVIE) + parts.resolver.genres(TmdbCollectionMediaType.TV)
        }.getOrDefault(emptyMap())
        val out = js("({})")
        out.genres = genres.entries.sortedBy { it.value }.map { choice(it.key, it.value) }.toTypedArray()
        out.languages = SCOUT_LEAVE_OUT_LANGUAGES.map { choice(it.id, if (it.id == SCOUT_LANGUAGE_INDIAN) "" else Locale(it.id).getDisplayLanguage(Locale.getDefault())) }.toTypedArray()
        out
    }

    // Thumbs

    /** Tells [tell] the thumb the profile gave [id], now and with every change: { shown, thumb } with a word of ScoutRating or null. */
    fun thumb(id: String, tell: (dynamic) -> Unit): () -> Unit {
        val job = parts.scoutStore.profile.map { it.settings.ratingsEnabled to it.rating(id)?.name }.distinctUntilChanged().onEach { (shown, thumb) ->
            val out = js("({})")
            out.shown = shown
            out.thumb = thumb
            tell(out)
        }.launchIn(scope)
        return { job.cancel() }
    }

    /** Null takes the thumb back. */
    fun giveThumb(id: String, type: String, name: String, poster: String?, thumb: String?): Promise<Unit> = scope.promise {
        parts.scoutStore.setRating(ScoutTitle(id, type, name, poster), thumb?.let(ScoutRating::valueOf))
    }

    /** What else to ask the add-ons for when nothing like [query] was found, and which of [names] come near it. */
    fun looserQueries(query: String): Array<String> = com.nuvio.tv.ui.screens.search.looserQueries(query).toTypedArray()
    fun nearestTitles(query: String, names: Array<String>): Array<Int> =
        com.nuvio.tv.ui.screens.search.nearestTitles(query, names.indices.toList()) { names[it] }.toTypedArray()

    // Watching together, with the Fire TV app too. Nothing about it exists before somebody asks.

    private val partyRelays = (options.relays as? Array<String>)?.toList()
    private val partyFriends by lazy { PartyFriendStore(context) }
    private val party by lazy {
        Party(
            scope, { partyRelays ?: com.nuvio.tv.core.party.PartyRelays.DEFAULT },
            { PartyLook(partyLook?.name as? String ?: "", partyLook?.colour as? String, partyLook?.avatar as? String, partyLook?.leavesNothing == true) },
            partyFriends, parts.profiles, { parts.locks.now[it] == true }, { !parts.kidsLock.isLocked(parts.locks.now) }
        )
    }
    private var partyLook: dynamic = null

    /** { name, colour, avatar, leavesNothing } of the profile in use. */
    fun partyAs(look: dynamic) {
        partyLook = look
        party.session.announceName()
    }

    /** Tells [tell] how the party stands, at once and with every change; see Party.out. */
    fun onParty(tell: (dynamic) -> Unit): () -> Unit {
        val job = party.states.onEach { tell(party.out(it)) }.launchIn(scope)
        return { job.cancel() }
    }

    /** Tells [open] the title a guest should open. */
    fun onPartyTitle(open: (dynamic) -> Unit): () -> Unit {
        val job = party.session.mediaRequest.onEach { media -> if (media != null) { party.session.consumeMediaRequest(); open(mediaOut(media)) } }.launchIn(scope)
        return { job.cancel() }
    }

    fun startParty(): Promise<String> = scope.promise { party.start() }
    /** False when it can't be a code. */
    fun joinParty(code: String): Promise<Boolean> = scope.promise { party.join(code) }
    fun leaveParty() = party.session.leaveParty()
    fun endParty() = party.session.endParty()
    fun partyEndSeen() = party.session.acknowledgeEnded()
    fun openPartyTitle() = party.session.requestPartyTitle()
    fun partyGuestsControl(allowed: Boolean) = party.session.setGuestsControl(allowed)
    fun partySharesLink(shared: Boolean) = party.session.setShareLink(shared)
    fun partyStartTogether() = party.session.startTogether()
    fun partyGoOn() = party.session.continueWithoutWaiting()
    fun partyPlayer(player: dynamic, media: dynamic) = party.attach(player, partyMediaOf(media))
    fun partyPlayerGone() = party.detach()
    fun partySeeks() = party.session.noteLocalSeek()

    /** Tells [tell] about friends and invites, at once and with every change; see PartyFriendly.out. */
    fun onPartyFriends(tell: (dynamic) -> Unit): () -> Unit {
        val job = party.friendly.changes.onEach { tell(party.friendly.out()) }.launchIn(scope)
        return { job.cancel() }
    }
    fun addPartyFriend(memberId: String) = party.session.addFriend(memberId)
    fun answerFriendRequest(accept: Boolean) = party.session.answerFriendRequest(accept)
    fun friendNoticeSeen() = party.friendly.noticeSeen()
    fun removePartyFriend(key: String) = party.friendly.remove(key)
    fun inviteToParty(key: String): Promise<Unit> = scope.promise { party.friendly.invite(key) }
    fun cancelPartyInvite(key: String) = party.friendly.cancel(key)
    /** The profile to open first, after which it joins by itself; null when there is nothing more to do. */
    fun joinPartyInvite(): Int? = party.friendly.joinInvite()
    fun dismissPartyInvite() = party.friendly.dismissInvite()
    fun partyVisible(now: Boolean) = party.friendly.setVisible(now)

    /** Which of [files] is what the party is watching: for each "SAME_FILE", "LIKELY_SAME", "DIFFERENT" or "UNKNOWN". */
    fun partyMatches(files: Array<dynamic>): Array<String> {
        val host = party.session.partyMedia?.fingerprint ?: return emptyArray()
        return files.map { com.nuvio.tv.core.party.PartyStreamMatcher.match(host, fingerprintOf(it)).name }.toTypedArray()
    }

    // Sports

    private val sports get() = parts.sports

    /** Tells [tell] what the Sports page shows; [filter] is "all", "mine" or a sport. */
    fun sportsPage(filter: String, tell: (dynamic) -> Unit): () -> Unit {
        val job = sports.state.onEach { tell(sportsOut(it, filterOf(filter))) }.launchIn(scope)
        return { job.cancel() }
    }

    /** Tells [play] what to play once a game that was opened has been found. */
    fun onSportsPlay(play: (dynamic) -> Unit): () -> Unit {
        val job = sports.play.onEach { found -> if (found != null) { sports.played(); play(playOut(found)) } }.launchIn(scope)
        return { job.cancel() }
    }

    /** Whether there is a Sports page: with a link or a key for games, and for kids only behind a PIN. */
    fun sportsInMenu(tell: (Boolean) -> Unit): () -> Unit {
        val job = parts.sportsMenu.shown.onEach { tell(it) }.launchIn(scope)
        return { job.cancel() }
    }

    /** The names of the links, and whether there is a key; an address or a key never goes out. */
    fun sportsNow(): dynamic {
        val out = js("({})")
        out.links = parts.sportsLinks.all.value.map { it.name }.toTypedArray()
        out.hasKey = parts.scores.hasKey.value
        return out
    }

    fun loadSports(): Promise<Unit> = scope.promise { parts.sportsLinks.load() }
    fun sportsShown() = sports.shown()
    fun sportsHidden() = sports.hidden()
    fun refreshSports() = sports.refresh()
    fun sportsFocus(cardId: String?) { sports.lastFocused = cardId }
    private fun eventOf(id: String): SportsEvent? = sports.state.value.let { now ->
        now.rows.asSequence().flatMap { it.events }.firstOrNull { it.id == id }
            ?: now.games.asSequence().flatMap { it.games }.mapNotNull { it.event }.firstOrNull { it.id == id }
    }
    fun openEvent(id: String): Boolean = eventOf(id)?.let { sports.open(it); true } ?: false
    fun pairEvent(id: String?) = sports.pairWith(id?.let(::eventOf))
    fun followTeam(key: String, followed: Boolean) {
        sports.state.value.games.asSequence().flatMap { it.games }.flatMap { sequenceOf(it.game.home, it.game.away) }
            .firstOrNull { it.key == key }?.let { sports.follow(it, followed) }
    }
    fun showLeague(id: String, shown: Boolean) { Competitions.of(id)?.let { sports.showLeague(it, shown) } }
    fun hideScores(hide: Boolean) = sports.hideScores(hide)
    fun table(league: String): Promise<dynamic> = scope.promise { Competitions.of(league)?.let { tableOut(sports.table(it)) } }

    /** Each answers with a word of SetupAnswer. */
    fun addSportsLink(typed: String): Promise<String> = scope.promise { parts.sportsLinks.add(typed).name }
    fun removeSportsLink(at: Int) { parts.sportsLinks.all.value.getOrNull(at)?.let(sports::remove) }
    // Content warnings

    /** A word of SetupAnswer. */
    fun saveWarningsKey(typed: String): Promise<String> = scope.promise { warnings.saveKey(typed).name }

    /** { warnings: [{ topic, yes, no }] }, or { problem }: TOO_MANY, KEY_REFUSED or UNREACHABLE. */
    fun contentWarnings(imdbId: String): Promise<dynamic> = scope.promise {
        val out = js("({})")
        when (val answer = warnings.of(imdbId)) {
            is ContentWarningsAnswer.Known -> out.warnings = answer.warnings.map { warning ->
                val one = js("({})")
                one.topic = warning.topic
                one.yes = warning.yes
                one.no = warning.no
                one
            }.toTypedArray()
            ContentWarningsAnswer.TooMany -> out.problem = "TOO_MANY"
            ContentWarningsAnswer.KeyRefused -> out.problem = "KEY_REFUSED"
            ContentWarningsAnswer.Unreachable -> out.problem = "UNREACHABLE"
        }
        out
    }

    fun saveScoresKey(typed: String): Promise<String> = scope.promise { parts.scoreService.saveKey(typed).name }

    // Sources

    fun setPlayer(settings: dynamic) { parts.player.now.value = into<PlayerIn>(settings).settings() }
    fun setTv(facts: dynamic) = parts.tv.know(into(facts), jvm.System.currentTimeMillis())

    /** Which of [streams] go where in the list, and which one plays; see sourcesOut. */
    fun sources(streams: Array<dynamic>, title: dynamic, ask: dynamic): Promise<dynamic> = scope.promise {
        val about = into<TitleIn>(title)
        parts.rules.current()
        sourcesOut(into(streams), about, into(ask), parts.player.now.value, parts.rules.nowFor(about.ref))
    }

    /** [sources] at once, for screens that can't wait: by the usual rules as long as the profile's own aren't read ([style] waits for them). */
    fun sourcesNow(streams: Array<dynamic>, title: dynamic, ask: dynamic): dynamic {
        val about = into<TitleIn>(title)
        return sourcesOut(into(streams), about, into(ask), parts.player.now.value, parts.rules.nowFor(about.ref))
    }

    fun style(): Promise<String> = scope.promise { parts.rules.current().style.name }
    fun setStyle(name: String): Promise<Unit> = scope.promise { parts.choices.setStyle(ViewingStyle.valueOf(name)) }
    /** Keeps one source for the title: what [sources] said of it is given back as { group, addon, resolution }. */
    fun pinSource(title: dynamic, addon: String?, group: String?, resolution: Int?): Promise<Unit> = scope.promise {
        into<TitleIn>(title).ref.pinKey?.let { key -> if (addon == null) parts.pinnedSources.unpin(key) else parts.pinnedSources.pin(key, SourcePin(group, addon, resolution)) }
    }

    /** What a pasted link is: { problem } or { video, title } or { addon, direct, title }. */
    fun link(raw: String): dynamic {
        val out = js("({})")
        val known = normalizeSourceLink(raw)
        val video = videoLink(raw)
        when {
            known is SourceLink.Rejected -> out.problem = known.reason.name
            video != null -> { out.video = video; out.title = linkTitle(video) }
            else -> {
                out.addon = addonBaseUrl(raw)
                out.direct = (known as? SourceLink.Direct)?.url
                out.title = (known as? SourceLink.Direct)?.let { linkTitle(it.url) }
            }
        }
        return out
    }

    // Debrid

    /** [keys] by service: { alldebrid, deepbrid, linksnappy }. The services the page answers for itself are not told. */
    fun saveDebridKeys(keys: dynamic): Promise<Unit> = scope.promise {
        val typed = listOf(DebridProviders.ALL_DEBRID_ID, DebridProviders.DEEPBRID_ID, DebridProviders.LINKSNAPPY_ID)
            .associateWith { id -> (keys[id] as? String).orEmpty().trim() }
        typed.forEach { (id, key) -> parts.debridSettings.setProviderApiKey(id, key) }
        parts.debridSettings.setEnabled(typed.values.any { it.isNotBlank() })
    }

    /** The address of a torrent's file at one of these services: { answer: "Success", url, filename, size } or why there is none. */
    fun debridLink(service: String, stream: dynamic, season: Int?, episode: Int?, mayAdd: Boolean): Promise<dynamic> = scope.promise {
        val asked = into<Stream>(stream)
        val given = when (service) {
            DebridProviders.ALL_DEBRID_ID -> parts.allDebridLinks.resolve(asked, season, episode)
            DebridProviders.DEEPBRID_ID -> parts.deepbridLinks.resolve(asked, season, episode, mayAdd)
            DebridProviders.LINKSNAPPY_ID -> parts.linkSnappyLinks.resolve(asked, season, episode, mayAdd)
            else -> DirectDebridResolveResult.Error
        }
        val out = js("({})")
        out.answer = given::class.simpleName
        if (given is DirectDebridResolveResult.Success) {
            out.url = given.url
            out.filename = given.filename
            out.size = given.videoSize?.toDouble()
        }
        out
    }

    /** The cookie to keep, or null when LinkSnappy did not accept the name or the password, which are kept nowhere. */
    fun linkSnappySignIn(username: String, password: String): Promise<String?> = scope.promise { parts.linkSnappySignIn.signIn(username, password) }
}
