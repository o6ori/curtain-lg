package java.security

import noble.signed
import noble.unsigned
import org.khronos.webgl.Uint8Array
import org.khronos.webgl.get

open class SecureRandom {
    /** Every number below [bound] is as likely as another. */
    open fun nextInt(bound: Int): Int {
        val drawn = ByteArray(4)
        val fair = Int.MAX_VALUE - Int.MAX_VALUE % bound
        while (true) {
            nextBytes(drawn)
            val number = ((drawn[0].toInt() and 0x7f) shl 24) or ((drawn[1].toInt() and 0xff) shl 16) or ((drawn[2].toInt() and 0xff) shl 8) or (drawn[3].toInt() and 0xff)
            if (number < fair) return number % bound
        }
    }

    open fun nextBytes(into: ByteArray) {
        val drawn = Uint8Array(into.size)
        js("globalThis.crypto").getRandomValues(drawn)
        for (i in into.indices) into[i] = drawn[i]
    }
}

class MessageDigest private constructor() {
    fun digest(data: ByteArray): ByteArray = noble.sha256(data.unsigned()).unsafeCast<Uint8Array>().signed()

    companion object {
        fun getInstance(algorithm: String): MessageDigest {
            require(algorithm == "SHA-256")
            return MessageDigest()
        }

        /** Looks at every byte, so the time it takes says nothing. */
        fun isEqual(one: ByteArray, other: ByteArray): Boolean {
            if (one.size != other.size) return false
            var differs = 0
            for (i in one.indices) differs = differs or (one[i].toInt() xor other[i].toInt())
            return differs == 0
        }
    }
}
