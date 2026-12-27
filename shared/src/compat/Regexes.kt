package java.util.regex

/** The engine's own expressions behind Java's names. A pattern the engine does not take is refused as Java refuses one. */
class Pattern private constructor(private val source: String, private val options: Set<RegexOption>) {
    internal val regex: Regex = try {
        jvm.Regex(source, options)
    } catch (problem: Throwable) {
        throw PatternSyntaxException(problem.message.orEmpty(), source, -1)
    }

    fun matcher(text: CharSequence): Matcher = Matcher(this, text.toString())
    fun pattern(): String = source

    companion object {
        const val CASE_INSENSITIVE = 2
        const val MULTILINE = 8
        const val DOTALL = 32
        const val UNICODE_CASE = 64

        fun compile(source: String, flags: Int = 0): Pattern = Pattern(source, buildSet {
            if (flags and CASE_INSENSITIVE != 0) add(RegexOption.IGNORE_CASE)
            if (flags and MULTILINE != 0) add(RegexOption.MULTILINE)
        })

        fun quote(text: String): String = Regex.escape(text)
    }
}

class PatternSyntaxException(description: String, val pattern: String, val index: Int) : IllegalArgumentException(description)

class Matcher internal constructor(private val pattern: Pattern, private var text: String) {
    private var found: MatchResult? = null
    private var at = 0

    fun find(): Boolean {
        if (at > text.length) return false
        found = pattern.regex.find(text, at)
        found?.let { at = if (it.range.isEmpty()) it.range.first + 1 else it.range.last + 1 }
        return found != null
    }
    fun matches(): Boolean { found = pattern.regex.matchEntire(text); return found != null }
    fun reset(other: CharSequence): Matcher {
        text = other.toString()
        found = null
        at = 0
        return this
    }
    fun replaceFirst(by: String): String = pattern.regex.replaceFirst(text, by)
    fun replaceAll(by: String): String = pattern.regex.replace(text, by)
    fun group(index: Int = 0): String? = found!!.groups[index]?.value
    fun groupCount(): Int = found!!.groups.size - 1
    fun start(): Int = found!!.range.first
    fun end(): Int = found!!.range.last + 1
}
