/** OkHttp's server for tests, answering inside the page: what the shared code asks for goes straight to the dispatcher. */
package okhttp3.mockwebserver

import kotlin.js.Promise
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrl

class RecordedRequest(val path: String?, private val headers: Map<String, String>, val requestUrl: HttpUrl?) {
    fun getHeader(name: String): String? = headers.entries.firstOrNull { it.key.equals(name, ignoreCase = true) }?.value
}

class MockResponse {
    internal var code = 200
    internal var body = ""
    internal val headers = HashMap<String, String>()
    fun setResponseCode(code: Int) = apply { this.code = code }
    fun setBody(body: String) = apply { this.body = body }
    fun setHeader(name: String, value: String) = apply { headers[name] = value }
}

abstract class Dispatcher {
    abstract fun dispatch(request: RecordedRequest): MockResponse
}

class MockWebServer {
    lateinit var dispatcher: Dispatcher
    val hostName = "server$number.example"
    private val root = "http://$hostName"

    fun start() {
        val before = lg.Wire.ask
        lg.Wire.ask = { verb, url, headers, kind, content, limit ->
            if (!url.startsWith("$root/")) before(verb, url, headers, kind, content, limit) else {
                val head = HashMap<String, String>()
                (js("Object").keys(headers) as Array<String>).forEach { head[it] = headers[it] as String }
                val given = dispatcher.dispatch(RecordedRequest(url.removePrefix(root), head, url.toHttpUrl()))
                val answer = js("({ headers: {} })")
                answer.status = given.code
                answer.text = given.body
                given.headers.forEach { (name, value) -> answer.headers[name] = value }
                Promise.resolve(answer)
            }
        }
    }
    fun url(path: String): HttpUrl = (root + path).toHttpUrl()
    fun shutdown() {}

    private companion object {
        var count = 0
        val number get() = ++count
    }
}
