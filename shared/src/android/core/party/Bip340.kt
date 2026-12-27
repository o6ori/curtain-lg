package com.nuvio.tv.core.party

import jvm.*

import noble.signed
import noble.unsigned
import org.khronos.webgl.Uint8Array

internal object Bip340 {
    fun publicKey(secretKey: ByteArray): ByteArray = noble.schnorr.getPublicKey(secretKey.unsigned()).unsafeCast<Uint8Array>().signed()
    fun sign(message: ByteArray, secretKey: ByteArray, auxRand: ByteArray): ByteArray {
        require(auxRand.size == 32) { "aux rand must be 32 bytes" }
        return noble.schnorr.sign(message.unsigned(), secretKey.unsigned(), auxRand.unsigned()).unsafeCast<Uint8Array>().signed()
    }
    fun verify(message: ByteArray, publicKey: ByteArray, signature: ByteArray): Boolean =
        publicKey.size == 32 && signature.size == 64 &&
            runCatching { noble.schnorr.verify(signature.unsigned(), message.unsigned(), publicKey.unsigned()) as Boolean }.getOrDefault(false)
    /** x coordinate of secret × the point with x-only [publicKey]; the same from either side of a pair. */
    fun sharedX(secretKey: ByteArray, publicKey: ByteArray): ByteArray? = if (publicKey.size != 32) null else runCatching {
        noble.secp256k1.getSharedSecret(secretKey.unsigned(), (byteArrayOf(2) + publicKey).unsigned()).unsafeCast<Uint8Array>().signed().copyOfRange(1, 33)
    }.getOrNull()
}
