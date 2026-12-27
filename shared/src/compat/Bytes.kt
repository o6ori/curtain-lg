package noble

import org.khronos.webgl.Int8Array
import org.khronos.webgl.Uint8Array

/** The same bytes, not a copy: Kotlin's are signed, the browser's libraries want them unsigned. */
fun ByteArray.unsigned(): Uint8Array = unsafeCast<Int8Array>().let { Uint8Array(it.buffer, it.byteOffset, it.length) }
fun Uint8Array.signed(): ByteArray = Int8Array(buffer, byteOffset, length).unsafeCast<ByteArray>()
