package java.time.temporal

import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate

enum class ChronoUnit(internal val millis: Long) {
    SECONDS(1_000L), MINUTES(60_000L), HOURS(3_600_000L), DAYS(86_400_000L);

    fun between(from: LocalDate, to: LocalDate): Long = (to.toEpochDay() - from.toEpochDay()) * 86_400_000L / millis
    fun between(from: Instant, to: Instant): Long = (to.toEpochMilli() - from.toEpochMilli()) / millis
}

class TemporalAdjuster(internal val adjust: (LocalDate) -> LocalDate)

object TemporalAdjusters {
    fun previousOrSame(day: DayOfWeek): TemporalAdjuster = TemporalAdjuster { it.minusDays((it.dayOfWeek.ordinal - day.ordinal).mod(7)) }
    fun nextOrSame(day: DayOfWeek): TemporalAdjuster = TemporalAdjuster { it.plusDays((day.ordinal - it.dayOfWeek.ordinal).mod(7)) }
}
