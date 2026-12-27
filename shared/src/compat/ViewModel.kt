package androidx.lifecycle

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel

abstract class ViewModel {
    internal val work = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    fun close() = work.cancel()
}

val ViewModel.viewModelScope: CoroutineScope get() = work
