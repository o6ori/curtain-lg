package com.nuvio.tv.core.profile

import com.nuvio.tv.domain.model.UserProfile
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

/** Which profile is watching. The page keeps the profiles and says when another one is picked. */
class ProfileManager {
    private val active = MutableStateFlow(1)
    val activeProfileId: StateFlow<Int> = active
    val profiles = MutableStateFlow(listOf(UserProfile(1, "", "")))
    private val picks = MutableStateFlow(0L)
    internal val profileSelectionRevision: StateFlow<Long> get() = picks
    fun pick(profileId: Int) {
        picks.value += 1
        active.value = profileId
    }
}
