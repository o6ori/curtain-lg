package androidx.datastore.preferences.core

import androidx.datastore.core.DataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONArray
import org.json.JSONObject

open class Preferences internal constructor(internal open val values: Map<Key<*>, Any>) {
    data class Key<T>(val name: String)

    @Suppress("UNCHECKED_CAST")
    operator fun <T> get(key: Key<T>): T? = values[key] as T?
    operator fun <T> contains(key: Key<T>): Boolean = key in values
    fun asMap(): Map<Key<*>, Any> = values.toMap()
    fun toMutablePreferences(): MutablePreferences = MutablePreferences(LinkedHashMap(values))
    fun toPreferences(): Preferences = Preferences(values.toMap())
    override fun equals(other: Any?): Boolean = other is Preferences && other.values == values
    override fun hashCode(): Int = values.hashCode()
}

class MutablePreferences internal constructor(override val values: MutableMap<Key<*>, Any>) : Preferences(values) {
    operator fun <T> set(key: Key<T>, value: T) { if (value == null) values.remove(key) else values[key] = value }
    fun <T> remove(key: Key<T>): T? {
        @Suppress("UNCHECKED_CAST")
        return values.remove(key) as T?
    }
    operator fun minusAssign(key: Key<*>) { values.remove(key) }
    fun clear() = values.clear()
}

@Suppress("UNCHECKED_CAST")
fun mutablePreferencesOf(vararg pairs: Pair<Preferences.Key<*>, Any>): MutablePreferences = MutablePreferences(LinkedHashMap(pairs.toMap()))
fun emptyPreferences(): Preferences = Preferences(emptyMap())
fun stringPreferencesKey(name: String) = Preferences.Key<String>(name)
fun booleanPreferencesKey(name: String) = Preferences.Key<Boolean>(name)
fun intPreferencesKey(name: String) = Preferences.Key<Int>(name)
fun longPreferencesKey(name: String) = Preferences.Key<Long>(name)
fun floatPreferencesKey(name: String) = Preferences.Key<Float>(name)
fun stringSetPreferencesKey(name: String) = Preferences.Key<Set<String>>(name)

suspend fun DataStore<Preferences>.edit(change: suspend (MutablePreferences) -> Unit): Preferences =
    updateData { it.toMutablePreferences().also { next -> change(next) }.toPreferences() }

/** One named set of settings, kept as text. Each value is saved with its kind, so a whole number comes back as the same kind. */
class ShelfPreferences(private val name: String) : DataStore<Preferences> {
    private val lock = Mutex()
    private val state = MutableStateFlow(read())
    override val data: Flow<Preferences> get() = state

    override suspend fun updateData(transform: suspend (Preferences) -> Preferences): Preferences = lock.withLock {
        transform(state.value).also { next ->
            if (next != state.value) {
                lg.Shelf.write(KIND + name, write(next))
                state.value = next
            }
        }
    }

    private fun write(preferences: Preferences): String = JSONObject().also { all ->
        preferences.values.forEach { (key, value) ->
            val (kind, plain) = when (value) {
                is String -> "s" to value
                is Boolean -> "b" to value
                is Set<*> -> "S" to JSONArray(value)
                is Long -> "l" to value.toString()
                else -> "n" to value
            }
            all.put(key.name, JSONArray(listOf(kind, plain)))
        }
    }.toString()

    private fun read(): Preferences {
        val saved = lg.Shelf.read(KIND + name)?.let { runCatching { JSONObject(it) }.getOrNull() } ?: return emptyPreferences()
        return Preferences(saved.keys().asSequence().associate { key ->
            val pair = saved.getJSONArray(key)
            Preferences.Key<Any>(key) to when (pair.getString(0)) {
                "s" -> pair.getString(1)
                "S" -> pair.getJSONArray(1).let { list -> (0 until list.length()).map(list::getString).toSet() }
                "l" -> pair.getString(1).toLong()
                "b" -> pair.get(1)
                else -> pair.get(1).let { if (it is Long) it.toInt() else it }
            }
        })
    }

    private companion object {
        const val KIND = "store:"
    }
}
