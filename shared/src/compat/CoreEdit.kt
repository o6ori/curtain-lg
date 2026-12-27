package androidx.core.content

import android.content.SharedPreferences

inline fun SharedPreferences.edit(commit: Boolean = false, change: SharedPreferences.Editor.() -> Unit) = edit().apply(change).apply()
