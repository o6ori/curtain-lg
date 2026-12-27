package java.util

import kotlin.js.Date as JsDate

class Date(val time: Long = JsDate.now().toLong())

class UUID private constructor(private val text: String) {
    override fun toString(): String = text

    companion object {
        fun randomUUID(): UUID = UUID("xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".map { if (it == 'x') kotlin.random.Random.nextInt(16).toString(16) else it.toString() }.joinToString(""))
    }
}

/** The same numbers Java gives for a seed, so a day's picks fall the same way on both apps. */
class Random(seed: Long = JsDate.now().toLong()) {
    private var state = (seed xor MULTIPLIER) and MASK

    private fun next(bits: Int): Int {
        state = (state * MULTIPLIER + 0xBL) and MASK
        return (state ushr (48 - bits)).toInt()
    }

    fun nextInt(): Int = next(32)
    fun nextInt(bound: Int): Int {
        require(bound > 0)
        val mask = bound - 1
        var value = next(31)
        if (bound and mask == 0) return ((bound.toLong() * value) shr 31).toInt()
        var u = value
        while (true) {
            value = u % bound
            if (u - value + mask >= 0) return value
            u = next(31)
        }
    }
    fun nextLong(): Long = (next(32).toLong() shl 32) + next(32)
    fun nextDouble(): Double = ((next(26).toLong() shl 27) + next(27)) * (1.0 / (1L shl 53))
    fun nextBoolean(): Boolean = next(1) != 0

    private companion object {
        const val MULTIPLIER = 0x5DEECE66DL
        const val MASK = (1L shl 48) - 1
    }
}

class Locale(language: String, country: String = "", val script: String = "") {
    val language: String = language.lowercase()
    val country: String = country.uppercase()

    fun toLanguageTag(): String = when {
        language.isEmpty() -> "und" + if (country.isEmpty()) "" else "-$country"
        country.isEmpty() -> language
        else -> "$language-$country"
    }

    val displayLanguage: String get() = getDisplayLanguage(getDefault())
    val displayCountry: String get() = getDisplayCountry(getDefault())
    fun getDisplayLanguage(into: Locale): String = if (language.isEmpty()) "" else name(into, "language", language)
    val displayName: String get() = getDisplayName(getDefault())
    fun getDisplayName(into: Locale): String =
        getDisplayLanguage(into) + if (country.isEmpty()) "" else " (${getDisplayCountry(into)})"
    fun getDisplayCountry(into: Locale): String = if (country.isEmpty()) "" else name(into, "region", country)

    override fun equals(other: Any?): Boolean = other is Locale && other.language == language && other.country == country
    override fun hashCode(): Int = 31 * language.hashCode() + country.hashCode()
    override fun toString(): String = if (country.isEmpty()) language else "${language}_$country"

    companion object {
        val ROOT = Locale("")
        val US = Locale("en", "US")
        val GERMANY = Locale("de", "DE")
        val ENGLISH = Locale("en")
        private var now: Locale? = null

        fun getDefault(): Locale = now ?: forLanguageTag((js("typeof navigator !== 'undefined' && navigator.language || 'en-US'") as String)).also { now = it }
        fun setDefault(locale: Locale) { now = locale }
        fun forLanguageTag(tag: String): Locale {
            val parts = tag.split('-', '_')
            return Locale(parts[0].takeIf { it != "und" }.orEmpty(), parts.drop(1).firstOrNull { it.length == 2 || it.length == 3 && it.all(Char::isDigit) }.orEmpty(), parts.drop(1).firstOrNull { it.length == 4 }.orEmpty())
        }

        /** Names of languages and countries: engines before Chromium 81 have none of their own, lg.Names has them in English. */
        private fun name(into: Locale, kind: String, code: String): String =
            runCatching {
                val names = js("typeof Intl !== 'undefined' && Intl.DisplayNames ? Intl.DisplayNames : null") ?: return@runCatching null
                val tag = into.toLanguageTag()
                js("new names([tag, 'en'], { type: kind }).of(code)") as? String
            }.getOrNull()?.takeIf { it != code } ?: lg.Names.of(kind, code) ?: code
    }
}
