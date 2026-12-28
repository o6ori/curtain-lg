package com.nuvio.tv.core.aitranslate

import jvm.*

import com.nuvio.tv.core.scout.ask.*
import kotlinx.serialization.json.*

data class TranslateUsage(val inputTokens: Long, val outputTokens: Long)

/** Of the subtitle translation only what an answer costs, for the daily limit on asking. */
object TranslateModels {
    fun microUsdPerToken(model: String): Pair<Double, Double> {
        val name = model.substringAfterLast('/').lowercase()
        return when {
            name.startsWith("gpt-6-luna") -> 0.10 to 0.50
            name.startsWith("gpt-6.1-terra") -> 1.0 to 5.0
            name.startsWith("claude-sonnet") -> 2.0 to 10.0
            name.startsWith("claude-haiku") -> 0.10 to 0.50
            name.startsWith("gemini-3.1-flash-lite") -> 0.25 to 1.50
            name.startsWith("gemini-3.6-flash") -> 0.50 to 3.00
            name.startsWith("gemini") -> 0.30 to 2.50
            name.startsWith("gpt-oss-120b") -> 0.33 to 0.71
            else -> 2.0 to 10.0
        }
    }

    fun costMicroUsd(model: String, usage: TranslateUsage): Long {
        val (input, output) = microUsdPerToken(model)
        return Math.round(usage.inputTokens * input + usage.outputTokens * output)
    }
}

object TranslateConnectors {
    private val json = Json { ignoreUnknownKeys = true; isLenient = true }

    fun replyCostMicroUsd(config: AskConfig, model: String, response: AskHttpResponse): Long? {
        if (response.code !in 200..299) return 0L
        val root = runCatching { json.parseToJsonElement(response.body).jsonObject }.getOrNull() ?: return null
        return reportedCost(config, root) ?: usage(config, root)?.let { TranslateModels.costMicroUsd(model, it) }
    }

    private fun reportedCost(config: AskConfig, root: JsonObject): Long? {
        if (config.provider != AskProvider.OPENROUTER) return null
        val usd = ((root["usage"] as? JsonObject)?.get("cost") as? JsonPrimitive)?.contentOrNull?.toDoubleOrNull() ?: return null
        return if (usd.isFinite() && usd >= 0.0) Math.round(usd * 1_000_000) else null
    }

    private fun usage(config: AskConfig, root: JsonObject): TranslateUsage? {
        fun JsonObject.long(name: String): Long? = (this[name] as? JsonPrimitive)?.contentOrNull?.toLongOrNull()
        return when (config.provider.format) {
            AskFormat.OPENAI -> (root["usage"] as? JsonObject)?.let { u ->
                val input = u.long("prompt_tokens") ?: return null
                TranslateUsage(input, u.long("completion_tokens") ?: 0L)
            }
            AskFormat.CLAUDE -> (root["usage"] as? JsonObject)?.let { u ->
                val input = u.long("input_tokens") ?: return null
                TranslateUsage(input + (u.long("cache_creation_input_tokens") ?: 0L) + (u.long("cache_read_input_tokens") ?: 0L), u.long("output_tokens") ?: 0L)
            }
            AskFormat.GEMINI -> (root["usageMetadata"] as? JsonObject)?.let { u ->
                val input = u.long("promptTokenCount") ?: return null
                TranslateUsage(input, (u.long("candidatesTokenCount") ?: 0L) + (u.long("thoughtsTokenCount") ?: 0L))
            }
        }
    }
}
