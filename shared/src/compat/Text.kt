package java.text

class Normalizer {
    enum class Form { NFC, NFD, NFKC, NFKD }

    companion object {
        fun normalize(text: CharSequence, form: Form): String = text.toString().asDynamic().normalize(form.name) as String
    }
}

/** The two shapes the shared code asks for: a day or a time of day. */
class SimpleDateFormat(private val pattern: String, locale: java.util.Locale? = null) {
    init { require(pattern == "yyyy-MM-dd" || pattern == "HH:mm:ss") { pattern } }

    fun format(date: java.util.Date): String =
        if (pattern == "HH:mm:ss") (kotlin.js.Date(date.time.toDouble()).asDynamic().toTimeString() as String).take(8)
        else java.time.Instant.ofEpochMilli(date.time).atZone(java.time.ZoneId.systemDefault()).toLocalDate().toString()
}
