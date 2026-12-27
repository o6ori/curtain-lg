package com.nuvio.tv.data.simkl

import jvm.*



class SimklApiConfiguration(
    private val readClientId: () -> String,
    val appName: String,
    val appVersion: String,
    val baseUrl: String = "https://api.simkl.com"
) {
    constructor(clientId: String, appName: String, appVersion: String, baseUrl: String = "https://api.simkl.com") :
        this({ clientId }, appName, appVersion, baseUrl)

    val clientId: String get() = readClientId()
}
