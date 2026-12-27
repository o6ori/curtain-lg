package javax.crypto

import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec
import noble.signed
import noble.unsigned

/** HMAC-SHA256, the only one the watch party asks for. */
class Mac private constructor() {
    private var key = ByteArray(0)
    private var waiting = ByteArray(0)

    fun init(spec: SecretKeySpec) { key = spec.bytes }
    fun update(data: ByteArray) { waiting += data }
    fun doFinal(): ByteArray = noble.hmac(noble.sha256, key.unsigned(), waiting.unsigned()).signed().also { waiting = ByteArray(0) }
    fun doFinal(data: ByteArray): ByteArray { update(data); return doFinal() }

    companion object {
        fun getInstance(algorithm: String): Mac {
            require(algorithm == "HmacSHA256")
            return Mac()
        }
    }
}

/** AES-GCM, sealing and opening a whole text at once. */
class Cipher private constructor() {
    private var sealing = true
    private var key = ByteArray(0)
    private var nonce = ByteArray(0)

    fun init(mode: Int, spec: SecretKeySpec, parameters: GCMParameterSpec) {
        sealing = mode == ENCRYPT_MODE
        key = spec.bytes
        nonce = parameters.nonce
    }

    fun doFinal(data: ByteArray): ByteArray = doFinal(data, 0, data.size)

    fun doFinal(data: ByteArray, from: Int, count: Int): ByteArray {
        val cipher = noble.gcm(key.unsigned(), nonce.unsigned())
        val part = data.copyOfRange(from, from + count).unsigned()
        return (if (sealing) cipher.encrypt(part) else cipher.decrypt(part)).unsafeCast<org.khronos.webgl.Uint8Array>().signed()
    }

    companion object {
        const val ENCRYPT_MODE = 1
        const val DECRYPT_MODE = 2
        fun getInstance(algorithm: String): Cipher {
            require(algorithm == "AES/GCM/NoPadding")
            return Cipher()
        }
    }
}
