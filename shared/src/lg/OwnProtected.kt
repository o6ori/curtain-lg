package com.nuvio.tv.core.profile

import android.content.Context
import com.nuvio.tv.core.secret.SecretBox

/** One secret for each profile. See [SecretBox] for how far that goes on a TV without a safe place for keys. */
class ProtectedProfilePreferences(context: Context, name: String, keyAlias: String) {
    private val file = context.getSharedPreferences(name, Context.MODE_PRIVATE)
    fun read(profileId: Int): String? = SecretBox.device.open(file.getString("profile.$profileId", null)).ifEmpty { null }
    fun write(profileId: Int, value: String?) = file.edit().putString("profile.$profileId", value?.let(SecretBox.device::seal)).apply()
    fun clear() = file.edit().clear().apply()
}
