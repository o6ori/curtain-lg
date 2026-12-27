package com.nuvio.tv.data.mediaserver

/** No media servers on LG. */
@kotlinx.serialization.Serializable
data class ServerItemRef(val connectionId: String, val itemId: String) {
    companion object {
        fun isServerId(id: String?): Boolean = false
    }
}

@kotlinx.serialization.Serializable
data class ServerPlaybackTarget(val item: ServerItemRef, val mediaSourceId: String?) {
    fun key(): String = "${item.connectionId}:${item.itemId}:${mediaSourceId.orEmpty()}"
}
