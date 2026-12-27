package com.nuvio.tv.core.sync

/** From ProfileSyncService.kt, the rest of which talks to the account. */
sealed class SetProfilePinResult {
    object Success : SetProfilePinResult()
    object CurrentPinRequired : SetProfilePinResult()
}
