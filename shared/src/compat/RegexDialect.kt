/** Expressions written for Java, turned into what the oldest supported engine (Chromium 68) reads the same way. */
package jvm

import kotlin.text.Regex as Engine
import kotlin.text.RegexOption

fun Regex(source: String): Engine = Regex(source, emptySet())
fun Regex(source: String, option: RegexOption): Engine = Regex(source, setOf(option))
fun Regex(source: String, options: Set<RegexOption>): Engine {
    val lead = LEAD.find(source)
    val body = if (lead == null) source else source.substring(lead.value.length)
    val asked = lead?.groupValues?.get(1).orEmpty()
    val all = buildSet {
        addAll(options)
        if ('i' in asked) add(RegexOption.IGNORE_CASE)
        if ('m' in asked) add(RegexOption.MULTILINE)
    }
    return Engine(forEngine(body), all)
}
fun String.toRegex(): Engine = Regex(this)
fun String.toRegex(option: RegexOption): Engine = Regex(this, option)
fun String.toRegex(options: Set<RegexOption>): Engine = Regex(this, options)

private val LEAD = Engine("^\\(\\?([imsu]+)\\)")

/** Signs that stay behind a backslash; any other is only allowed to stand alone. */
private const val NEEDS_ESCAPE = "^$\\.*+?()[]{}|/"

internal fun forEngine(source: String): String {
    val out = StringBuilder()
    var inClass = false
    var at = 0
    while (at < source.length) {
        val c = source[at]
        val next = source.getOrNull(at + 1)
        when {
            c == '\\' && next == 'Q' -> {
                val end = source.indexOf("\\E", at + 2).let { if (it < 0) source.length else it }
                source.substring(at + 2, end).forEach { if (it in NEEDS_ESCAPE) out.append('\\'); out.append(it) }
                at = end + 2
                continue
            }
            c == '\\' && next == 'z' -> { out.append("(?![\\s\\S])"); at += 2; continue }
            c == '\\' && next == 'Z' -> { out.append("(?=\\n?(?![\\s\\S]))"); at += 2; continue }
            c == '\\' && next == 'A' -> { out.append("(?<![\\s\\S])"); at += 2; continue }
            c == '\\' && next == 'h' -> { out.append(if (inClass) " \\t\\u00a0" else "[ \\t\\u00a0]"); at += 2; continue }
            c == '\\' && next == '-' && inClass -> { out.append("\\-"); at += 2; continue }
            c == '\\' && next != null && !next.isLetterOrDigit() && next !in NEEDS_ESCAPE -> { out.append(next); at += 2; continue }
            c == '\\' && next != null && next in "pPu" && source.getOrNull(at + 2) == '{' -> {
                val end = source.indexOf('}', at)
                out.append(source.substring(at, end + 1))
                at = end + 1
                continue
            }
            c == '\\' && next != null -> { out.append(c).append(next); at += 2; continue }
            c == '[' && inClass -> out.append("\\[")
            c == '[' -> {
                inClass = true
                out.append(c)
                // A bracket right at the start of a class stands for itself.
                if (next == ']') { out.append("\\]"); at += 1 } else if (next == '^' && source.getOrNull(at + 2) == ']') { out.append("^\\]"); at += 2 }
            }
            c == ']' && inClass -> { inClass = false; out.append(c) }
            c == ']' -> out.append("\\]")
            c == '}' && !inClass && !closesCount(out) -> out.append("\\}")
            c == '{' && !inClass && !opensCount(source, at) -> out.append("\\{")
            c == '+' && !inClass && at > 0 && isQuantifierEnd(source, at) -> Unit // "a++" keeps what it took; greedy finds the same or more
            else -> out.append(c)
        }
        at += 1
    }
    return out.toString()
}

private fun opensCount(source: String, at: Int): Boolean {
    var i = at + 1
    if (source.getOrNull(i)?.isDigit() != true) return false
    while (source.getOrNull(i)?.let { it.isDigit() || it == ',' } == true) i += 1
    return source.getOrNull(i) == '}'
}

private fun closesCount(out: StringBuilder): Boolean {
    var i = out.length - 1
    while (i >= 0 && (out[i].isDigit() || out[i] == ',')) i -= 1
    return i >= 0 && i < out.length - 1 && out[i] == '{' && (i == 0 || out[i - 1] != '\\')
}

private fun isQuantifierEnd(source: String, at: Int): Boolean {
    val before = source[at - 1]
    if (before !in "*+?}" ) return false
    var slashes = 0
    var i = at - 2
    while (i >= 0 && source[i] == '\\') { slashes += 1; i -= 1 }
    if (slashes % 2 == 1) return false
    return before != '}' || source.lastIndexOf('{', at - 1).let { it >= 0 && opensCount(source, it) }
}
