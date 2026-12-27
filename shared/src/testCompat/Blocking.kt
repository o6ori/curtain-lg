package kotlinx.coroutines

/** A browser can't wait on a thread; the test hands back a promise instead, and the runner waits for that. */
@Suppress("OPT_IN_USAGE")
fun runBlocking(block: suspend CoroutineScope.() -> Unit) = GlobalScope.promise { block() }
