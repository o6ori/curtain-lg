package org.junit

/** JUnit's checks with its order of arguments. */
object Assert {
    private fun fail(note: String?, what: String): Nothing = throw AssertionError(listOfNotNull(note, what).joinToString(": "))
    fun fail(note: String? = null): Nothing = fail(note, "failed")

    fun assertTrue(value: Boolean) = assertTrue(null, value)
    fun assertTrue(note: String?, value: Boolean) { if (!value) fail(note, "expected true") }
    fun assertFalse(value: Boolean) = assertFalse(null, value)
    fun assertFalse(note: String?, value: Boolean) { if (value) fail(note, "expected false") }
    fun assertEquals(expected: Any?, actual: Any?) = assertEquals(null, expected, actual)
    fun assertEquals(note: String?, expected: Any?, actual: Any?) { if (expected != actual) fail(note, "expected <$expected> but was <$actual>") }
    fun assertEquals(expected: Long, actual: Long) = assertEquals(null, expected as Any?, actual as Any?)
    fun assertEquals(note: String?, expected: Long, actual: Long) = assertEquals(note, expected as Any?, actual as Any?)
    fun assertEquals(expected: Double, actual: Double, near: Double) { if (kotlin.math.abs(expected - actual) > near) fail(null, "expected <$expected> but was <$actual>") }
    fun assertEquals(expected: Float, actual: Float, near: Float) = assertEquals(expected.toDouble(), actual.toDouble(), near.toDouble())
    fun assertArrayEquals(expected: ByteArray?, actual: ByteArray?) = assertEquals(expected?.toList(), actual?.toList())
    fun assertNotEquals(other: Any?, actual: Any?) { if (other == actual) fail(null, "did not expect <$actual>") }
    fun assertNotEquals(note: String?, other: Any?, actual: Any?) { if (other == actual) fail(note, "did not expect <$actual>") }
    fun assertNull(value: Any?) = assertNull(null, value)
    fun assertNull(note: String?, value: Any?) { if (value != null) fail(note, "expected null but was <$value>") }
    fun assertNotNull(value: Any?) = assertNotNull(null, value)
    fun assertNotNull(note: String?, value: Any?) { if (value == null) fail(note, "expected something") }
    fun assertSame(message: String?, expected: Any?, actual: Any?) { if (expected !== actual) fail(message, "expected the same as <$expected>") }
    fun assertSame(expected: Any?, actual: Any?) { if (expected !== actual) fail(null, "expected the same as <$expected>") }
    fun assertNotSame(other: Any?, actual: Any?) { if (other === actual) fail(null, "expected another") }
    fun assertThrows(kind: jvm.Class<*>, block: () -> Unit) {
        try { block() } catch (problem: Throwable) { if (kind.kotlin.isInstance(problem)) return else throw problem }
        fail(null, "expected ${kind.simpleName}")
    }
}
