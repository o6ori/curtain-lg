package java.util.concurrent

/** One thread, so the plain collections do. Like Java's, going over one while it changes must not fail. */
class ConcurrentHashMap<K, V>(private val map: MutableMap<K, V> = LinkedHashMap()) : MutableMap<K, V> by map {
    constructor(size: Int) : this(LinkedHashMap<K, V>(size))

    override val entries: MutableSet<MutableMap.MutableEntry<K, V>> get() = Copied(map.entries, { it.key }) { map.remove(it.key) }
    override val keys: MutableSet<K> get() = Copied(map.keys, { it }) { map.remove(it) }
    override val values: MutableCollection<V> get() = map.values.toMutableList()

    fun remove(key: K, value: V): Boolean = (map[key] == value).also { if (it) map.remove(key) }
    override fun toString(): String = map.toString()

    private class Copied<T>(private val live: MutableSet<T>, private val id: (T) -> Any?, private val drop: (T) -> Unit) : AbstractMutableSet<T>() {
        override val size: Int get() = live.size
        override fun add(element: T): Boolean = live.add(element)
        override fun contains(element: T): Boolean = live.contains(element)
        override fun remove(element: T): Boolean = live.contains(element).also { if (it) drop(element) }
        override fun iterator(): MutableIterator<T> {
            val items = live.toList().iterator()
            return object : MutableIterator<T> {
                private var last: T? = null
                override fun hasNext() = items.hasNext()
                override fun next(): T = items.next().also { last = it }

                @Suppress("UNCHECKED_CAST")
                override fun remove() = drop(last as T)
            }
        }
    }

    companion object {
        fun <T> newKeySet(): MutableSet<T> = LinkedHashSet()
    }
}

class ConcurrentLinkedQueue<T> : AbstractMutableList<T>() {
    private val items = ArrayDeque<T>()
    override val size: Int get() = items.size
    override fun get(index: Int): T = items[index]
    override fun set(index: Int, element: T): T = items.set(index, element)
    override fun add(index: Int, element: T) = items.add(index, element)
    override fun removeAt(index: Int): T = items.removeAt(index)
    fun poll(): T? = items.removeFirstOrNull()
    fun peek(): T? = items.firstOrNull()
}

enum class TimeUnit(private val ms: Double) {
    NANOSECONDS(0.000001), MICROSECONDS(0.001), MILLISECONDS(1.0), SECONDS(1_000.0), MINUTES(60_000.0), HOURS(3_600_000.0), DAYS(86_400_000.0);

    fun toMillis(count: Long): Long = (count * ms).toLong()
    fun toSeconds(count: Long): Long = toMillis(count) / 1000
    fun toDays(count: Long): Long = toMillis(count) / 86_400_000
}

class CopyOnWriteArrayList<T> : AbstractMutableList<T>() {
    private var items: List<T> = emptyList()
    override val size: Int get() = items.size
    override fun get(index: Int): T = items[index]
    override fun set(index: Int, element: T): T = items[index].also { items = items.toMutableList().apply { this[index] = element } }
    override fun add(index: Int, element: T) { items = items.toMutableList().apply { add(index, element) } }
    override fun removeAt(index: Int): T = items[index].also { items = items.toMutableList().apply { removeAt(index) } }
    override fun iterator(): MutableIterator<T> = items.toMutableList().iterator()
}

fun interface Executor {
    fun execute(command: jvm.Runnable)
}
