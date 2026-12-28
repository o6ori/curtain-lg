package lg

import java.io.IOException
import kotlin.js.Promise
import kotlinx.coroutines.await

/** The network. The page hands over how to ask, because a TV app may have to go through its helper service. */
object Wire {
    /** [url] is where redirects led, when that is known. */
    class Answer(val status: Int, val headers: Map<String, String>, val text: String, val url: String? = null)

    /** (verb, address, headers, content kind, content, time limit) to a promise of { status, headers, text, url }. */
    var ask: (String, String, dynamic, String?, String?, Int) -> Promise<dynamic> = { _, _, _, _, _, _ -> Promise.reject(Error("No network yet")) }

    suspend fun ask(verb: String, url: String, headers: Map<String, String>, content: Pair<String, String>?, limitMs: Int): Answer {
        val head = js("({})")
        headers.forEach { (name, value) -> head[name] = value }
        val answer = try {
            ask(verb, url, head, content?.first, content?.second, limitMs).await()
        } catch (problem: kotlinx.coroutines.CancellationException) {
            throw problem
        } catch (problem: Throwable) {
            throw IOException(problem.message ?: "No answer")
        }
        val got = HashMap<String, String>()
        val names = js("Object").keys(answer.headers ?: js("({})")) as Array<String>
        names.forEach { got[it.lowercase()] = answer.headers[it].toString() }
        return Answer((answer.status as Number).toInt(), got, answer.text as? String ?: "", answer.url as? String)
    }
}
