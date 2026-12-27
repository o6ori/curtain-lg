package java.net

object URLEncoder {
    fun encode(text: String, charset: String = "UTF-8"): String =
        (js("encodeURIComponent")(text) as String).replace("%20", "+").replace("!", "%21").replace("'", "%27").replace("(", "%28").replace(")", "%29").replace("~", "%7E")
}

object URLDecoder {
    fun decode(text: String, charset: String = "UTF-8"): String = js("decodeURIComponent")(text.replace("+", "%20")) as String
}

class URI(private val text: String) {
    init {
        if (text.any { it <= ' ' || it in "<>\"{}|\\^`" }) throw IllegalArgumentException(text)
    }

    private val parts = SHAPE.matchEntire(text)?.groupValues ?: throw IllegalArgumentException(text)
    val scheme: String? = parts[1].ifEmpty { null }
    val rawAuthority: String? = parts[2].ifEmpty { null }
    val userInfo: String? = rawAuthority?.takeIf { '@' in it }?.substringBeforeLast('@')
    val host: String? = rawAuthority?.substringAfterLast('@')?.replace(Regex(":\\d+$"), "")
    val port: Int = rawAuthority?.let { Regex(":(\\d+)$").find(it)?.groupValues?.get(1)?.toInt() } ?: -1
    val path: String = parts[3]
    val rawPath: String get() = path
    val query: String? = parts[4].ifEmpty { null }?.drop(1)
    val rawQuery: String? get() = query

    fun resolve(other: URI?): URI = resolve(other!!.toString())
    fun resolve(other: String): URI {
        if (Regex("^[A-Za-z][A-Za-z0-9+.-]*:").containsMatchIn(other)) return URI(other)
        val root = "$scheme://$rawAuthority"
        if (other.startsWith("//")) return URI("$scheme:$other")
        if (other.startsWith("/")) return URI(root + other)
        if (other.startsWith("?")) return URI(root + path + other)
        val steps = ArrayList<String>()
        for (step in (path.substringBeforeLast('/') + "/" + other).split('/')) {
            if (step == "..") { if (steps.size > 1) steps.removeAt(steps.lastIndex) } else if (step != ".") steps += step
        }
        return URI(root + steps.joinToString("/"))
    }

    override fun toString(): String = text

    private companion object {
        val SHAPE = Regex("^(?:([A-Za-z][A-Za-z0-9+.-]*):)?(?://([^/?#]*))?([^?#]*)(\\?[^#]*)?(?:#.*)?$")
    }
}
