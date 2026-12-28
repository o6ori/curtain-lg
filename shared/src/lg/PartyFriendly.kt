package lg

import com.nuvio.tv.core.party.*
import com.nuvio.tv.core.profile.ProfileManager
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.launch

private class FriendNotice(val name: String, val at: Long)

/** An invite and the profile on this TV it is for. */
private class InviteCard(val invite: PartyInvite, val profileId: Int)

/** Friends and invites, as in the Fire TV app's PartyRuntime. */
internal class PartyFriendly(
    private val scope: CoroutineScope,
    private val store: PartyFriendStore,
    private val profiles: ProfileManager,
    private val party: Party,
    private val inbox: Inbox,
    private val hasPin: (Int) -> Boolean,
    private val mayAdd: () -> Boolean,
    private val look: () -> PartyLook
) {
    /** What an inbox does, so that Party.kt keeps the sockets to itself. */
    interface Inbox {
        fun listen(tags: Set<String>, onEvent: (NostrEvent) -> Unit)
        fun publish(event: NostrEvent, done: (Int) -> Unit)
        fun tick()
    }

    private val session get() = party.session
    private val here get() = profiles.activeProfileId.value
    private val seen = store.seenInvites()
    private var inboxes: Map<String, Pair<Int, PartyIdentity>> = emptyMap()
    private val waiting = ArrayDeque<InviteCard>()
    /** For a profile with a PIN, until somebody opens that profile. */
    private val held = ArrayList<InviteCard>()
    private var joinAs: InviteCard? = null
    private val invited = MutableStateFlow<Map<String, String>>(emptyMap())
    private val invitedBy = HashMap<String, Int>()
    private val notice = MutableStateFlow<FriendNotice?>(null)
    private val visible = MutableStateFlow(true)
    private val turns = MutableStateFlow(0)

    /** Something the page shows is another. */
    val changes: Flow<Unit> get() = combine(combine(store.friends, invited, notice) { _, _, _ -> }, turns, profiles.activeProfileId, session.friendRequest, profiles.profiles) { _, _, _, _, _ -> }

    init {
        profiles.activeProfileId.drop(1).onEach { id ->
            session.announceName()
            held.filter { it.profileId == id }.forEach { held.remove(it); waiting.addLast(it) }
            joinAs?.let { card -> joinAs = null; if (card.profileId == id) join(card.invite) }
            turns.value++
        }.launchIn(scope)
        session.state.map { it.code }.distinctUntilChanged().onEach(::cancelInvitesNotFor).launchIn(scope)
        combine(visible, store.friends, profiles.profiles) { seen, all, list -> if (seen) all.keys.intersect(list.map { it.id }.toSet()) else emptySet() }
            .distinctUntilChanged()
            .onEach { ids ->
                inboxes = ids.mapNotNull { id -> store.identity(id, create = false)?.let { PartyInvites.inboxTag(it.publicKeyHex) to (id to it) } }.toMap()
                inbox.listen(inboxes.keys, ::onInviteEvent)
                if (inboxes.isEmpty()) ticking?.cancel() else if (ticking?.isActive != true) ticking = scope.launch { tick() }
            }.launchIn(scope)
    }

    /** Once a second, as long as an invite can come in. */
    private var ticking: Job? = null
    private suspend fun tick() {
        var ticks = 0
        while (true) {
            delay(1000)
            inbox.tick()
            dropOldInvites()
            if (++ticks % 30 == 0) noteTogether()
        }
    }

    fun setVisible(now: Boolean) { visible.value = now }

    /** Sends the friend an invite to this TV's party, starting one first when there is none. It waits on the relays for two hours. */
    suspend fun invite(key: String) {
        if (store.friend(here, key) == null) return
        val by = here
        val me = store.identity(by, create = true) ?: return
        val code = session.state.value.takeIf { it.isActive }?.code ?: party.start()
        val media = session.partyMedia ?: session.attachedMedia
        val mine = look()
        val invite = PartyInvite(
            id = "", from = me.publicKeyHex, name = mine.name,
            host = session.state.value.members.firstOrNull { it.isHost }?.name?.ifBlank { null } ?: mine.name,
            code = code, roomKey = session.roomKey, hostId = session.hostMemberId,
            title = media?.title?.ifBlank { null }, poster = PartyInvites.cleanImage(media?.poster),
            watching = session.state.value.members.size.coerceAtLeast(1),
            avatarUrl = PartyInvites.cleanImage(mine.avatarUrl), colour = PartyInvites.cleanColour(mine.colour), sentAt = 0L
        )
        invited.value = invited.value + (key to code)
        invitedBy[key] = by
        val event = PartyInvites.seal(me, key, invite, nowSeconds()) ?: return
        inbox.publish(event) { accepted ->
            if (accepted == 0 && invited.value[key] == code) {
                invited.value = invited.value - key
                invitedBy.remove(key)
            }
        }
    }

    fun cancel(key: String) {
        val code = invited.value[key] ?: return
        invited.value = invited.value - key
        sendCancel(key, code)
    }

    private fun cancelInvitesNotFor(code: String?) = invited.value.filterValues { it != code }.keys.forEach(::cancel)

    private fun sendCancel(key: String, code: String) {
        val me = store.identity(invitedBy.remove(key) ?: here, create = false) ?: return
        PartyInvites.sealCancel(me, key, code, nowSeconds())?.let { inbox.publish(it) {} }
    }

    private fun locked(card: InviteCard) = card.profileId != here && hasPin(card.profileId)

    /** Joins; or gives back the profile the page has to open first, after which it joins by itself. */
    fun joinInvite(): Int? {
        val card = waiting.firstOrNull() ?: return null
        if (locked(card)) {
            held += waiting.removeFirst()
            turns.value++
            return null
        }
        waiting.clear()
        turns.value++
        if (card.profileId == here) return null.also { join(card.invite) }
        joinAs = card
        return card.profileId
    }

    private fun join(invite: PartyInvite) { scope.launch { party.join(invite.code, invite.roomKey, invite.hostId) } }

    fun dismissInvite() {
        waiting.removeFirstOrNull()
        turns.value++
    }

    fun remove(key: String) {
        cancel(key)
        val gone = { card: InviteCard -> card.invite.from == key && card.profileId == here }
        waiting.removeAll(gone)
        held.removeAll(gone)
        store.remove(here, key)
        turns.value++
    }

    fun noticeSeen() { notice.value = null }

    /** An invite that waited longer than two hours is for a party that is probably over. */
    private fun dropOldInvites() {
        val oldest = nowSeconds() - PartyInvites.LIFETIME_SECONDS
        held.removeAll { it.invite.sentAt < oldest }
        if (waiting.removeAll { it.invite.sentAt < oldest }) turns.value++
    }

    fun added(request: PartyFriendRequest) {
        val now = jvm.System.currentTimeMillis()
        val known = store.friend(here, request.key)
        store.put(
            here,
            PartyFriend(
                key = request.key, name = request.name.ifBlank { known?.name.orEmpty() }, avatarUrl = request.avatarUrl, colour = request.colour,
                addedAt = known?.addedAt ?: now, lastTogetherAt = now, lastTitle = titleToRemember() ?: known?.lastTitle
            )
        )
        if (known == null) notice.value = FriendNotice(request.name, now)
    }

    private fun titleToRemember() = (session.partyMedia ?: session.attachedMedia)?.title?.takeUnless { it.isBlank() || look().leavesNothing }

    private fun onInviteEvent(event: NostrEvent) {
        val (profileId, me) = event.tags.firstNotNullOfOrNull { tag -> if (tag.size >= 2 && tag[0] == Nostr.ROOM_TAG) inboxes[tag[1]] else null } ?: return
        val now = nowSeconds()
        val opened = PartyInvites.open(event, me, { store.friend(profileId, it) != null }, now) ?: return
        if (seen.containsKey(opened.id)) return
        seen[opened.id] = opened.sentAt
        seen.entries.filter { now - it.value > PartyInvites.LIFETIME_SECONDS * 2 }.forEach { seen.remove(it.key) }
        val cancelKey = "cancel:${opened.from}:${opened.code}"
        if (opened.cancelled) {
            seen[cancelKey] = opened.sentAt
            store.saveSeenInvites(seen)
            val gone = { card: InviteCard -> card.invite.from == opened.from && card.invite.code == opened.code }
            waiting.removeAll(gone)
            held.removeAll(gone)
            turns.value++
            return
        }
        store.saveSeenInvites(seen)
        if ((seen[cancelKey] ?: Long.MIN_VALUE) > opened.sentAt) return
        if (session.state.value.let { it.isActive && it.code == opened.code }) return
        store.update(profileId, opened.from) {
            it.copy(name = opened.name.ifBlank { it.name }, avatarUrl = opened.avatarUrl ?: it.avatarUrl, colour = opened.colour ?: it.colour)
        }
        val shown = waiting.firstOrNull()
        waiting.removeAll { it !== shown && it.invite.from == opened.from && it.invite.sentAt <= opened.sentAt }
        waiting.addLast(InviteCard(opened, profileId))
        turns.value++
    }

    /** Friends in the room get the date and the title as their "last together". */
    private fun noteTogether() {
        val current = session.state.value
        if (current.status != PartyStatus.ACTIVE || look().leavesNothing) return
        val title = titleToRemember()
        val now = jvm.System.currentTimeMillis()
        current.members.filter { !it.isSelf && it.friendKey != null }.forEach { member ->
            store.update(here, member.friendKey!!) { friend ->
                friend.copy(
                    name = member.name.ifBlank { friend.name }, avatarUrl = member.avatarUrl ?: friend.avatarUrl, colour = member.colour ?: friend.colour,
                    lastTogetherAt = if (now - friend.lastTogetherAt > 600_000 || title != friend.lastTitle) now else friend.lastTogetherAt,
                    lastTitle = title ?: friend.lastTitle
                )
            }
        }
    }

    /** { friends, invited, invite, request, added, mayAdd, any } for the page. */
    fun out(): dynamic {
        val out = js("({})")
        out.any = store.friends.value.isNotEmpty()
        out.friends = store.friendsOf(here).map { friend ->
            face(friend.name, friend.avatarUrl, friend.colour) {
                it.key = friend.key
                it.lastTogetherAt = friend.lastTogetherAt.toDouble()
                it.lastTitle = friend.lastTitle
            }
        }.toTypedArray()
        out.invited = invited.value.keys.toTypedArray()
        out.mayAdd = mayAdd()
        out.request = session.friendRequest.value?.let { ask -> face(ask.name, ask.avatarUrl, ask.colour) { it.id = ask.memberId } }
        out.added = notice.value?.let { face(it.name, null, null) { one -> one.at = it.at.toDouble() } }
        out.invite = waiting.firstOrNull()?.let { card ->
            val invite = card.invite
            face(invite.name, invite.avatarUrl, invite.colour) {
                it.id = invite.id
                it.host = invite.host
                it.title = invite.title
                it.watching = invite.watching
                it.profile = if (card.profileId == here) null else profiles.profiles.value.firstOrNull { one -> one.id == card.profileId }?.name.orEmpty()
                it.locked = locked(card)
            }
        }
        return out
    }

    private fun face(name: String, avatarUrl: String?, colour: String?, more: (dynamic) -> Unit): dynamic {
        val out = js("({})")
        more(out)
        out.name = name
        out.avatar = PartyAvatars.imageUri(avatarUrl)
        out.colour = colour
        return out
    }

    private fun nowSeconds() = jvm.System.currentTimeMillis() / 1000
}

/** What the others see of the profile in use; [leavesNothing] while it watches privately. */
class PartyLook(val name: String, val colour: String?, val avatarUrl: String?, val leavesNothing: Boolean)
