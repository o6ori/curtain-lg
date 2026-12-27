package javax.crypto

class KeyGenerator private constructor() {
    fun init(size: Int) = Unit
    fun generateKey(): Any = this
    companion object { fun getInstance(name: String) = KeyGenerator() }
}
