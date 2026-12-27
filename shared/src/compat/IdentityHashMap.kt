package java.util

/** Keys count as the same only when they are the same object. */
class IdentityHashMap<K, V>(size: Int = 0) : AbstractMutableMap<K, V>() {
    private class Entry<K, V>(override val key: K, override var value: V) : MutableMap.MutableEntry<K, V> {
        override fun setValue(newValue: V): V = value.also { value = newValue }
    }
    private val map = js("new Map()")
    override val entries: MutableSet<MutableMap.MutableEntry<K, V>> = object : AbstractMutableSet<MutableMap.MutableEntry<K, V>>() {
        override val size: Int get() = map.size as Int
        override fun add(element: MutableMap.MutableEntry<K, V>): Boolean = throw UnsupportedOperationException()
        override fun iterator(): MutableIterator<MutableMap.MutableEntry<K, V>> =
            (js("Array").from(map.values()) as Array<MutableMap.MutableEntry<K, V>>).toMutableList().iterator()
    }
    override val size: Int get() = map.size as Int
    override fun containsKey(key: K): Boolean = map.has(key) as Boolean
    override fun get(key: K): V? = map.get(key).unsafeCast<Entry<K, V>?>()?.value
    override fun put(key: K, value: V): V? {
        val now = map.get(key).unsafeCast<Entry<K, V>?>() ?: return null.also { map.set(key, Entry(key, value)) }
        return now.setValue(value)
    }
    override fun remove(key: K): V? = get(key).also { map.delete(key) }
    override fun clear() { map.clear() }
}
