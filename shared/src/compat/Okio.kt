package okio

class ByteString internal constructor(private val bytes: String) {
    fun utf8(): String = js("decodeURIComponent")(bytes.map { "%" + it.code.toString(16).padStart(2, '0') }.joinToString("")) as String

    fun toByteArray(): ByteArray = ByteArray(bytes.length) { bytes[it].code.toByte() }
    fun base64(): String = js("btoa")(bytes) as String
    fun hex(): String = bytes.map { it.code.toString(16).padStart(2, '0') }.joinToString("")

    companion object {
        fun ByteArray.toByteString(): ByteString = ByteString(map { (it.toInt() and 0xff).toChar() }.toCharArray().concatToString())

        fun String.decodeHex(): ByteString {
            require(length % 2 == 0)
            return ByteString(chunked(2) { it.toString().toInt(16).toChar() }.joinToString(""))
        }


        /** Reads the web form of base64 too. */
        fun String.decodeBase64(): ByteString? = try {
            ByteString(js("atob")(replace('-', '+').replace('_', '/').trimEnd('=').let { it + "=".repeat((4 - it.length % 4) % 4) }) as String)
        } catch (_: Throwable) {
            null
        }
    }
}
