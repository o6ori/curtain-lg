package retrofit2

import kotlinx.serialization.serializer
import lg.Wire
import okhttp3.Headers
import okhttp3.ResponseBody

class Response<T> internal constructor(private val status: Int, private val head: Headers, private val value: T?, private val error: ResponseBody?) {
    val isSuccessful: Boolean get() = status in 200..299
    fun code(): Int = status
    fun message(): String = ""
    fun body(): T? = value
    fun errorBody(): ResponseBody? = error
    fun headers(): Headers = head

    companion object {
        fun <T> success(value: T?): Response<T> = Response(200, Headers(emptyMap()), value, null)
        fun <T> error(code: Int, body: ResponseBody): Response<T> = Response(code, Headers(emptyMap()), null, body)
    }
}

class HttpException(val code: Int) : RuntimeException("HTTP $code")

/** What the generated services (src/generated) send their calls through. */
class WebHttp {
    suspend fun ask(verb: String, base: String, address: String, set: Ask.() -> Unit): WebAnswer {
        val ask = Ask(address).apply(set)
        // Without a key the answer is always this one, so the question isn't sent.
        if (ask.lacksKey) return WebAnswer(401, Headers(emptyMap()), "")
        val answer = Wire.ask(verb, ask.full(base), ask.headers, ask.content(), 30_000)
        return WebAnswer(answer.status, Headers(answer.headers), answer.text)
    }
}

class Ask internal constructor(private var address: String) {
    internal val headers = LinkedHashMap<String, String>()
    private val query = ArrayList<String>()
    private val fields = ArrayList<String>()
    internal val lacksKey: Boolean get() = "api_key=" in query
    private var whole: String? = null
    @PublishedApi internal var written: String? = null

    inline fun <reified T> json(value: T) { written = lg.Texts.json.encodeToString(lg.Texts.json.serializersModule.serializer<T>(), value) }

    fun path(name: String, value: Any?) { address = address.replace("{$name}", encode(value.toString())) }
    fun url(value: String) { whole = value }
    fun query(name: String, value: Any?) = add(query, name, value)
    fun queries(values: Map<String, Any?>) = values.forEach { (name, value) -> add(query, name, value) }
    fun header(name: String, value: String?) { if (value != null) headers[name] = value }
    fun field(name: String, value: Any?) = add(fields, name, value)

    private fun add(list: MutableList<String>, name: String, value: Any?) {
        when (value) {
            null -> Unit
            is Collection<*> -> value.forEach { add(list, name, it) }
            else -> list += "${encode(name)}=${encode(value.toString())}"
        }
    }

    internal fun full(base: String): String {
        val start = whole ?: if (address.startsWith("http")) address else base.trimEnd('/') + "/" + address.trimStart('/')
        return if (query.isEmpty()) start else start + (if ('?' in start) "&" else "?") + query.joinToString("&")
    }
    internal fun content(): Pair<String, String>? = written?.let { "application/json; charset=utf-8" to it } ?: if (fields.isEmpty()) null else "application/x-www-form-urlencoded" to fields.joinToString("&")
    private fun encode(text: String): String = js("encodeURIComponent")(text) as String
}

class WebAnswer internal constructor(val status: Int, val headers: Headers, val text: String) {
    val fine: Boolean get() = status in 200..299
    fun error(): ResponseBody? = if (fine) null else body()
    fun body(): ResponseBody = ResponseBody(text, headers["Content-Type"])
    fun raw(): Response<ResponseBody> = Response(status, headers, if (fine) body() else null, error())
    fun empty(): Response<Unit> = Response(status, headers, if (fine) Unit else null, error())
    inline fun <reified T> answer(): Response<T> =
        make(status, headers, if (fine && text.isNotBlank()) lg.Texts.json.decodeFromString(lg.Texts.json.serializersModule.serializer<T>(), text) else null, error())
    fun <T> make(status: Int, headers: Headers, value: T?, error: ResponseBody?): Response<T> = Response(status, headers, value, error)
}
