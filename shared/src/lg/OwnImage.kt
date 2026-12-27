package com.nuvio.tv.core.image

import java.net.URLEncoder

/** The address of a streaming service's card; the page draws it from the colour, the name and the scene in it. */
object ServiceCardArt {
    const val SCHEME = "nuvio-service-art"
    fun card(name: String, colour: Int, scene: String? = null): String = "$SCHEME://card/$colour/" + URLEncoder.encode(name) + part(scene)
    fun wide(colour: Int, scene: String? = null): String = "$SCHEME://wide/$colour/-" + part(scene)
    internal fun sceneOf(url: String): String? =
        url.removePrefix("$SCHEME://").split('/').getOrNull(3)?.let { java.net.URLDecoder.decode(it) }
    private fun part(scene: String?) = scene?.let { "/" + URLEncoder.encode(it) }.orEmpty()
}
