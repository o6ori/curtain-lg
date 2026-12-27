@file:JsModule("@noble/hashes/pbkdf2.js")

package noble

import org.khronos.webgl.Uint8Array

external fun pbkdf2(hash: dynamic, password: Uint8Array, salt: Uint8Array, options: dynamic): Uint8Array
