package com.nuvio.tv.data.remote.supabase

data class SupabaseProfilePinVerifyResult(val unlocked: Boolean = false, val retryAfterSeconds: Int = 0)
