package com.nuvio.tv.core.tracking

import jvm.*


data class TrackingScrobbleFailure(
    val providerId: TrackingProviderId,
    val cause: Throwable
)

