package org.json

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.longOrNull

class JSONException(message: String) : Exception(message)

private fun parse(text: String): JsonElement =
    try { Json.parseToJsonElement(text) } catch (problem: Exception) { throw JSONException(problem.message.orEmpty()) }

internal fun open(value: JsonElement): Any = when (value) {
    is JsonNull -> JSONObject.NULL
    is JsonObject -> JSONObject(value)
    is JsonArray -> JSONArray(value)
    is JsonPrimitive -> if (value.isString) value.content else value.booleanOrNull ?: value.longOrNull ?: value.doubleOrNull ?: value.content
}

internal fun close(value: Any?): JsonElement = when (value) {
    null, JSONObject.NULL -> JsonNull
    is JSONObject -> JsonObject(value.map.mapValues { close(it.value) })
    is JSONArray -> JsonArray(value.list.map(::close))
    is Map<*, *> -> JsonObject(value.entries.associate { it.key.toString() to close(it.value) })
    is Collection<*> -> JsonArray(value.map(::close))
    is Boolean -> JsonPrimitive(value)
    is Number -> JsonPrimitive(value)
    else -> JsonPrimitive(value.toString())
}

private fun string(value: Any?): String? = value?.takeIf { it != JSONObject.NULL }?.toString()
private fun double(value: Any?): Double? = (value as? Number)?.toDouble() ?: (value as? String)?.toDoubleOrNull()
private fun long(value: Any?): Long? = when (value) {
    is Long -> value
    is Number -> value.toDouble().toLong()
    is String -> value.toLongOrNull() ?: value.toDoubleOrNull()?.toLong()
    else -> null
}
private fun boolean(value: Any?): Boolean? = value as? Boolean ?: (value as? String)?.lowercase()?.toBooleanStrictOrNull()

class JSONObject() {
    internal val map = LinkedHashMap<String, Any>()

    constructor(text: String) : this() {
        val read = parse(text) as? JsonObject ?: throw JSONException("Not an object")
        read.forEach { (key, value) -> map[key] = open(value) }
    }
    constructor(values: Map<*, *>) : this() { values.forEach { (key, value) -> put(key.toString(), value) } }
    internal constructor(read: JsonObject) : this() { read.forEach { (key, value) -> map[key] = open(value) } }

    fun put(key: String, value: Any?): JSONObject = apply { if (value == null) map.remove(key) else map[key] = value }
    fun putOpt(key: String, value: Any?): JSONObject = apply { if (value != null) map[key] = value }
    fun remove(key: String): Any? = map.remove(key)
    fun has(key: String): Boolean = key in map
    fun isNull(key: String): Boolean = map[key].let { it == null || it == NULL }
    fun keys(): Iterator<String> = map.keys.toList().iterator()
    fun length(): Int = map.size
    fun opt(key: String): Any? = map[key]
    fun get(key: String): Any = map[key] ?: throw JSONException("No value for $key")

    /** As on Android, a value that is null in the text reads as the word "null". */
    fun optString(key: String, other: String = ""): String = map[key]?.toString() ?: other
    fun optInt(key: String, other: Int = 0): Int = long(map[key])?.toInt() ?: other
    fun optLong(key: String, other: Long = 0): Long = long(map[key]) ?: other
    fun optDouble(key: String, other: Double = Double.NaN): Double = double(map[key]) ?: other
    fun optBoolean(key: String, other: Boolean = false): Boolean = boolean(map[key]) ?: other
    fun optJSONObject(key: String): JSONObject? = map[key] as? JSONObject
    fun optJSONArray(key: String): JSONArray? = map[key] as? JSONArray
    fun getString(key: String): String = get(key).toString()
    fun getInt(key: String): Int = long(get(key))?.toInt() ?: throw JSONException("$key is not a number")
    fun getLong(key: String): Long = long(get(key)) ?: throw JSONException("$key is not a number")
    fun getDouble(key: String): Double = double(get(key)) ?: throw JSONException("$key is not a number")
    fun getBoolean(key: String): Boolean = boolean(get(key)) ?: throw JSONException("$key is not true or false")
    fun getJSONObject(key: String): JSONObject = get(key) as? JSONObject ?: throw JSONException("$key is not an object")
    fun getJSONArray(key: String): JSONArray = get(key) as? JSONArray ?: throw JSONException("$key is not a list")
    override fun toString(): String = close(this).toString()

    companion object {
        val NULL: Any = object { override fun toString() = "null" }
    }
}

class JSONArray() {
    internal val list = ArrayList<Any>()

    constructor(text: String) : this() {
        (parse(text) as? JsonArray ?: throw JSONException("Not a list")).forEach { list += open(it) }
    }
    constructor(values: Collection<*>) : this() { values.forEach { put(it) } }
    internal constructor(read: JsonArray) : this() { read.forEach { list += open(it) } }

    fun put(value: Any?): JSONArray = apply { list += value ?: JSONObject.NULL }
    fun length(): Int = list.size
    fun opt(at: Int): Any? = list.getOrNull(at)
    fun get(at: Int): Any = list.getOrNull(at) ?: throw JSONException("Nothing at $at")
    fun isNull(at: Int): Boolean = opt(at).let { it == null || it == JSONObject.NULL }
    fun optString(at: Int, other: String = ""): String = opt(at)?.toString() ?: other
    fun optInt(at: Int, other: Int = 0): Int = long(opt(at))?.toInt() ?: other
    fun optJSONObject(at: Int): JSONObject? = opt(at) as? JSONObject
    fun optJSONArray(at: Int): JSONArray? = opt(at) as? JSONArray
    fun getString(at: Int): String = get(at).toString()
    fun getInt(at: Int): Int = long(get(at))?.toInt() ?: throw JSONException("$at is not a number")
    fun getJSONObject(at: Int): JSONObject = get(at) as? JSONObject ?: throw JSONException("$at is not an object")
    fun getJSONArray(at: Int): JSONArray = get(at) as? JSONArray ?: throw JSONException("$at is not a list")
    override fun toString(): String = close(this).toString()
}
