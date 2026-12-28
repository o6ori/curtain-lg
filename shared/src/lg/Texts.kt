package lg

import com.nuvio.tv.R
import java.util.Locale
import kotlinx.serialization.KSerializer
import kotlinx.serialization.descriptors.SerialDescriptor
import kotlinx.serialization.encoding.Decoder
import kotlinx.serialization.encoding.Encoder
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonDecoder
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.double
import kotlinx.serialization.modules.SerializersModule

object Texts {
    /** By language tag, then by name. English is always there. */
    private var all: Map<String, Map<String, String>> = emptyMap()

    fun open(texts: Map<String, Map<String, String>>) { all = texts }

    fun of(id: Int): String {
        val name = R.names[id - 1]
        val locale = Locale.getDefault()
        return all[locale.toLanguageTag()]?.get(name) ?: all[locale.language]?.get(name) ?: all["en"]?.get(name) ?: name
    }

    fun say(id: Int, vararg given: Any?): String = jvm.printf(of(id), given)

    /** A text that goes by a number; [name] is the one of the Android app's plurals. */
    fun counted(name: String, count: Int): String {
        val locale = Locale.getDefault()
        val tag = locale.toLanguageTag()
        val form = js("(function(){try{return new Intl.PluralRules(tag).select(count)}catch(e){return count===1?'one':'other'}})()") as String
        val text = listOfNotNull(all[tag], all[locale.language]).firstNotNullOfOrNull { it["$name#$form"] ?: it["$name#other"] }
            ?: all["en"]?.let { it["$name#$form"] ?: it["$name#other"] } ?: return ""
        return text.replace("%1\$d", "$count").replace("%d", "$count")
    }

    /** Reads what the Android app's JSON readers take: unknown names, and nulls and missing values where there is a default. */
    val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
        explicitNulls = false
        coerceInputValues = true
        encodeDefaults = true
        serializersModule = SerializersModule { contextual(Any::class, Loose) }
    }

    /** A value of any kind, as Moshi reads one: text, Double, Boolean, List or Map. */
    private object Loose : KSerializer<Any> {
        override val descriptor: SerialDescriptor = SerialDescriptor("lg.Any", JsonElement.serializer().descriptor)
        override fun deserialize(decoder: Decoder): Any = open((decoder as JsonDecoder).decodeJsonElement()) ?: ""
        override fun serialize(encoder: Encoder, value: Any) = encoder.encodeSerializableValue(JsonElement.serializer(), org.json.close(value))
        private fun open(value: JsonElement): Any? = when (value) {
            is JsonNull -> null
            is JsonObject -> value.mapValues { open(it.value) }
            is JsonArray -> value.map(::open)
            is JsonPrimitive -> if (value.isString) value.content else value.booleanOrNull ?: value.double
        }
    }
}

/** Names of languages and countries for engines that have none. */
object Names {
    fun of(kind: String, code: String): String? = englishNames[kind]?.get(code)
}
