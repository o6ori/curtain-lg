package com.nuvio.tv.core.ratinglimit

/** The one gate of the app. Asking before it is set fails, so a kids profile can't be let past quietly. */
object RatingLimits {
    lateinit var gate: RatingLimitGate
}
