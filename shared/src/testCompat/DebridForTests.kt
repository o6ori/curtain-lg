package com.nuvio.tv.core.debrid

import android.content.Context
import com.nuvio.tv.core.profile.ProfileManager
import com.nuvio.tv.data.local.DebridSettingsDataStore
import com.nuvio.tv.data.local.ProfileDataStoreFactory
import com.nuvio.tv.data.remote.api.AllDebridApi
import com.nuvio.tv.data.remote.api.RealDebridApiWeb
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.GlobalScope
import kotlinx.coroutines.launch
import retrofit2.WebHttp

@Suppress("OPT_IN_USAGE")
private fun store(): DebridSettingsDataStore {
    lg.Shelf.open(emptyMap()) { _, _ -> }
    val store = DebridSettingsDataStore(ProfileDataStoreFactory(), ProfileManager())
    GlobalScope.launch(Dispatchers.Unconfined) { store.setEnabled(true); store.setProviderApiKey(DebridProviders.ALL_DEBRID_ID, "ad_key") }
    return store
}

private fun accountsFor(api: AllDebridApi, store: DebridSettingsDataStore) =
    DebridAccounts(Context(), store, RealDebridApiWeb(WebHttp(), "https://rd.example/"), RealDebridAuth(), api)

internal fun accountsFor(api: AllDebridApi): DebridAccounts = accountsFor(api, store())

internal fun resolverFor(api: AllDebridApi): AllDebridDirectDebridResolver {
    val store = store()
    return AllDebridDirectDebridResolver(store, api, AllDebridFileSelector(), accountsFor(api, store))
}
