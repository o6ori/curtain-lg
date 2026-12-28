package androidx.lifecycle

/** What a page was opened with. */
class SavedStateHandle(private val given: Map<String, Any?> = emptyMap()) {
    @Suppress("UNCHECKED_CAST")
    operator fun <T> get(key: String): T? = given[key] as T?
}
