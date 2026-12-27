package dagger

import kotlin.reflect.KClass

annotation class Module(val includes: Array<KClass<*>> = [])
annotation class Binds
annotation class Provides

fun interface Lazy<T> {
    fun get(): T
}
