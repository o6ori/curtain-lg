package com.nuvio.tv.ui.screens.home

import jvm.*

import com.nuvio.tv.domain.model.*

internal fun disableHomeCatalogKey(
    addonBaseUrl: String,
    type: String,
    catalogId: String,
    catalogName: String
): String {
    return "${addonBaseUrl}_${catalogTypeKey(type)}_${catalogId}_${catalogName}"
}

internal fun isHomeCatalogDisabled(
    disabledHomeCatalogKeys: Set<String>,
    addonBaseUrl: String,
    addonId: String,
    type: String,
    catalogId: String,
    catalogName: String
): Boolean {
    if (disableHomeCatalogKey(addonBaseUrl, type, catalogId, catalogName) in disabledHomeCatalogKeys) {
        return true
    }
    // Backward compatibility with previously stored keys.
    return catalogRowLegacyKey(addonId, type, catalogId) in disabledHomeCatalogKeys
}

internal fun CatalogDescriptor.shouldShowOnHome(): Boolean {
    if (isSearchOnlyCatalog() || listsDebridFiles()) return false
    if (hasExplicitShowInHome) return showInHome
    return isHomeRequestEligible()
}
