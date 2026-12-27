package com.nuvio.tv.core.usenet

/** No Usenet on LG. */
object BuiltInUsenet {
    const val available = false
}

object BuiltInUsenetService {
    const val GROUP_NAME = "Built-in Usenet"
}

object UsenetEngineUrls {
    fun isSession(url: String): Boolean = false
}
