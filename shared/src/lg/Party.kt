package lg

import com.nuvio.tv.core.party.*
import com.nuvio.tv.core.profile.ProfileManager
import java.security.SecureRandom
import kotlin.js.Promise
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.await
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.launch
import kotlinx.coroutines.promise
import org.khronos.webgl.ArrayBuffer
import org.khronos.webgl.Int8Array
import org.w3c.dom.WebSocket

private fun nowMs(): Long = (js("globalThis.performance.now()") as Double).toLong()
private val later = java.util.concurrent.Executor { act -> Promise.resolve(Unit).then { act.run() } }

/** The browser's own sockets. A TV's page has nothing to say about a relay's certificate, headers or pings. */
private object Relays : RelayConnector {
    override fun connect(url: String, callbacks: RelayCallbacks): RelayConnection {
        val socket = WebSocket(url)
        var over = false
        fun end() { if (!over) { over = true; callbacks.onClosed() } }
        socket.onopen = { callbacks.onOpen() }
        socket.onmessage = { event -> (event.data as? String)?.let(callbacks::onText) }
        socket.onerror = { end() }
        socket.onclose = { end() }
        return object : RelayConnection {
            override fun send(text: String): Boolean = (socket.readyState == WebSocket.OPEN).also { if (it) socket.send(text) }
            override fun close() { over = true; socket.close() }
        }
    }
}

/** The page's player: { position(), duration(), wantsToPlay(), buffering(), speedAllowed(), away(), play(), pause(), seek(ms), speed(x) }. */
private class PagePlayer(private val page: dynamic) : PartyPlayer {
    override val positionMs: Long get() = (page.position() as Number).toLong()
    override val durationMs: Long get() = (page.duration() as Number).toLong()
    override val wantsToPlay: Boolean get() = page.wantsToPlay() as Boolean
    override val isBuffering: Boolean get() = page.buffering() as Boolean
    override val speedAllowed: Boolean get() = page.speedAllowed() as Boolean
    override val isAway: Boolean get() = page.away() as Boolean
    override fun play() { page.play() }
    override fun pause() { page.pause() }
    override fun seekTo(positionMs: Long) { page.seek(positionMs.toDouble()) }
    override fun setSpeed(speed: Float) { page.speed(speed.toDouble()) }
}

/** What the Fire TV app's PartyRuntime does: one party this TV can be in, and the friends of its profiles. */
internal class Party(
    private val scope: CoroutineScope,
    private val relays: () -> List<String>,
    private val look: () -> PartyLook,
    private val store: PartyFriendStore,
    private val profiles: ProfileManager,
    hasPin: (Int) -> Boolean,
    private val mayAddFriends: () -> Boolean
) {
    private var transport: NostrPartyTransport? = null
    private var nextCode: String? = null
    private var player: PagePlayer? = null

    /** What is watched and what this TV could share: the session's state does not tell when these change. */
    private val media = MutableStateFlow<Pair<PartyMedia?, PartyMedia?>>(null to null)

    val session = PartySession(
        transportFactory = {
            NostrPartyTransport(
                connector = Relays, relays = relays(), identity = PartyIdentity.random(),
                worker = later, deliver = later,
                wallClockSeconds = { jvm.System.currentTimeMillis() / 1000 }, monotonicMs = ::nowMs
            ).also { transport = it }
        },
        clock = ::nowMs,
        deviceName = { look().name },
        codeFactory = { nextCode ?: PartyCode.generate() },
        profile = { look().let { PartyProfile(PartyInvites.cleanImage(it.avatarUrl), PartyInvites.cleanColour(it.colour)) } },
        friendIdentity = { create -> store.identity(profiles.activeProfileId.value, create) },
        isFriend = { key -> store.friend(profiles.activeProfileId.value, key) != null },
        onFriendAdded = { friendly.added(it) },
        mayAddFriends = mayAddFriends
    )

    private val inbox = PartyInbox(Relays, relays, later, later, { jvm.System.currentTimeMillis() / 1000 }, ::nowMs)
    val friendly: PartyFriendly = PartyFriendly(
        scope, store, profiles, this,
        object : PartyFriendly.Inbox {
            override fun listen(tags: Set<String>, onEvent: (NostrEvent) -> Unit) = inbox.listen(tags, onEvent)
            override fun publish(event: NostrEvent, done: (Int) -> Unit) = inbox.publish(event) { accepted, _ -> done(accepted) }
            override fun tick() = inbox.tick()
        },
        hasPin, mayAddFriends, look
    )

    val states: Flow<PartyState> get() = combine(session.state, media, store.friends) { state, _, _ -> state }

    init {
        scope.launch {
            var ticks = 0
            while (true) {
                if (session.state.value.isActive) {
                    session.tick()
                    media.value = session.partyMedia to session.attachedMedia
                    if (++ticks % 10 == 0) transport?.tick()
                }
                delay(if (session.state.value.isActive) 100 else 500)
            }
        }
    }

    /** The slow part of a code, by the browser and off the page's thread where it can. */
    private suspend fun prepare(code: String) {
        if (code in PartyCrypto.ready) return
        val bits = js("(function(code){var s=globalThis.crypto&&globalThis.crypto.subtle;if(!s)return null;var e=new TextEncoder();return s.importKey('raw',e.encode(code),'PBKDF2',false,['deriveBits']).then(function(k){return s.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('nuvio-party-v1'),iterations:100000},k,384)})})")(code)
        if (bits == null) return
        try {
            PartyCrypto.ready.clear()
            PartyCrypto.ready[code] = Int8Array((bits as Promise<ArrayBuffer>).await()).unsafeCast<ByteArray>()
        } catch (_: Throwable) {
            // Then it is worked out by hand.
        }
    }

    suspend fun start(): String {
        val code = PartyCode.generate()
        prepare(code)
        nextCode = code
        return session.createParty()
    }

    /** An invite also brings the party's long key and who hosts it. */
    suspend fun join(typed: String, key: String? = null, host: String? = null): Boolean {
        val code = PartyCode.normalize(typed) ?: return false
        prepare(code)
        return session.joinParty(code, key, host)
    }

    fun attach(page: dynamic, media: PartyMedia) = PagePlayer(page).let { player = it; session.attachPlayer(it, media) }
    fun detach() { player?.let(session::detachPlayer); player = null }

    fun out(state: PartyState): dynamic {
        val out = js("({})")
        out.active = state.isActive
        out.status = state.status.name
        out.host = state.role == PartyRole.HOST
        out.code = state.code?.let(PartyCode::display)
        out.members = state.members.map { member ->
            val one = js("({})")
            one.id = member.id
            one.name = member.name
            one.host = member.isHost
            one.self = member.isSelf
            one.status = member.status.name
            one.colour = member.colour
            one.avatar = PartyAvatars.imageUri(member.avatarUrl)
            one.friend = member.friendKey?.let { store.friend(profiles.activeProfileId.value, it) } != null
            one.friendKey = member.friendKey
            one.asked = member.id in state.friendAsked
            one.canAdd = state.status == PartyStatus.ACTIVE && !member.isSelf && one.friend != true && mayAddFriends()
            one
        }.toTypedArray()
        out.hostPresent = state.hostPresent
        out.guestsControl = state.guestsControl
        out.sharesLink = state.shareLink
        out.canShareLink = session.attachedMedia?.sharedUrl != null
        out.canStart = session.attachedMedia != null
        out.hold = state.hold?.let { hold ->
            val one = js("({})")
            one.reason = hold.reason.name
            one.name = hold.memberName
            one.self = hold.isSelf
            one.seconds = hold.secondsLeft
            one
        }
        out.driftMs = state.driftMs?.toDouble()
        out.selfPaused = state.selfPaused
        out.catchingUp = state.catchingUp
        out.playingPartyTitle = state.playingPartyTitle
        out.lengthDifferenceMs = state.durationMismatchMs?.toDouble()
        out.problem = state.problem?.name
        out.endedByHost = state.endedByHost
        out.hostChanges = state.hostChanges
        out.media = session.partyMedia?.let(::mediaOut)
        return out
    }
}

fun mediaOut(media: PartyMedia): dynamic {
    val out = js("({})")
    out.contentId = media.contentId
    out.contentType = media.contentType
    out.videoId = media.videoId
    out.season = media.season
    out.episode = media.episode
    out.title = media.title
    out.episodeTitle = media.episodeTitle
    out.poster = media.poster
    out.backdrop = media.backdrop
    out.logo = media.logo
    out.streamName = media.streamName
    out.addonName = media.addonName
    out.sharedUrl = media.sharedUrl
    out.file = media.fingerprint.toString()
    return out
}

fun partyMediaOf(one: dynamic) = PartyMedia(
    contentId = one.contentId as String,
    contentType = one.contentType as String,
    videoId = one.videoId as? String,
    season = (one.season as? Number)?.toInt(),
    episode = (one.episode as? Number)?.toInt(),
    title = one.title as? String ?: "",
    episodeTitle = one.episodeTitle as? String,
    poster = one.poster as? String,
    backdrop = one.backdrop as? String,
    logo = one.logo as? String,
    fingerprint = fingerprintOf(one.file),
    streamName = one.streamName as? String,
    addonName = one.addonName as? String,
    sharedUrl = (one.url as? String)?.takeIf { PartyLinkPolicy.isShareable(it, one.contentType as String) }
)

/** { infoHash, fileIdx, filename, size, videoHash, durationMs } */
fun fingerprintOf(file: dynamic): PartyFingerprint = if (file == null) PartyFingerprint() else PartyFingerprint(
    infoHash = (file.infoHash as? String)?.lowercase(),
    fileIdx = (file.fileIdx as? Number)?.toInt(),
    filename = file.filename as? String,
    sizeBytes = (file.size as? Number)?.toLong(),
    videoHash = (file.videoHash as? String)?.lowercase(),
    durationMs = (file.durationMs as? Number)?.toLong()?.takeIf { it > 0 }
)
