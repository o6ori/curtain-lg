@file:JsModule("re2js")

package com.google.re2j

@JsName("RE2JS")
internal external class Linear {
    fun matcher(text: String): dynamic

    companion object {
        fun compile(source: String, flags: Int): Linear
    }
}
