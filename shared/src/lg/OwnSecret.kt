package com.nuvio.tv.core.secret

/**
 * The Fire TV app seals keys with one that never leaves its chip. A web app on a TV has no such place, so here a key is
 * only kept from plain sight in the TV's storage, which other apps cannot read.
 */
class SecretBox(key: () -> Any? = { null }) {
    fun seal(plain: String): String = if (plain.isEmpty()) "" else PREFIX + js("btoa(unescape(encodeURIComponent(plain)))") as String
    fun open(stored: String?): String {
        if (stored.isNullOrEmpty() || !isSealed(stored)) return stored.orEmpty()
        val body = stored.removePrefix(PREFIX)
        return runCatching { js("decodeURIComponent(escape(atob(body)))") as String }.getOrDefault("")
    }

    companion object {
        private const val PREFIX = "sealed1:"
        fun isSealed(value: String): Boolean = value.startsWith(PREFIX)
        val device = SecretBox()
    }
}
