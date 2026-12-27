package com.nuvio.tv.data.remote.api

import jvm.*

import com.nuvio.tv.data.remote.dto.PremiumizeAccountInfoDto
import com.nuvio.tv.data.remote.dto.PremiumizeCacheCheckDto
import com.nuvio.tv.data.remote.dto.PremiumizeDeviceAuthorizationDto
import com.nuvio.tv.data.remote.dto.PremiumizeDeviceTokenDto
import com.nuvio.tv.data.remote.dto.PremiumizeDirectDownloadDto
import com.nuvio.tv.data.remote.dto.PremiumizeItemDetailsDto
import com.nuvio.tv.data.remote.dto.PremiumizeItemListAllDto
import retrofit2.Response

interface PremiumizeApi {
            suspend fun startDeviceAuthorization(
        responseType: String = "device_code",
        clientId: String
    ): Response<PremiumizeDeviceAuthorizationDto>

            suspend fun redeemDeviceAuthorization(
        grantType: String = "device_code",
        deviceCode: String,
        clientId: String
    ): Response<PremiumizeDeviceTokenDto>

        suspend fun accountInfo(
        authorization: String
    ): Response<PremiumizeAccountInfoDto>

        suspend fun listAllItems(
        authorization: String
    ): Response<PremiumizeItemListAllDto>

        suspend fun itemDetails(
        authorization: String,
        itemId: String
    ): Response<PremiumizeItemDetailsDto>

            suspend fun checkCache(
        authorization: String,
        items: List<String>
    ): Response<PremiumizeCacheCheckDto>

            suspend fun directDownload(
        authorization: String,
        source: String
    ): Response<PremiumizeDirectDownloadDto>
}
