package com.nuvio.tv.data.repository

import jvm.*

import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object ArcStreamPicks {
    private const val CAPACITY = 3
    private val picks = ArrayDeque<List<String>>(CAPACITY)

    fun note(decidedBy: String, winner: String, runnerUp: String) {
        val block = listOf("${clock()} pick decidedBy=$decidedBy", "winner $winner", "runner-up $runnerUp")
        synchronized(picks) {
            if (picks.size == CAPACITY) picks.removeFirst()
            picks.addLast(block)
        }
    }

    fun lines(): List<String> = synchronized(picks) { picks.flatten() }

    internal fun clear() = synchronized(picks) { picks.clear() }

    private fun clock(): String = SimpleDateFormat("HH:mm:ss", Locale.US).format(Date())
}
