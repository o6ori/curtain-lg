package android.content.res

import java.io.InputStream
import java.util.Locale

/** Data that ships with the app; lg.Assets is filled before the core starts. */
object AssetManager {
    fun open(path: String): InputStream = InputStream(lg.Assets.text(path) ?: throw java.io.FileNotFoundException(path))
    fun list(folder: String): Array<String> = lg.Assets.list(folder)
}

open class Resources(locale: () -> Locale) {
    val configuration = Configuration(locale)
    val displayMetrics = DisplayMetrics()

    companion object {
        /** In the language chosen in the app. */
        internal val app = Resources { Locale.getDefault() }
        /** As the TV itself is set, which also says where it stands. */
        private val system = Resources { Locale.forLanguageTag(js("typeof navigator !== 'undefined' && navigator.language || 'en-US'") as String) }
        fun getSystem(): Resources = system
    }
}

class DisplayMetrics {
    val widthPixels = 1920
    val heightPixels = 1080
    val density = 2f
}

class Configuration(private val locale: () -> Locale) {
    val locales: List<Locale> get() = listOf(locale())
}
