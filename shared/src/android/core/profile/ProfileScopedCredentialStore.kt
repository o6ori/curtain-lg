package com.nuvio.tv.core.profile

import jvm.*

interface ProfileScopedCredentialStore {
    fun removeProfile(profileId: Int)
    fun clearAllProfiles()
}
