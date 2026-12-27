@file:JsModule("@noble/hashes/hmac.js")

package noble

import org.khronos.webgl.Uint8Array

external fun hmac(hash: dynamic, key: Uint8Array, message: Uint8Array): Uint8Array
