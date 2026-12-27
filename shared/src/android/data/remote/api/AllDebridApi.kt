package com.nuvio.tv.data.remote.api

import jvm.*

import com.nuvio.tv.data.remote.dto.AllDebridDelayedDto
import com.nuvio.tv.data.remote.dto.AllDebridEnvelopeDto
import com.nuvio.tv.data.remote.dto.AllDebridFilesDataDto
import com.nuvio.tv.data.remote.dto.AllDebridPinCheckDto
import com.nuvio.tv.data.remote.dto.AllDebridPinDto
import com.nuvio.tv.data.remote.dto.AllDebridUnlockDto
import com.nuvio.tv.data.remote.dto.AllDebridUploadDataDto
import com.nuvio.tv.data.remote.dto.AllDebridUserDataDto
import okhttp3.ResponseBody
import retrofit2.Response

interface AllDebridApi {
        suspend fun getPin(): Response<AllDebridEnvelopeDto<AllDebridPinDto>>

            suspend fun checkPin(
        check: String,
        pin: String
    ): Response<AllDebridEnvelopeDto<AllDebridPinCheckDto>>

        suspend fun getUser(
        authorization: String
    ): Response<AllDebridEnvelopeDto<AllDebridUserDataDto>>

            suspend fun uploadMagnets(
        authorization: String,
        magnets: List<String>
    ): Response<AllDebridEnvelopeDto<AllDebridUploadDataDto>>

        suspend fun listMagnets(
        authorization: String
    ): Response<ResponseBody>

            suspend fun magnetStatus(
        authorization: String,
        id: Long
    ): Response<ResponseBody>

            suspend fun magnetFiles(
        authorization: String,
        ids: List<Long>
    ): Response<AllDebridEnvelopeDto<AllDebridFilesDataDto>>

            suspend fun deleteMagnet(
        authorization: String,
        id: Long
    ): Response<AllDebridEnvelopeDto<Any>>

            suspend fun unlockLink(
        authorization: String,
        link: String
    ): Response<AllDebridEnvelopeDto<AllDebridUnlockDto>>

            suspend fun delayedLink(
        authorization: String,
        id: Long
    ): Response<AllDebridEnvelopeDto<AllDebridDelayedDto>>
}
