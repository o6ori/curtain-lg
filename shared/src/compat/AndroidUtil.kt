package android.util

object Log {
    fun v(tag: String, text: String, problem: Throwable? = null): Int = 0
    fun d(tag: String, text: String, problem: Throwable? = null): Int = 0
    fun i(tag: String, text: String, problem: Throwable? = null): Int = 0
    fun w(tag: String, text: String, problem: Throwable? = null): Int { console.warn("$tag: $text", problem?.message ?: ""); return 0 }
    fun w(tag: String, problem: Throwable): Int = w(tag, "", problem)
    fun e(tag: String, text: String, problem: Throwable? = null): Int { console.error("$tag: $text", problem?.message ?: ""); return 0 }
}
