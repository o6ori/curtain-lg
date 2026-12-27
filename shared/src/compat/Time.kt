@file:Suppress("unused")

/** The part of Java's calendar the shared code uses. Days are counted since 1970 as Java counts them. */
package java.time

import java.time.temporal.ChronoUnit
import java.time.temporal.TemporalAdjuster
import kotlin.js.Date as JsDate

class DateTimeException(message: String) : RuntimeException(message)

enum class DayOfWeek {
    MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY;

    val value: Int get() = ordinal + 1
}

class LocalDate private constructor(val year: Int, val monthValue: Int, val dayOfMonth: Int) : Comparable<LocalDate> {
    val dayOfWeek: DayOfWeek get() = DayOfWeek.entries[(toEpochDay() + 3).mod(7L).toInt()]
    val dayOfYear: Int get() = (toEpochDay() - of(year, 1, 1).toEpochDay()).toInt() + 1

    fun toEpochDay(): Long {
        val y = (if (monthValue <= 2) year - 1 else year).toLong()
        val era = y.floorDiv(400L)
        val ofEra = y - era * 400
        val ofYear = (153 * (monthValue + if (monthValue > 2) -3 else 9) + 2) / 5 + dayOfMonth - 1
        return era * 146_097 + ofEra * 365 + ofEra / 4 - ofEra / 100 + ofYear - 719_468
    }

    fun plusDays(days: Long): LocalDate = ofEpochDay(toEpochDay() + days)
    fun plusDays(days: Int): LocalDate = plusDays(days.toLong())
    fun minusDays(days: Long): LocalDate = plusDays(-days)
    fun minusDays(days: Int): LocalDate = plusDays(-days.toLong())
    fun plusWeeks(weeks: Long): LocalDate = plusDays(weeks * 7)
    fun minusWeeks(weeks: Long): LocalDate = plusDays(-weeks * 7)
    fun plusMonths(months: Long): LocalDate {
        val all = year * 12L + monthValue - 1 + months
        val y = all.floorDiv(12L).toInt()
        val m = all.mod(12L).toInt() + 1
        return LocalDate(y, m, minOf(dayOfMonth, lengthOfMonth(y, m)))
    }
    fun minusMonths(months: Long): LocalDate = plusMonths(-months)
    fun plusYears(years: Long): LocalDate = plusMonths(years * 12)
    fun minusYears(years: Long): LocalDate = plusMonths(-years * 12)
    fun withDayOfMonth(day: Int): LocalDate = of(year, monthValue, day)
    fun with(adjuster: TemporalAdjuster): LocalDate = adjuster.adjust(this)
    fun isBefore(other: LocalDate): Boolean = this < other
    fun isAfter(other: LocalDate): Boolean = this > other
    fun isEqual(other: LocalDate): Boolean = this == other
    fun atStartOfDay(): LocalDateTime = LocalDateTime(this, LocalTime(0, 0))
    fun atStartOfDay(zone: ZoneId): ZonedDateTime = atStartOfDay().atZone(zone)
    fun atTime(hour: Int, minute: Int): LocalDateTime = LocalDateTime(this, LocalTime(hour, minute))

    override fun compareTo(other: LocalDate): Int = toEpochDay().compareTo(other.toEpochDay())
    override fun equals(other: Any?): Boolean = other is LocalDate && other.year == year && other.monthValue == monthValue && other.dayOfMonth == dayOfMonth
    override fun hashCode(): Int = year * 416 + monthValue * 32 + dayOfMonth
    override fun toString(): String = "${year.toString().padStart(4, '0')}-${two(monthValue)}-${two(dayOfMonth)}"

    companion object {
        private val SHAPE = Regex("(\\d{4})-(\\d{2})-(\\d{2})")

        fun now(): LocalDate = now(Clock.systemDefaultZone())
        fun now(zone: ZoneId): LocalDate = now(Clock.system(zone))
        fun now(clock: Clock): LocalDate = clock.instant().atZone(clock.zone).toLocalDate()

        fun of(year: Int, month: Int, day: Int): LocalDate {
            if (month !in 1..12 || day !in 1..lengthOfMonth(year, month)) throw DateTimeException("$year-$month-$day")
            return LocalDate(year, month, day)
        }

        fun ofEpochDay(days: Long): LocalDate {
            val z = days + 719_468
            val era = z.floorDiv(146_097L)
            val ofEra = z - era * 146_097
            val yearOfEra = (ofEra - ofEra / 1_460 + ofEra / 36_524 - ofEra / 146_096) / 365
            val ofYear = ofEra - (365 * yearOfEra + yearOfEra / 4 - yearOfEra / 100)
            val mp = (5 * ofYear + 2) / 153
            val month = (if (mp < 10) mp + 3 else mp - 9).toInt()
            val year = (yearOfEra + era * 400 + if (month <= 2) 1 else 0).toInt()
            return LocalDate(year, month, (ofYear - (153 * mp + 2) / 5 + 1).toInt())
        }

        fun parse(text: CharSequence): LocalDate {
            val (y, m, d) = SHAPE.matchEntire(text)?.destructured ?: throw DateTimeException("Not a day: $text")
            return of(y.toInt(), m.toInt(), d.toInt())
        }

        private fun lengthOfMonth(year: Int, month: Int): Int = when (month) {
            2 -> if (year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)) 29 else 28
            4, 6, 9, 11 -> 30
            else -> 31
        }
    }
}

class LocalTime(val hour: Int, val minute: Int, val second: Int = 0, val nano: Int = 0) : Comparable<LocalTime> {
    internal val millisOfDay: Long get() = ((hour * 60L + minute) * 60 + second) * 1_000 + nano / 1_000_000

    override fun compareTo(other: LocalTime): Int = compareValuesBy(this, other, { it.hour }, { it.minute }, { it.second }, { it.nano })
    override fun equals(other: Any?): Boolean = other is LocalTime && compareTo(other) == 0
    override fun hashCode(): Int = (hour * 60 + minute) * 60 + second + nano
    override fun toString(): String = "${two(hour)}:${two(minute)}" +
        (if (second == 0 && nano == 0) "" else ":${two(second)}") + if (nano == 0) "" else "." + nano.toString().padStart(9, '0').trimEnd('0').let { it.padEnd((it.length + 2) / 3 * 3, '0') }

    companion object {
        private val SHAPE = Regex("(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,9}))?)?")

        fun of(hour: Int, minute: Int): LocalTime = LocalTime(hour, minute)
        fun parse(text: CharSequence): LocalTime {
            val (h, m, s, part) = SHAPE.matchEntire(text)?.destructured ?: throw DateTimeException("Not a time: $text")
            if (h.toInt() > 23 || m.toInt() > 59 || (s.ifEmpty { "0" }).toInt() > 59) throw DateTimeException("Not a time: $text")
            return LocalTime(h.toInt(), m.toInt(), s.ifEmpty { "0" }.toInt(), part.padEnd(9, '0').toInt())
        }
        internal fun ofMillis(millis: Long, nano: Int): LocalTime =
            LocalTime((millis / 3_600_000).toInt(), (millis / 60_000 % 60).toInt(), (millis / 1_000 % 60).toInt(), nano)
    }
}

class LocalDateTime(private val date: LocalDate, private val time: LocalTime) : Comparable<LocalDateTime> {
    val year: Int get() = date.year
    val hour: Int get() = time.hour
    val minute: Int get() = time.minute
    internal val utcMillis: Long get() = date.toEpochDay() * DAY_MS + time.millisOfDay

    fun toLocalDate(): LocalDate = date
    fun toLocalTime(): LocalTime = time
    fun atZone(zone: ZoneId): ZonedDateTime = ZonedDateTime(this, zone.offsetFor(this), zone)

    override fun compareTo(other: LocalDateTime): Int = compareValuesBy(this, other, { it.date }, { it.time })
    override fun equals(other: Any?): Boolean = other is LocalDateTime && other.date == date && other.time == time
    override fun hashCode(): Int = date.hashCode() * 31 + time.hashCode()
    override fun toString(): String = "${date}T$time"

    companion object {
        fun now(): LocalDateTime = Instant.now().atZone(ZoneId.systemDefault()).toLocalDateTime()
        fun parse(text: CharSequence): LocalDateTime {
            val at = text.indexOf('T', ignoreCase = true)
            if (at < 0) throw DateTimeException("Not a day and time: $text")
            return LocalDateTime(LocalDate.parse(text.substring(0, at)), LocalTime.parse(text.substring(at + 1)))
        }
    }
}

class Instant private constructor(private val millis: Long, private val nano: Int) : Comparable<Instant> {
    val epochSecond: Long get() = millis.floorDiv(1_000L)

    fun toEpochMilli(): Long = millis
    fun atZone(zone: ZoneId): ZonedDateTime {
        val offset = zone.offsetAt(millis)
        val local = millis + offset.totalSeconds * 1_000L
        return ZonedDateTime(LocalDateTime(LocalDate.ofEpochDay(local.floorDiv(DAY_MS)), LocalTime.ofMillis(local.mod(DAY_MS), nano)), offset, zone)
    }
    fun isAfter(other: Instant): Boolean = this > other
    fun isBefore(other: Instant): Boolean = this < other
    fun plus(count: Long, unit: ChronoUnit): Instant = Instant(millis + count * unit.millis, nano)
    fun plusMillis(count: Long): Instant = ofEpochMilli(millis + count)
    fun plusSeconds(count: Long): Instant = Instant(millis + count * 1_000, nano)
    fun minusSeconds(count: Long): Instant = plusSeconds(-count)
    fun minusMillis(count: Long): Instant = plusMillis(-count)

    override fun compareTo(other: Instant): Int = compareValuesBy(this, other, { it.millis }, { it.nano })
    override fun equals(other: Any?): Boolean = other is Instant && other.millis == millis && other.nano == nano
    override fun hashCode(): Int = millis.hashCode() + nano
    override fun toString(): String = atZone(ZoneOffset.UTC).let { at ->
        val text = at.toLocalDateTime().toString()
        (if (text.length == 16) "$text:00" else text) + "Z"
    }

    companion object {
        val MAX = Instant(8_640_000_000_000_000L, 999_999_999)
        val MIN = Instant(-8_640_000_000_000_000L, 0)

        fun now(): Instant = ofEpochMilli(JsDate.now().toLong())
        fun ofEpochMilli(millis: Long): Instant = Instant(millis, (millis.mod(1_000L) * 1_000_000).toInt())
        fun ofEpochSecond(seconds: Long): Instant = Instant(seconds * 1_000, 0)
        fun parse(text: CharSequence): Instant {
            if (!text.endsWith('Z', ignoreCase = true)) return OffsetDateTime.parse(text).toInstant()
            return LocalDateTime.parse(text.dropLast(1)).atZone(ZoneOffset.UTC).toInstant()
        }
        internal fun of(millis: Long, nano: Int) = Instant(millis, nano)
    }
}

open class ZoneId internal constructor(val id: String) {
    /** The zone's distance from UTC at a moment. The TV's own zone comes from its clock, others from the engine's list. */
    internal open fun offsetAt(millis: Long): ZoneOffset {
        if (id == SYSTEM) return ZoneOffset.ofTotalSeconds(-JsDate(millis.toDouble()).getTimezoneOffset().toInt() * 60)
        val text = formatter(id).format(JsDate(millis.toDouble())) as String
        val (m, d, y, h, min, s) = Regex("(\\d+)/(\\d+)/(\\d+), (\\d+):(\\d+):(\\d+)").find(text)!!.destructured
        val local = LocalDateTime(LocalDate.of(y.toInt(), m.toInt(), d.toInt()), LocalTime(h.toInt() % 24, min.toInt(), s.toInt()))
        return ZoneOffset.ofTotalSeconds(((local.utcMillis - millis.floorDiv(1_000L) * 1_000) / 1_000).toInt())
    }

    internal open fun offsetFor(local: LocalDateTime): ZoneOffset {
        val guess = offsetAt(local.utcMillis - offsetAt(local.utcMillis).totalSeconds * 1_000L)
        val sure = offsetAt(local.utcMillis - guess.totalSeconds * 1_000L)
        return if (sure.totalSeconds == guess.totalSeconds) guess else ZoneOffset.ofTotalSeconds(minOf(sure.totalSeconds, guess.totalSeconds))
    }

    override fun equals(other: Any?): Boolean = other is ZoneId && other.id == id
    override fun hashCode(): Int = id.hashCode()
    override fun toString(): String = id

    companion object {
        private const val SYSTEM = "SYSTEM"
        private val system = ZoneId(SYSTEM)
        private val formatters = HashMap<String, dynamic>()

        fun systemDefault(): ZoneId = system
        fun of(id: String): ZoneId = if (id == "Z" || id == "UTC") ZoneOffset.UTC else ZoneId(id).also {
            try { formatter(id) } catch (_: Throwable) { throw DateTimeException("Unknown zone $id") }
        }
        private fun formatter(id: String): dynamic = formatters.getOrPut(id) {
            js("new Intl.DateTimeFormat('en-US', { timeZone: id, hour12: false, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })")
        }
    }
}

class ZoneOffset private constructor(val totalSeconds: Int) : ZoneId(name(totalSeconds)) {
    override fun offsetAt(millis: Long): ZoneOffset = this
    override fun offsetFor(local: LocalDateTime): ZoneOffset = this

    companion object {
        val UTC = ZoneOffset(0)
        private val SHAPE = Regex("([+-])(\\d{2})(?::?(\\d{2}))?(?::?(\\d{2}))?")

        fun ofTotalSeconds(seconds: Int): ZoneOffset = if (seconds == 0) UTC else ZoneOffset(seconds)
        fun ofHours(hours: Int): ZoneOffset = ofTotalSeconds(hours * 3_600)
        internal fun parse(text: String): ZoneOffset {
            if (text.equals("Z", ignoreCase = true)) return UTC
            val (sign, h, m, s) = SHAPE.matchEntire(text)?.destructured ?: throw DateTimeException("Not an offset: $text")
            val seconds = h.toInt() * 3_600 + m.ifEmpty { "0" }.toInt() * 60 + s.ifEmpty { "0" }.toInt()
            return ofTotalSeconds(if (sign == "-") -seconds else seconds)
        }
        private fun name(seconds: Int): String = if (seconds == 0) "Z" else {
            val all = if (seconds < 0) -seconds else seconds
            (if (seconds < 0) "-" else "+") + two(all / 3_600) + ":" + two(all / 60 % 60)
        }
    }
}

class ZonedDateTime internal constructor(private val local: LocalDateTime, val offset: ZoneOffset, val zone: ZoneId) {
    val hour: Int get() = local.hour
    val minute: Int get() = local.minute

    fun toInstant(): Instant = Instant.of(local.utcMillis - offset.totalSeconds * 1_000L, local.toLocalTime().nano)
    fun toLocalDate(): LocalDate = local.toLocalDate()
    fun toLocalTime(): LocalTime = local.toLocalTime()
    fun toLocalDateTime(): LocalDateTime = local
    fun toEpochSecond(): Long = toInstant().epochSecond

    companion object {
        fun now(): ZonedDateTime = Instant.now().atZone(ZoneId.systemDefault())
        fun parse(text: CharSequence): ZonedDateTime {
            val plain = text.toString()
            val named = plain.indexOf('[')
            val at = OffsetDateTime.parse(if (named < 0) plain else plain.substring(0, named))
            return if (named < 0) at.toZonedDateTime() else at.toInstant().atZone(ZoneId.of(plain.substring(named + 1).removeSuffix("]")))
        }
    }
}

class OffsetDateTime private constructor(private val local: LocalDateTime, val offset: ZoneOffset) {
    fun toInstant(): Instant = toZonedDateTime().toInstant()
    fun toZonedDateTime(): ZonedDateTime = ZonedDateTime(local, offset, offset)
    fun toLocalDate(): LocalDate = local.toLocalDate()

    companion object {
        private val SHAPE = Regex("(.+T[\\d:.]+?)(Z|z|[+-]\\d{2}(?::\\d{2}){0,2})")

        fun parse(text: CharSequence): OffsetDateTime {
            val (local, offset) = SHAPE.matchEntire(text)?.destructured ?: throw DateTimeException("No offset: $text")
            return OffsetDateTime(LocalDateTime.parse(local), ZoneOffset.parse(offset))
        }
    }
}

abstract class Clock {
    abstract val zone: ZoneId
    abstract fun instant(): Instant
    fun millis(): Long = instant().toEpochMilli()

    companion object {
        fun systemDefaultZone(): Clock = system(ZoneId.systemDefault())
        fun systemUTC(): Clock = system(ZoneOffset.UTC)
        fun system(at: ZoneId): Clock = object : Clock() {
            override val zone = at
            override fun instant() = Instant.now()
        }
        fun fixed(moment: Instant, at: ZoneId): Clock = object : Clock() {
            override val zone = at
            override fun instant() = moment
        }
    }
}

private const val DAY_MS = 86_400_000L
private fun two(value: Int): String = value.toString().padStart(2, '0')
