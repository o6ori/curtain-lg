package com.squareup.moshi

import java.io.IOException
import jvm.Class
import kotlin.reflect.KClass
import kotlinx.serialization.KSerializer
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.builtins.MapSerializer
import kotlinx.serialization.builtins.serializer
import kotlinx.serialization.serializer

class JsonDataException(message: String? = null) : RuntimeException(message)
class JsonEncodingException(message: String? = null) : IOException(message)

/** A kind of value: a class, or a list or map of one. */
class Type internal constructor(internal val serializer: KSerializer<*>)

object Types {
    fun newParameterizedType(outer: Class<*>, vararg inner: Class<*>): Type = Type(
        when (outer.kotlin) {
            List::class -> ListSerializer(serializerOf(inner[0].kotlin))
            Map::class -> MapSerializer(serializerOf(inner[0].kotlin), serializerOf(inner[1].kotlin))
            else -> throw IllegalArgumentException(outer.simpleName)
        }
    )
}

@Suppress("UNCHECKED_CAST")
internal fun serializerOf(kind: KClass<*>): KSerializer<Any> = when (kind) {
    String::class -> String.serializer()
    Long::class -> Long.serializer()
    Int::class -> Int.serializer()
    Double::class -> Double.serializer()
    Boolean::class -> Boolean.serializer()
    else -> (kind as KClass<Any>).serializer()
} as KSerializer<Any>

class Moshi private constructor() {
    class Builder {
        fun build(): Moshi = Moshi()
    }

    @Suppress("UNCHECKED_CAST")
    fun <T : Any> adapter(kind: Class<T>): JsonAdapter<T> = JsonAdapter(serializerOf(kind.kotlin) as KSerializer<T>)

    @Suppress("UNCHECKED_CAST")
    fun <T : Any> adapter(kind: Type): JsonAdapter<T> = JsonAdapter(kind.serializer as KSerializer<T>)
}

class JsonAdapter<T : Any>(private val serializer: KSerializer<T>) {
    fun fromJson(text: String): T? = try {
        if (text.trim() == "null") null else lg.Texts.json.decodeFromString(serializer, text)
    } catch (problem: IllegalArgumentException) {
        throw JsonDataException(problem.message)
    }

    fun fromJson(source: okhttp3.Source): T? = fromJson(source.readUtf8())

    fun toJson(value: T?): String = if (value == null) "null" else lg.Texts.json.encodeToString(serializer, value)
}
