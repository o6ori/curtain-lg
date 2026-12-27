package com.nuvio.tv.data.local

import kotlinx.coroutines.flow.Flow

class TraktAuthDataStore(val isEffectivelyAuthenticated: Flow<Boolean>)
