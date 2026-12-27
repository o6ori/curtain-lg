package java.util.concurrent.atomic

class AtomicReference<T>(private var value: T) {
    fun get(): T = value
    fun set(next: T) { value = next }
    fun getAndSet(next: T): T = value.also { value = next }
    fun compareAndSet(expected: T, next: T): Boolean = (value === expected).also { if (it) value = next }
    fun updateAndGet(change: (T) -> T): T = change(value).also { value = it }
}

class AtomicBoolean(private var value: Boolean = false) {
    fun get(): Boolean = value
    fun set(next: Boolean) { value = next }
    fun getAndSet(next: Boolean): Boolean = value.also { value = next }
    fun compareAndSet(expected: Boolean, next: Boolean): Boolean = (value == expected).also { if (it) value = next }
}

class AtomicInteger(private var value: Int = 0) {
    fun get(): Int = value
    fun set(next: Int) { value = next }
    fun incrementAndGet(): Int = ++value
    fun getAndIncrement(): Int = value++
    fun decrementAndGet(): Int = --value
    fun addAndGet(more: Int): Int { value += more; return value }
}

class AtomicLong(private var value: Long = 0) {
    fun get(): Long = value
    fun set(next: Long) { value = next }
    fun incrementAndGet(): Long = ++value
}
