package com.nuvio.tv.data.local

import com.nuvio.tv.core.profile.LocalProfilePins
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow

/** Which profiles have a PIN. PINs never leave the TV, so this only looks at the ones kept here. */
class ProfileLockStateDataStore(private val pins: LocalProfilePins) {
    private val states = MutableStateFlow(read())
    val pinEnabled: Flow<Map<Int, Boolean>> = states
    val now: Map<Int, Boolean> get() = states.value

    fun readAgain() { states.value = read() }
    private fun read() = (1..MOST_PROFILES).associateWith(pins::isSet)

    private companion object {
        const val MOST_PROFILES = 6
    }
}
