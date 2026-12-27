package com.nuvio.tv.data.remote.dto

import jvm.*


@kotlinx.serialization.Serializable
data class AddonManifestDto(
    @kotlinx.serialization.SerialName("id") val id: String,
    @kotlinx.serialization.SerialName("name") val name: String,
    @kotlinx.serialization.SerialName("version") val version: String,
    @kotlinx.serialization.SerialName("description") val description: String? = null,
    @kotlinx.serialization.SerialName("logo") val logo: String? = null,
    @kotlinx.serialization.SerialName("background") val background: String? = null,
    @kotlinx.serialization.SerialName("catalogs") val catalogs: List<CatalogDescriptorDto> = emptyList(),
    @kotlinx.serialization.SerialName("resources") val resources: List<@kotlinx.serialization.Contextual Any> = emptyList(),
    @kotlinx.serialization.SerialName("types") val types: List<String> = emptyList(),
    @kotlinx.serialization.SerialName("idPrefixes") val idPrefixes: List<String> = emptyList(),
    @kotlinx.serialization.SerialName("behaviorHints") val behaviorHints: AddonBehaviorHintsDto? = null,
    @kotlinx.serialization.SerialName("stremioAddonsConfig") val stremioAddonsConfig: StremioAddonsConfigDto? = null,
    @kotlinx.serialization.SerialName("language") val language: String? = null,
    @kotlinx.serialization.SerialName("configVersion") val configVersion: Long? = null,
    @kotlinx.serialization.SerialName("_timestamp") val timestamp: Long? = null
)

@kotlinx.serialization.Serializable
data class CatalogDescriptorDto(
    @kotlinx.serialization.SerialName("type") val type: String,
    @kotlinx.serialization.SerialName("id") val id: String,
    @kotlinx.serialization.SerialName("name") val name: String,
    @kotlinx.serialization.SerialName("extra") val extra: List<@kotlinx.serialization.Contextual Any>? = null,
    @kotlinx.serialization.SerialName("pageSize") val pageSize: Int? = null,
    @kotlinx.serialization.SerialName("showInHome") val showInHome: Boolean? = null,
    @kotlinx.serialization.SerialName("extraSupported") val extraSupported: List<String>? = null,
    @kotlinx.serialization.SerialName("extraRequired") val extraRequired: List<String>? = null
)

@kotlinx.serialization.Serializable
data class AddonBehaviorHintsDto(
    @kotlinx.serialization.SerialName("configurable") val configurable: Boolean? = null,
    @kotlinx.serialization.SerialName("configurationRequired") val configurationRequired: Boolean? = null,
    @kotlinx.serialization.SerialName("newEpisodeNotifications") val newEpisodeNotifications: Boolean? = null
)

@kotlinx.serialization.Serializable
data class StremioAddonsConfigDto(
    @kotlinx.serialization.SerialName("issuer") val issuer: String? = null,
    @kotlinx.serialization.SerialName("signature") val signature: String? = null
)
