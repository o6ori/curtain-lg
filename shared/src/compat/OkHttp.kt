package okhttp3

import java.io.BufferedReader
import java.io.InputStream
import java.io.Reader
import java.util.Date
import java.util.concurrent.TimeUnit
import lg.Wire

class Headers(private val values: Map<String, String>) {
    operator fun get(name: String): String? = values[name.lowercase()]
    /** Several cookies arrive as one line; a comma inside a date is not between two of them. */
    fun values(name: String): List<String> = get(name)?.split(Regex(",(?=\\s*[^;,=\\s]+=)"))?.map { it.trim() }.orEmpty()
    fun getDate(name: String): Date? = get(name)?.let { kotlin.js.Date(it).getTime() }?.takeIf { !it.isNaN() }?.let { Date(it.toLong()) }
}

class HttpUrl private constructor(private val root: String, private val path: String, private val query: List<Pair<String, String?>>) {
    fun newBuilder(): Builder = Builder(root, path, query)
    val host: String get() = root.substringAfter("://").substringAfterLast('@').let { if (it.startsWith("[")) it.drop(1).substringBefore(']') else it.substringBefore(':') }.lowercase()
    val encodedPath: String get() = path.ifEmpty { "/" }
    val pathSegments: List<String> get() = path.removePrefix("/").split('/').map { part -> runCatching { js("decodeURIComponent")(part) as String }.getOrDefault(part) }
    /** [link] as a page at this address would mean it. */
    fun resolve(link: String): HttpUrl? = when {
        link.contains("://") -> link.toHttpUrlOrNull()
        link.startsWith("//") -> (root.substringBefore("//") + link).toHttpUrlOrNull()
        link.startsWith("/") -> (root + link).toHttpUrlOrNull()
        else -> (root + path.substringBeforeLast('/') + "/" + link).toHttpUrlOrNull()
    }
    fun queryParameter(name: String): String? = query.firstOrNull { it.first == name }?.let { it.second?.let { value -> js("decodeURIComponent")(value.replace("+", "%20")) as String } }
    override fun toString(): String = root + path + if (query.isEmpty()) "" else query.joinToString("&", "?") { (name, value) -> if (value == null) name else "$name=$value" }

    class Builder internal constructor(private val root: String, private var path: String, query: List<Pair<String, String?>>) {
        private val query = query.toMutableList()
        fun addPathSegments(more: String) = apply { path = path.trimEnd('/') + "/" + more.trimStart('/') }
        fun addPathSegment(more: String) = addPathSegments(encode(more))
        fun addQueryParameter(name: String, value: String?) = apply { query += encode(name) to encode(value.orEmpty()) }
        fun build(): HttpUrl = HttpUrl(root, path, query)
        private fun encode(text: String): String = js("encodeURIComponent")(text) as String
    }

    companion object {
        fun String.toHttpUrl(): HttpUrl {
            val root = Regex("^https?://[^/?#]+").find(this)?.value ?: throw IllegalArgumentException(this)
            val rest = removePrefix(root).substringBefore('#')
            val asked = rest.substringAfter('?', "")
            return HttpUrl(root, rest.substringBefore('?').ifEmpty { "/" }, asked.split('&').filter { it.isNotEmpty() }.map { it.substringBefore('=') to if ('=' in it) it.substringAfter('=') else null })
        }
        fun String.toHttpUrlOrNull(): HttpUrl? = runCatching { toHttpUrl() }.getOrNull()
    }
}

class Request internal constructor(val url: String, internal val headers: Map<String, String>, internal val content: RequestBody? = null) {
    class Builder {
        private var url = ""
        private val headers = LinkedHashMap<String, String>()
        private var content: RequestBody? = null
        fun url(url: String) = apply { this.url = url }
        fun url(url: HttpUrl) = apply { this.url = url.toString() }
        fun header(name: String, value: String) = apply { headers[name] = value }
        fun addHeader(name: String, value: String) = header(name, value)
        fun get() = this
        fun post(body: RequestBody) = apply { content = body }
        fun build(): Request {
            if (!Regex("^https?://[^/]+", RegexOption.IGNORE_CASE).containsMatchIn(url)) throw IllegalArgumentException("Not a web address")
            return Request(url, headers, content)
        }
    }
}

class ResponseBody internal constructor(private val text: String, private val kind: String?) : AutoCloseable {
    fun string(): String = text
    fun charStream(): Reader = BufferedReader(text)
    fun byteStream(): InputStream = InputStream(text)
    fun source(): Source = Source(text)
    fun contentLength(): Long = text.length.toLong()
    fun contentType(): String? = kind
    override fun close() {}

    companion object {
        fun String.toResponseBody(kind: String? = null): ResponseBody = ResponseBody(this, kind)
    }
}

class ByteString internal constructor(private val text: String) {
    fun utf8(): String = text
}

class Source internal constructor(internal val text: String) {
    val buffer: Source get() = this
    val size: Long get() = text.length.toLong()
    fun snapshot(count: Int): ByteString = ByteString(text.take(count))
    fun inputStream(): InputStream = InputStream(text)
    fun readUtf8(): String = text
    fun exhausted(): Boolean = text.isEmpty()
    fun clone(): Source = this
    fun request(count: Long): Boolean = text.length >= count
    fun peek(): Source = this
    fun rangeEquals(at: Long, other: String): Boolean = text.startsWith(other, at.toInt())
}

class Response internal constructor(val code: Int, private val head: Headers, private val content: ResponseBody, val request: Request) : AutoCloseable {
    val isSuccessful: Boolean get() = code in 200..299
    val body: ResponseBody get() = content
    fun header(name: String, other: String? = null): String? = head[name] ?: other
    override fun close() {}
}

class Interceptor

class OkHttpClient(private val limitMs: Int = 30_000) {
    fun newBuilder(): Builder = Builder(limitMs)
    fun newCall(request: Request): Call = Call(request, limitMs)

    class Builder internal constructor(private var limitMs: Int) {
        constructor() : this(30_000)
        fun connectTimeout(count: Long, unit: TimeUnit) = this
        fun callTimeout(count: Long, unit: TimeUnit) = apply { limitMs = unit.toMillis(count).toInt() }
        fun cache(cache: Nothing?) = this
        /** A browser follows every redirect by itself and never shows where it led. */
        fun followRedirects(follow: Boolean) = this
        fun followSslRedirects(follow: Boolean) = this
        fun interceptors(): MutableList<Interceptor> = ArrayList()
        fun build(): OkHttpClient = OkHttpClient(limitMs)
    }
}

class Call internal constructor(private val request: Request, private val limitMs: Int) {
    /** Android waits on a thread here; there is only one in a browser, so the call is one that suspends. */
    suspend fun execute(): Response {
        val answer = Wire.ask(if (request.content == null) "GET" else "POST", request.url, request.headers, request.content?.let { it.kind.toString() to it.text }, limitMs)
        val headers = Headers(answer.headers)
        val led = answer.url?.let { Request(it, request.headers, request.content) } ?: request
        return Response(answer.status, headers, ResponseBody(answer.text, headers["Content-Type"]), led)
    }
}

class MediaType internal constructor(private val name: String) {
    override fun toString() = name

    companion object {
        fun String.toMediaType() = MediaType(this)
    }
}

class RequestBody internal constructor(internal val text: String, internal val kind: MediaType?) {
    companion object {
        fun String.toRequestBody(kind: MediaType? = null) = RequestBody(this, kind)
    }
}
