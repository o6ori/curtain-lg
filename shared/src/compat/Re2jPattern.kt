package com.google.re2j

private typealias Quick = java.util.regex.Pattern

typealias PatternSyntaxException = java.util.regex.PatternSyntaxException

/**
 * RE2 promises to be done in a time that grows with the text alone; the engine's own expressions are far quicker but can
 * hang on a repeat inside a repeat. So those go to RE2 (the re2js library) and all others to the engine.
 */
class Pattern private constructor(private val source: String, private val flags: Int) {
    private val quick = if (mayHang(source)) null else Quick.compile(source, flags)
    private val linear = if (quick != null) null else try {
        Linear.compile(source, (if (flags and CASE_INSENSITIVE != 0) 1 else 0) or (if (flags and DOTALL != 0) 2 else 0) or (if (flags and MULTILINE != 0) 4 else 0))
    } catch (problem: Throwable) {
        throw PatternSyntaxException(problem.message.orEmpty(), source, -1)
    }

    init {
        if (NOT_LINEAR.containsMatchIn(source)) throw PatternSyntaxException("Not supported", source, -1)
    }

    fun pattern(): String = source
    fun flags(): Int = flags
    fun matcher(text: CharSequence): Matcher = Matcher(text.toString()) { quick?.matcher(it) ?: linear!!.matcher(it) }

    companion object {
        const val CASE_INSENSITIVE = Quick.CASE_INSENSITIVE
        const val DOTALL = Quick.DOTALL
        const val MULTILINE = Quick.MULTILINE

        /** RE2 knows no looking around and no back references. */
        private val NOT_LINEAR = Regex("(?:^|[^\\\\])\\((?:\\?=|\\?!|\\?<=|\\?<!)|\\\\[1-9]")

        fun compile(source: String, flags: Int = 0): Pattern = Pattern(source, flags)
        fun quote(text: String): String = Quick.quote(text)

        /** A group with an endless repeat in it that is itself repeated, or two endless repeats of anything in a row. */
        internal fun mayHang(source: String): Boolean {
            val open = ArrayList<Boolean>()
            var inClass = false
            var at = 0
            while (at < source.length) {
                when (val c = source[at]) {
                    '\\' -> at += 1
                    '[' -> inClass = true
                    ']' -> inClass = false
                    '(' -> if (!inClass) open += false
                    ')' -> if (!inClass && open.isNotEmpty()) {
                        val repeats = open.removeAt(open.lastIndex)
                        val next = source.getOrNull(at + 1)
                        if (repeats && (next == '*' || next == '+' || next == '{')) return true
                        if (repeats && open.isNotEmpty()) open[open.lastIndex] = true
                    }
                    '*', '+' -> if (!inClass && open.isNotEmpty()) open[open.lastIndex] = true
                    '{' -> if (!inClass && open.isNotEmpty() && Regex("^\\{\\d+,\\}").containsMatchIn(source.substring(at))) open[open.lastIndex] = true
                    else -> c
                }
                at += 1
            }
            return false
        }
    }
}

class Matcher internal constructor(private var text: String, private val make: (String) -> dynamic) {
    private var on: dynamic = make(text)
    private val quick: java.util.regex.Matcher? get() = on as? java.util.regex.Matcher

    fun reset(other: CharSequence): Matcher {
        text = other.toString()
        val now = quick
        if (now != null) now.reset(text) else on = make(text)
        return this
    }
    fun find(): Boolean = quick?.find() ?: (on.find() as Boolean)
    fun matches(): Boolean = quick?.matches() ?: (on.matches() as Boolean)
    fun group(index: Int = 0): String? = if (quick != null) quick!!.group(index) else on.group(index) as? String
    fun groupCount(): Int = quick?.groupCount() ?: (on.groupCount() as Int)
    fun start(): Int = quick?.start() ?: (on.start() as Int)
    fun end(): Int = quick?.end() ?: (on.end() as Int)
    fun replaceFirst(by: String): String = quick?.replaceFirst(by) ?: (on.replaceFirst(by) as String)
    fun replaceAll(by: String): String = quick?.replaceAll(by) ?: (on.replaceAll(by) as String)
}
