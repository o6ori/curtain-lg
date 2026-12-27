package javax.crypto

import javax.crypto.spec.PBEKeySpec

class SecretKey(val encoded: ByteArray)

/** PBKDF2 with HMAC-SHA1, the only one Curtain asks for. By hand, as the browser's own can only be waited for. */
class SecretKeyFactory private constructor() {
    fun generateSecret(spec: PBEKeySpec): SecretKey {
        val mac = HmacSha1(spec.password)
        val out = ByteArray(spec.keyLength / 8)
        var block = 1
        while ((block - 1) * 20 < out.size) {
            var turn = mac.of(spec.salt + byteArrayOf((block shr 24).toByte(), (block shr 16).toByte(), (block shr 8).toByte(), block.toByte()))
            val sum = turn.copyOf()
            repeat(spec.iterationCount - 1) {
                turn = mac.ofDigest(turn)
                for (i in 0 until 5) sum[i] = sum[i] xor turn[i]
            }
            for (i in 0 until 20) {
                val at = (block - 1) * 20 + i
                if (at < out.size) out[at] = (sum[i / 4] shr (24 - 8 * (i % 4))).toByte()
            }
            block++
        }
        return SecretKey(out)
    }

    companion object {
        fun getInstance(algorithm: String): SecretKeyFactory {
            require(algorithm == "PBKDF2WithHmacSHA1")
            return SecretKeyFactory()
        }
    }
}

private val START = intArrayOf(0x67452301, 0xEFCDAB89.toInt(), 0x98BADCFE.toInt(), 0x10325476, 0xC3D2E1F0.toInt())

private class HmacSha1(key: ByteArray) {
    private val words = IntArray(80)
    private val block = IntArray(16)
    private val inner: IntArray
    private val outer: IntArray

    init {
        val padded = (if (key.size > 64) bytes(digest(START.copyOf(), key, 0)) else key).copyOf(64)
        inner = START.copyOf().also { mix(it, words(ByteArray(64) { i -> (padded[i].toInt() xor 0x36).toByte() }, 0)) }
        outer = START.copyOf().also { mix(it, words(ByteArray(64) { i -> (padded[i].toInt() xor 0x5c).toByte() }, 0)) }
    }

    fun of(message: ByteArray): IntArray = finish(digest(inner.copyOf(), message, 64))

    /** The same for a message that is a digest itself, which is all but the first turn. */
    fun ofDigest(message: IntArray): IntArray = finish(short(inner, message))

    private fun finish(digest: IntArray) = short(outer, digest)

    private fun short(start: IntArray, message: IntArray): IntArray {
        for (i in 0 until 5) block[i] = message[i]
        block[5] = 0x80000000.toInt()
        for (i in 6 until 15) block[i] = 0
        block[15] = (64 + 20) * 8
        return start.copyOf().also { mix(it, block) }
    }

    private fun digest(state: IntArray, message: ByteArray, before: Int): IntArray {
        val whole = ByteArray((message.size + 9 + 63) / 64 * 64)
        message.copyInto(whole)
        whole[message.size] = 0x80.toByte()
        val bits = (before + message.size) * 8
        for (i in 0 until 4) whole[whole.size - 1 - i] = (bits shr (8 * i)).toByte()
        for (at in whole.indices step 64) mix(state, words(whole, at))
        return state
    }

    private fun words(from: ByteArray, at: Int) = IntArray(16) { i ->
        var word = 0
        for (k in 0 until 4) word = (word shl 8) or (from[at + i * 4 + k].toInt() and 0xff)
        word
    }

    private fun bytes(digest: IntArray) = ByteArray(20) { (digest[it / 4] shr (24 - 8 * (it % 4))).toByte() }

    private fun mix(state: IntArray, message: IntArray) {
        val w = words
        for (i in 0 until 16) w[i] = message[i]
        for (i in 16 until 80) w[i] = (w[i - 3] xor w[i - 8] xor w[i - 14] xor w[i - 16]).rotateLeft(1)
        var a = state[0]
        var b = state[1]
        var c = state[2]
        var d = state[3]
        var e = state[4]
        for (i in 0 until 80) {
            val f = when {
                i < 20 -> ((b and c) or (b.inv() and d)) + 0x5A827999
                i < 40 -> (b xor c xor d) + 0x6ED9EBA1
                i < 60 -> ((b and c) or (b and d) or (c and d)) + 0x8F1BBCDC.toInt()
                else -> (b xor c xor d) + 0xCA62C1D6.toInt()
            }
            val next = a.rotateLeft(5) + f + e + w[i]
            e = d
            d = c
            c = b.rotateLeft(30)
            b = a
            a = next
        }
        state[0] += a
        state[1] += b
        state[2] += c
        state[3] += d
        state[4] += e
    }
}
