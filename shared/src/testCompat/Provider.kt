package androidx.test.core.app

/** Each test starts with nothing saved. */
object ApplicationProvider {
    fun getApplicationContext(): android.content.Context {
        lg.Shelf.open(emptyMap()) { _, _ -> }
        return android.content.Context()
    }
}
