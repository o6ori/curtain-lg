@file:Suppress("unused", "NOTHING_TO_INLINE", "INVISIBLE_MEMBER", "INVISIBLE_REFERENCE")

/** The few things every Kotlin file has on a phone or TV box and not in a browser. sync.mjs imports all of it everywhere. */
package jvm

import java.io.BufferedReader
import java.io.InputStream
import java.util.Locale
import kotlin.math.pow
import kotlin.reflect.KClass
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers

annotation class Volatile
annotation class Synchronized
annotation class JvmStatic
annotation class JvmField
annotation class JvmOverloads
@Target(AnnotationTarget.TYPE, AnnotationTarget.CLASS, AnnotationTarget.FUNCTION)
annotation class JvmSuppressWildcards
annotation class JvmName(val name: String)
annotation class Throws(vararg val exceptions: KClass<out Throwable>)

/** One thread, so nothing to wait for. */
inline fun <T> synchronized(lock: Any, block: () -> T): T = block()

class Class<T : Any>(val kotlin: KClass<T>) {
    val simpleName: String get() = kotlin.simpleName.orEmpty()
}

val <T : Any> KClass<T>.java: Class<T> get() = Class(this)
val <T : Any> KClass<T>.javaObjectType: Class<T> get() = Class(this)

object System {
    fun currentTimeMillis(): Long = kotlin.js.Date.now().toLong()
    fun nanoTime(): Long = (kotlin.js.Date.now() * 1_000_000).toLong()
}

val Dispatchers.IO: CoroutineDispatcher get() = Dispatchers.Default

fun String.lowercase(locale: Locale): String = lowercase()
fun String.uppercase(locale: Locale): String = uppercase()
fun Char.uppercase(locale: Locale): String = uppercase()
fun Char.lowercase(locale: Locale): String = lowercase()
fun Char.titlecase(locale: Locale): String = titlecase()

fun String.format(vararg args: Any?): String = printf(this, args)
fun String.format(locale: Locale, vararg args: Any?): String = printf(this, args)
fun String.Companion.format(form: String, vararg args: Any?): String = printf(form, args)
fun String.Companion.format(locale: Locale, form: String, vararg args: Any?): String = printf(form, args)

private val PLACE = Regex("%(?:(\\d+)\\$)?([-0,+]*)(\\d+)?(?:\\.(\\d+))?([sdfxXc%n])")

internal fun printf(form: String, args: Array<out Any?>): String {
    var next = 0
    return PLACE.replace(form) { found ->
        val (at, flags, width, digits, kind) = found.destructured
        if (kind == "%") return@replace "%"
        if (kind == "n") return@replace "\n"
        val value = args.getOrNull(if (at.isEmpty()) next++ else at.toInt() - 1)
        val text = when (kind) {
            "d" -> value.toString().let { if (',' in flags) it.reversed().chunked(3).joinToString(",").reversed() else it }
            "f" -> fixed((value as Number).toDouble(), digits.ifEmpty { "6" }.toInt())
            "x", "X" -> when (value) {
                is Byte -> (value.toInt() and 0xff).toString(16)
                is Int -> value.toUInt().toString(16)
                is Long -> value.toULong().toString(16)
                else -> value.toString()
            }.let { if (kind == "X") it.uppercase() else it }
            else -> value.toString()
        }
        val size = width.ifEmpty { "0" }.toInt()
        when {
            '-' in flags -> text.padEnd(size)
            '0' in flags -> if (text.startsWith("-")) "-" + text.drop(1).padStart(size - 1, '0') else text.padStart(size, '0')
            else -> text.padStart(size)
        }
    }
}

private fun fixed(value: Double, digits: Int): String = value.asDynamic().toFixed(digits) as String

object Charsets {
    val UTF_8 = "utf-8"
}

fun String.toByteArray(charset: String = Charsets.UTF_8): ByteArray = encodeToByteArray()
fun InputStream.bufferedReader(): BufferedReader = BufferedReader(text)

inline fun <T : AutoCloseable?, R> T.use(block: (T) -> R): R {
    try {
        return block(this)
    } finally {
        this?.close()
    }
}

fun <K, V> MutableMap<K, V>.putIfAbsent(key: K, value: V): V? = this[key] ?: run { put(key, value); null }
inline fun <K, V> MutableMap<K, V>.computeIfAbsent(key: K, make: (K) -> V): V = this[key] ?: make(key).also { put(key, it) }
fun <K, V> Map<K, V>.getOrDefault(key: K, other: V): V = if (containsKey(key)) this[key] as V else other
fun <T> MutableCollection<T>.removeIf(test: (T) -> Boolean): Boolean {
    val gone = filter(test)
    return gone.isNotEmpty() && removeAll(gone)
}
inline fun <K, V> MutableMap<K, V>.merge(key: K, value: V, join: (V, V) -> V): V =
    (this[key]?.let { join(it, value) } ?: value).also { put(key, it) }
fun <K : Comparable<K>, V> Map<K, V>.toSortedMap(): Map<K, V> = entries.sortedBy { it.key }.associate { it.key to it.value }

fun String.codePointCount(from: Int, to: Int): Int = substring(from, to).count { !it.isLowSurrogate() }

object Character {
    fun isLetterOrDigit(value: Char): Boolean = value.isLetterOrDigit()
}

@Suppress("UNCHECKED_CAST")
val <T : Any> T.javaClass: Class<T> get() = Class(this::class as KClass<T>)

object Math {
    fun floorMod(value: Int, by: Int): Int = value.mod(by)
    fun floorMod(value: Long, by: Int): Int = value.mod(by)
    fun floorMod(value: Long, by: Long): Long = value.mod(by)
    fun round(value: Double): Long = kotlin.math.floor(value + 0.5).toLong()
    fun round(value: Float): Int = kotlin.math.floor(value + 0.5f).toInt()
    fun abs(value: Long): Long = kotlin.math.abs(value)
    fun abs(value: Int): Int = kotlin.math.abs(value)
    fun abs(value: Double): Double = kotlin.math.abs(value)
    fun max(a: Int, b: Int): Int = maxOf(a, b)
    fun min(a: Int, b: Int): Int = minOf(a, b)
    fun pow(value: Double, by: Double): Double = value.pow(by)
}

class ThreadLocal<T>(private val value: T) {
    fun get(): T? = value

    companion object {
        fun <T> withInitial(make: () -> T): ThreadLocal<T> = ThreadLocal(make())
    }
}

/** One thread, so the work is done here and now. */
fun thread(name: String? = null, block: () -> Unit) = block()

/** Java's map that can drop its oldest entry by itself and, [byUse], counts a read as new. */
open class LinkedHashMap<K, V>(size: Int = 16, load: Float = .75f, private val byUse: Boolean = false) : kotlin.collections.LinkedHashMap<K, V>(size, load) {
    constructor(from: Map<K, V>) : this(from.size) { putAll(from) }

    protected open fun removeEldestEntry(eldest: MutableMap.MutableEntry<K, V>?): Boolean = false

    override fun get(key: K): V? {
        val value = super.get(key)
        if (byUse && value != null) { super.remove(key); super.put(key, value) }
        return value
    }

    override fun put(key: K, value: V): V? {
        val old = if (byUse) super.remove(key) else null
        val before = super.put(key, value) ?: old
        val eldest = entries.iterator().next()
        if (removeEldestEntry(eldest)) super.remove(eldest.key)
        return before
    }
}

/** Java's shuffle, so a seed gives the order it gives on the Fire TV. */
fun <T> Iterable<T>.shuffled(random: java.util.Random): List<T> = toMutableList().apply {
    for (left in size downTo 2) {
        val other = random.nextInt(left)
        val kept = this[left - 1]
        this[left - 1] = this[other]
        this[other] = kept
    }
}

fun interface Runnable {
    fun run()
}
