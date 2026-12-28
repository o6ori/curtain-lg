package com.google.gson

import com.squareup.moshi.serializerOf
import jvm.Class
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonPrimitive

class Gson {
    @Suppress("UNCHECKED_CAST")
    fun <T : Any> fromJson(text: String?, kind: Class<T>): T? =
        text?.let { lg.Texts.json.decodeFromString(serializerOf(kind.kotlin) as KSerializer<T>, it) }

    fun toJson(value: Any): String = lg.Texts.json.encodeToString(serializerOf(value::class), value)
}

class JsonSyntaxException(message: String?) : RuntimeException(message)

open class JsonElement internal constructor(internal val value: kotlinx.serialization.json.JsonElement) {
    val isJsonObject: Boolean get() = value is kotlinx.serialization.json.JsonObject
    val isJsonArray: Boolean get() = value is kotlinx.serialization.json.JsonArray
    val isJsonPrimitive: Boolean get() = value is JsonPrimitive && value !is JsonNull
    val asJsonObject: JsonObject get() = JsonObject(value as kotlinx.serialization.json.JsonObject)
    val asJsonArray: JsonArray get() = JsonArray(value as kotlinx.serialization.json.JsonArray)
    val asString: String get() = (value as JsonPrimitive).content
}

class JsonObject internal constructor(private val map: kotlinx.serialization.json.JsonObject) : JsonElement(map) {
    fun get(name: String): JsonElement? = map[name]?.let { JsonElement(it) }
    fun has(name: String): Boolean = name in map
    fun entrySet(): Set<Map.Entry<String, JsonElement>> = map.mapValues { JsonElement(it.value) }.entries
}

class JsonArray internal constructor(private val list: kotlinx.serialization.json.JsonArray) : JsonElement(list), Iterable<JsonElement> {
    fun size(): Int = list.size
    override fun iterator(): Iterator<JsonElement> = list.map { JsonElement(it) }.iterator()
}

object JsonParser {
    fun parseString(text: String): JsonElement = try {
        JsonElement(kotlinx.serialization.json.Json.parseToJsonElement(text))
    } catch (problem: IllegalArgumentException) {
        throw JsonSyntaxException(problem.message)
    }
}
