package com.nuvio.tv.core.aitranslate

import android.content.Context
import com.nuvio.tv.core.profile.ProfileManager
import java.time.LocalDate

interface TranslateMeter {
    fun tryReserve(microUsd: Long): Boolean
    fun add(microUsd: Long)
}

internal fun withinLimit(spentMicroUsd: Long, nextMicroUsd: Long, limitCents: Int?): Boolean =
    limitCents == null || spentMicroUsd + nextMicroUsd <= limitCents * 10_000L

/** LG translates no subtitles; of the Fire TV app's service only the daily limit on what AI may cost is here. */
class AiSubtitleService(context: Context, private val profiles: ProfileManager) {
    private val prefs = context.getSharedPreferences("ai_spend", Context.MODE_PRIVATE)
    private val lock = Any()

    var dailyLimitCents: Int?
        get() = limitCentsFor(profiles.activeProfileId.value)
        set(value) { prefs.edit().putInt("p${profiles.activeProfileId.value}_limit_cents", value ?: -1).apply() }

    fun spentTodayMicroUsd(): Long = meter.spentToday()

    fun forgetProfile(id: Int) = prefs.edit().remove("p${id}_limit_cents").remove("p${id}_meter_day").remove("p${id}_meter_micro").apply()

    private fun limitCentsFor(id: Int): Int? = prefs.getInt("p${id}_limit_cents", DEFAULT_LIMIT_CENTS).takeIf { it >= 0 }

    /** A meter stays with the profile that asked, so what a question costs is counted there. */
    val meter: SpendMeter get() {
        val id = profiles.activeProfileId.value
        return SpendMeter(object : SpendStore {
            override fun read(): Pair<String?, Long> = prefs.getString("p${id}_meter_day", null) to prefs.getLong("p${id}_meter_micro", 0L)
            override fun write(day: String, microUsd: Long) {
                prefs.edit().putString("p${id}_meter_day", day).putLong("p${id}_meter_micro", microUsd).apply()
            }
            override fun limitCents(): Int? = limitCentsFor(id)
        }, lock) { LocalDate.now().toString() }
    }

    companion object {
        const val DEFAULT_LIMIT_CENTS = 100
        val LIMIT_CHOICES_CENTS: List<Int?> = listOf(25, 50, 100, 200, 500, 1000, 2000, null)
    }
}
