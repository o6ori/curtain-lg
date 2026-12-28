package java.io

open class IOException(message: String? = null, cause: Throwable? = null) : Exception(message, cause)
class FileNotFoundException(message: String? = null) : IOException(message)
class InterruptedIOException(message: String? = null) : IOException(message)

open class Reader(internal val text: String) : AutoCloseable {
    fun readText(): String = text
    override fun close() {}
}
class StringReader(text: String) : Reader(text)
class BufferedReader(text: String) : Reader(text) {
    fun <T> useLines(block: (Sequence<String>) -> T): T = block(text.lineSequence())
}
open class InputStream(internal val text: String) : AutoCloseable {
    override fun close() {}
}

/** A file is a named text in lg.Shelf. */
class File(path: String) {
    constructor(parent: File?, child: String) : this(parent?.path.orEmpty() + "/" + child)
    constructor(parent: String, child: String) : this("$parent/$child")

    val path: String = path.replace(DOUBLED, "/")
    val name: String get() = path.substringAfterLast('/')
    val parentFile: File? get() = path.substringBeforeLast('/', "").takeIf { it.isNotEmpty() }?.let { File(it) }

    fun mkdirs(): Boolean = true
    fun exists(): Boolean = lg.Shelf.read(KIND + path) != null || lg.Shelf.names("$KIND$path/").isNotEmpty()
    fun length(): Long = lg.Shelf.read(KIND + path)?.length?.toLong() ?: 0L
    fun readText(): String = lg.Shelf.read(KIND + path) ?: throw FileNotFoundException(path)
    fun readLines(): List<String> = readText().lines()
    fun writeText(text: String) = lg.Shelf.write(KIND + path, text)
    fun appendText(text: String) = writeText((lg.Shelf.read(KIND + path) ?: "") + text)
    fun delete(): Boolean = exists().also { lg.Shelf.write(KIND + path, null) }
    fun deleteRecursively(): Boolean {
        lg.Shelf.names("$KIND$path/").forEach { lg.Shelf.write(it, null) }
        delete()
        return true
    }
    fun listFiles(): Array<File> =
        lg.Shelf.names("$KIND$path/").map { it.removePrefix("$KIND$path/").substringBefore('/') }.distinct().map { File(this, it) }.toTypedArray()
    fun renameTo(target: File): Boolean {
        val text = lg.Shelf.read(KIND + path) ?: return false
        target.writeText(text)
        return delete()
    }

    private companion object {
        const val KIND = "file:"
        val DOUBLED = Regex("/{2,}")
    }
}
