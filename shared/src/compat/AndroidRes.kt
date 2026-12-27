package android.content.res

import java.io.InputStream
import java.util.Locale

/** Data that ships with the app; lg.Assets is filled before the core starts. */
object AssetManager {
    fun open(path: String): InputStream = InputStream(lg.Assets.text(path) ?: throw java.io.FileNotFoundException(path))
    fun list(folder: String): Array<String> = lg.Assets.list(folder)
}

object Resources {
    val configuration = Configuration()
    val displayMetrics = DisplayMetrics()
    fun getSystem(): Resources = this
}

class DisplayMetrics {
    val widthPixels = 1920
    val heightPixels = 1080
    val density = 2f
}

class Configuration {
    val locales: List<Locale> get() = listOf(Locale.getDefault())
}
