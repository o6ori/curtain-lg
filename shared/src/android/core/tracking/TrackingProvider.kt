package com.nuvio.tv.core.tracking

import jvm.*

enum class TrackingProviderId(val storageId: String) {
    TRAKT("trakt"),
    SIMKL("simkl"),
    MDBLIST("mdblist"),
    FLOPPY("floppy"),
    WETRAKR("wetrakr"),
    ANILIST("anilist");

    companion object {
        fun fromStorage(value: String?): TrackingProviderId? {
            val normalized = value?.trim() ?: return null
            return entries.firstOrNull { provider ->
                provider.storageId.equals(normalized, ignoreCase = true) ||
                    provider.name.equals(normalized, ignoreCase = true)
            }
        }
    }
}
