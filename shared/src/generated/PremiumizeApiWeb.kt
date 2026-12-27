package com.nuvio.tv.data.remote.api

import com.nuvio.tv.data.remote.dto.PremiumizeAccountInfoDto
import com.nuvio.tv.data.remote.dto.PremiumizeCacheCheckDto
import com.nuvio.tv.data.remote.dto.PremiumizeDeviceAuthorizationDto
import com.nuvio.tv.data.remote.dto.PremiumizeDeviceTokenDto
import com.nuvio.tv.data.remote.dto.PremiumizeDirectDownloadDto
import com.nuvio.tv.data.remote.dto.PremiumizeItemDetailsDto
import com.nuvio.tv.data.remote.dto.PremiumizeItemListAllDto
import retrofit2.Response
import retrofit2.*

class PremiumizeApiWeb(private val http: WebHttp, private val base: String) : PremiumizeApi {
    override suspend fun startDeviceAuthorization(responseType: String, clientId: String): Response<PremiumizeDeviceAuthorizationDto> =
        http.ask("POST", base, "token") { field("response_type", responseType); field("client_id", clientId) }.answer<PremiumizeDeviceAuthorizationDto>()

    override suspend fun redeemDeviceAuthorization(grantType: String, deviceCode: String, clientId: String): Response<PremiumizeDeviceTokenDto> =
        http.ask("POST", base, "token") { field("grant_type", grantType); field("code", deviceCode); field("client_id", clientId) }.answer<PremiumizeDeviceTokenDto>()

    override suspend fun accountInfo(authorization: String): Response<PremiumizeAccountInfoDto> =
        http.ask("GET", base, "api/account/info") { header("Authorization", authorization) }.answer<PremiumizeAccountInfoDto>()

    override suspend fun listAllItems(authorization: String): Response<PremiumizeItemListAllDto> =
        http.ask("GET", base, "api/item/listall") { header("Authorization", authorization) }.answer<PremiumizeItemListAllDto>()

    override suspend fun itemDetails(authorization: String, itemId: String): Response<PremiumizeItemDetailsDto> =
        http.ask("GET", base, "api/item/details") { header("Authorization", authorization); query("id", itemId) }.answer<PremiumizeItemDetailsDto>()

    override suspend fun checkCache(authorization: String, items: List<String>): Response<PremiumizeCacheCheckDto> =
        http.ask("POST", base, "api/cache/check") { header("Authorization", authorization); field("items[]", items) }.answer<PremiumizeCacheCheckDto>()

    override suspend fun directDownload(authorization: String, source: String): Response<PremiumizeDirectDownloadDto> =
        http.ask("POST", base, "api/transfer/directdl") { header("Authorization", authorization); field("src", source) }.answer<PremiumizeDirectDownloadDto>()
}
