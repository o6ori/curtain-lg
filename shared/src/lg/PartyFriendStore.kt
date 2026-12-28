package lg

import android.content.Context
import com.nuvio.tv.core.party.*
import com.nuvio.tv.core.secret.SecretBox
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/** Each profile's friends and friend key, on this TV only (the Fire TV app's PartyFriendStore, which keeps the key in its chip). */
class PartyFriendStore(context: Context) {
    private val preferences = context.getSharedPreferences("watch_party_friends", Context.MODE_PRIVATE)
    private val identities = HashMap<Int, PartyIdentity?>()
    private val all = MutableStateFlow(
        preferences.all.keys.mapNotNull { it.takeIf { name -> name.startsWith(FRIENDS) }?.removePrefix(FRIENDS)?.toIntOrNull() }
            .associateWith { PartyFriendCodec.sorted(PartyFriendCodec.decode(preferences.getString(FRIENDS + it, null))) }
            .filterValues { it.isNotEmpty() }
    )

    /** Friends of every profile that has any, most recent first. */
    val friends: StateFlow<Map<Int, List<PartyFriend>>> = all

    fun friendsOf(profileId: Int): List<PartyFriend> = all.value[profileId].orEmpty()
    fun friend(profileId: Int, key: String): PartyFriend? = friendsOf(profileId).firstOrNull { it.key == key }

    /** The profile's key pair if one was made before; [create] makes and keeps one the first time. */
    fun identity(profileId: Int, create: Boolean): PartyIdentity? {
        val kept = identities.getOrPut(profileId) {
            preferences.getString(SECRET + profileId, null)?.let { stored ->
                runCatching { PartyCrypto.unhex(SecretBox.device.open(stored))!!.let { PartyIdentity(it, PartyCrypto.hex(Bip340.publicKey(it))) } }.getOrNull()
            }
        }
        if (kept != null || !create) return kept
        return PartyIdentity.random().also {
            preferences.edit().putString(SECRET + profileId, SecretBox.device.seal(PartyCrypto.hex(it.secretKey))).apply()
            identities[profileId] = it
        }
    }

    fun put(profileId: Int, friend: PartyFriend) = save(profileId, friendsOf(profileId).filterNot { it.key == friend.key } + friend)

    fun update(profileId: Int, key: String, change: (PartyFriend) -> PartyFriend) {
        val current = friend(profileId, key) ?: return
        val changed = change(current)
        if (changed != current) put(profileId, changed)
    }

    fun remove(profileId: Int, key: String) = save(profileId, friendsOf(profileId).filterNot { it.key == key })

    /** Forgets everything of a profile that was deleted, so a new profile in its place starts empty. */
    fun forgetProfile(profileId: Int) {
        if (!preferences.contains(FRIENDS + profileId) && !preferences.contains(SECRET + profileId)) return
        preferences.edit().remove(FRIENDS + profileId).remove(SECRET + profileId).apply()
        identities.remove(profileId)
        all.value = all.value - profileId
    }

    /** Invites already shown, so a restart does not show them again. */
    fun seenInvites(): MutableMap<String, Long> =
        preferences.getString(SEEN, null).orEmpty().split('\n').mapNotNull { line ->
            line.split(' ').takeIf { it.size == 2 }?.let { (id, at) -> at.toLongOrNull()?.let { id to it } }
        }.toMap(LinkedHashMap())

    fun saveSeenInvites(seen: Map<String, Long>) = preferences.edit().putString(SEEN, seen.entries.joinToString("\n") { "${it.key} ${it.value}" }).apply()

    private fun save(profileId: Int, list: List<PartyFriend>) {
        val sorted = PartyFriendCodec.sorted(list)
        all.value = (all.value + (profileId to sorted)).filterValues { it.isNotEmpty() }
        preferences.edit().apply {
            if (sorted.isEmpty()) remove(FRIENDS + profileId) else putString(FRIENDS + profileId, PartyFriendCodec.encode(sorted))
        }.apply()
    }

    private companion object {
        const val FRIENDS = "friends.p"
        const val SECRET = "identity.p"
        const val SEEN = "seen_invites"
    }
}
