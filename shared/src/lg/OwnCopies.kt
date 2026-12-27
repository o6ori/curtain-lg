package com.nuvio.tv.core.player.thumbnail

object CopyChoice {
    private val MARKS = setOf("usenet", "nzb")
    fun usenetMarked(type: String?, service: String?): Boolean = listOfNotNull(type, service).any { it.trim().lowercase() in MARKS }
}
