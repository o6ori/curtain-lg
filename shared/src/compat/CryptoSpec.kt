package javax.crypto.spec

class PBEKeySpec(password: CharArray, val salt: ByteArray, val iterationCount: Int, val keyLength: Int) {
    internal val password: ByteArray = password.concatToString().encodeToByteArray()
    fun clearPassword() = password.fill(0)
}

class SecretKeySpec(internal val bytes: ByteArray, algorithm: String)

class GCMParameterSpec(tagBits: Int, from: ByteArray, start: Int = 0, count: Int = from.size) {
    internal val nonce: ByteArray = from.copyOfRange(start, start + count)
    init { require(tagBits == 128) }
}
