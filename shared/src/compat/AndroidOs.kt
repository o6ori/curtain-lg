package android.os

private val opened = kotlin.js.Date.now()

object SystemClock {
    fun uptimeMillis(): Long = (kotlin.js.Date.now() - opened).toLong()
    fun elapsedRealtime(): Long = uptimeMillis()
}
