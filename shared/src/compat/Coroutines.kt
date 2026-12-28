package kotlinx.coroutines

import kotlin.coroutines.CoroutineContext

/** What waits on a thread on Android suspends here. */
suspend fun <T> runInterruptible(context: CoroutineContext, block: suspend () -> T): T = withContext(context) { block() }
suspend fun <T> runInterruptible(block: suspend () -> T): T = block()
