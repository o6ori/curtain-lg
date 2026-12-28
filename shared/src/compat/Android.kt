package android.content

import android.content.res.AssetManager
import android.content.res.Resources
import java.io.File

/** What an Android app asks its context for: its own files, small settings, its texts and the data that ships with it. */
open class Context {
    val filesDir = File("files")
    val cacheDir = File("cache")
    val noBackupFilesDir = File("kept")
    val applicationContext: Context get() = this
    val assets = AssetManager
    val resources: Resources get() = Resources.app

    fun getSharedPreferences(name: String, mode: Int): SharedPreferences = SharedPreferences.of(name)
    fun getString(id: Int): String = lg.Texts.of(id)
    fun getString(id: Int, vararg values: Any?): String = jvm.printf(lg.Texts.of(id), values)

    companion object {
        const val MODE_PRIVATE = 0
    }
}

interface ComponentCallbacks2 {
    companion object {
        const val TRIM_MEMORY_UI_HIDDEN = 20
        const val TRIM_MEMORY_RUNNING_CRITICAL = 15
    }
}

class SharedPreferences private constructor(private val name: String) {
    private val values: MutableMap<String, Any> by lazy {
        val saved = lg.Shelf.read(KIND + name)?.let { runCatching { org.json.JSONObject(it) }.getOrNull() }
        LinkedHashMap<String, Any>().also { map ->
            saved?.keys()?.forEach { key ->
                val value = saved.get(key)
                map[key] = if (value is org.json.JSONArray) (0 until value.length()).map(value::getString).toSet() else value
            }
        }
    }

    val all: Map<String, Any?> get() = values.toMap()
    fun contains(key: String): Boolean = key in values
    fun getString(key: String, other: String?): String? = values[key] as? String ?: other
    fun getInt(key: String, other: Int): Int = (values[key] as? Number)?.toInt() ?: other
    fun getLong(key: String, other: Long): Long = values[key].let { it as? Long ?: (it as? Number)?.toLong() } ?: other
    fun getBoolean(key: String, other: Boolean): Boolean = values[key] as? Boolean ?: other

    @Suppress("UNCHECKED_CAST")
    fun getStringSet(key: String, other: Set<String>?): Set<String>? = values[key] as? Set<String> ?: other
    fun edit(): Editor = Editor()

    inner class Editor {
        private val steps = ArrayList<() -> Unit>()
        private fun set(key: String, value: Any?) = apply { steps += { if (value == null) values.remove(key) else values[key] = value } }

        fun putString(key: String, value: String?): Editor = set(key, value)
        fun putInt(key: String, value: Int): Editor = set(key, value)
        fun putLong(key: String, value: Long): Editor = set(key, value)
        fun putBoolean(key: String, value: Boolean): Editor = set(key, value)
        fun putStringSet(key: String, value: Set<String>?): Editor = set(key, value?.toSet())
        fun remove(key: String): Editor = set(key, null)
        fun clear(): Editor = apply { steps += { values.clear() } }
        fun apply() {
            steps.forEach { it() }
            lg.Shelf.write(KIND + name, org.json.JSONObject(values).toString())
        }
        fun commit(): Boolean { apply(); return true }
    }

    companion object {
        private const val KIND = "settings:"
        private val open = HashMap<String, SharedPreferences>()
        private var opened = -1
        fun of(name: String): SharedPreferences {
            if (opened != lg.Shelf.opened) { opened = lg.Shelf.opened; open.clear() }
            return open.getOrPut(name) { SharedPreferences(name) }
        }
    }
}
