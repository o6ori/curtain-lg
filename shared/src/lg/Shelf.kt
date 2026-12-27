package lg

/**
 * Where the shared code keeps its files and settings. The page fills it from the TV's storage before the core starts and is
 * told of each change, so reading never has to wait.
 */
object Shelf {
    private val texts = HashMap<String, String>()
    private var changed: (String, String?) -> Unit = { _, _ -> }

    /** Counts how often it was filled, so what was read from the one before is forgotten. */
    internal var opened = 0
        private set

    fun open(saved: Map<String, String>, changed: (String, String?) -> Unit) {
        texts.clear()
        texts.putAll(saved)
        this.changed = changed
        opened += 1
    }

    fun read(name: String): String? = texts[name]
    fun names(start: String): List<String> = texts.keys.filter { it.startsWith(start) }
    fun write(name: String, text: String?) {
        if (texts[name] == text) return
        if (text == null) texts.remove(name) else texts[name] = text
        changed(name, text)
    }
}

object Assets {
    private val texts = HashMap<String, String>()
    private val names = HashSet<String>()

    fun put(path: String, text: String) { texts[path] = text }
    fun know(path: String) { names += path }
    fun text(path: String): String? = texts[path]
    fun list(folder: String): Array<String> =
        (texts.keys + names).filter { it.startsWith("$folder/") }.map { it.removePrefix("$folder/").substringBefore('/') }.distinct().toTypedArray()
}
