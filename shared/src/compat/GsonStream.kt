package com.google.gson.stream

import java.io.IOException
import java.io.Reader
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull

enum class JsonToken { BEGIN_ARRAY, END_ARRAY, BEGIN_OBJECT, END_OBJECT, NAME, STRING, NUMBER, BOOLEAN, NULL, END_DOCUMENT }

/** Walks JSON piece by piece the way Gson does. The text is already in memory here, so it is read whole first. */
class JsonReader(source: Reader) : AutoCloseable {
    private val steps = ArrayList<Pair<JsonToken, String>>()
    private var at = 0

    init {
        try { add(Json.parseToJsonElement(source.readText())) } catch (problem: IllegalArgumentException) { throw IOException(problem.message) }
        steps += JsonToken.END_DOCUMENT to ""
    }

    private fun add(value: JsonElement) {
        when (value) {
            is JsonObject -> {
                steps += JsonToken.BEGIN_OBJECT to ""
                value.forEach { (name, inner) -> steps += JsonToken.NAME to name; add(inner) }
                steps += JsonToken.END_OBJECT to ""
            }
            is JsonArray -> { steps += JsonToken.BEGIN_ARRAY to ""; value.forEach(::add); steps += JsonToken.END_ARRAY to "" }
            is JsonNull -> steps += JsonToken.NULL to "null"
            is JsonPrimitive -> steps += (if (value.isString) JsonToken.STRING else if (value.booleanOrNull != null) JsonToken.BOOLEAN else JsonToken.NUMBER) to value.content
        }
    }

    private fun take(vararg kinds: JsonToken): String {
        val (kind, text) = steps[at]
        if (kind !in kinds) throw IllegalStateException("Expected ${kinds.first()} but was $kind")
        at++
        return text
    }

    fun peek(): JsonToken = steps[at].first
    fun hasNext(): Boolean = peek() != JsonToken.END_OBJECT && peek() != JsonToken.END_ARRAY
    fun beginObject() { take(JsonToken.BEGIN_OBJECT) }
    fun endObject() { take(JsonToken.END_OBJECT) }
    fun beginArray() { take(JsonToken.BEGIN_ARRAY) }
    fun endArray() { take(JsonToken.END_ARRAY) }
    fun nextName(): String = take(JsonToken.NAME)
    fun nextString(): String = take(JsonToken.STRING, JsonToken.NUMBER)
    fun nextBoolean(): Boolean = take(JsonToken.BOOLEAN).toBoolean()
    fun nextLong(): Long = nextString().let { it.toLongOrNull() ?: it.toDouble().toLong() }
    fun nextInt(): Int = nextLong().toInt()
    fun nextDouble(): Double = nextString().toDouble()
    fun nextNull() { take(JsonToken.NULL) }
    fun skipValue() {
        var depth = 0
        do {
            when (steps[at++].first) {
                JsonToken.BEGIN_OBJECT, JsonToken.BEGIN_ARRAY -> depth++
                JsonToken.END_OBJECT, JsonToken.END_ARRAY -> depth--
                else -> Unit
            }
        } while (depth > 0)
    }
    override fun close() {}
}
