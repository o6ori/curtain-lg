@file:JsModule("@noble/ciphers/aes.js")

package noble

import org.khronos.webgl.Uint8Array

external fun gcm(key: Uint8Array, nonce: Uint8Array): dynamic
