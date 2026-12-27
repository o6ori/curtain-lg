package com.nuvio.tv.data.remote.api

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
import retrofit2.*

class AllDebridApiWeb(private val http: WebHttp, private val base: String) : AllDebridApi {
    override suspend fun getPin(): Response<AllDebridEnvelopeDto<AllDebridPinDto>> =
        http.ask("GET", base, "v4.1/pin/get") {  }.answer<AllDebridEnvelopeDto<AllDebridPinDto>>()

    override suspend fun checkPin(check: String, pin: String): Response<AllDebridEnvelopeDto<AllDebridPinCheckDto>> =
        http.ask("POST", base, "v4/pin/check") { field("check", check); field("pin", pin) }.answer<AllDebridEnvelopeDto<AllDebridPinCheckDto>>()

    override suspend fun getUser(authorization: String): Response<AllDebridEnvelopeDto<AllDebridUserDataDto>> =
        http.ask("GET", base, "v4/user") { header("Authorization", authorization) }.answer<AllDebridEnvelopeDto<AllDebridUserDataDto>>()

    override suspend fun uploadMagnets(authorization: String, magnets: List<String>): Response<AllDebridEnvelopeDto<AllDebridUploadDataDto>> =
        http.ask("POST", base, "v4/magnet/upload") { header("Authorization", authorization); field("magnets[]", magnets) }.answer<AllDebridEnvelopeDto<AllDebridUploadDataDto>>()

    override suspend fun listMagnets(authorization: String): Response<ResponseBody> =
        http.ask("POST", base, "v4.1/magnet/status") { header("Authorization", authorization) }.raw()

    override suspend fun magnetStatus(authorization: String, id: Long): Response<ResponseBody> =
        http.ask("POST", base, "v4.1/magnet/status") { header("Authorization", authorization); field("id", id) }.raw()

    override suspend fun magnetFiles(authorization: String, ids: List<Long>): Response<AllDebridEnvelopeDto<AllDebridFilesDataDto>> =
        http.ask("POST", base, "v4/magnet/files") { header("Authorization", authorization); field("id[]", ids) }.answer<AllDebridEnvelopeDto<AllDebridFilesDataDto>>()

    override suspend fun deleteMagnet(authorization: String, id: Long): Response<AllDebridEnvelopeDto<Any>> =
        http.ask("POST", base, "v4/magnet/delete") { header("Authorization", authorization); field("id", id) }.answer<AllDebridEnvelopeDto<Any>>()

    override suspend fun unlockLink(authorization: String, link: String): Response<AllDebridEnvelopeDto<AllDebridUnlockDto>> =
        http.ask("POST", base, "v4/link/unlock") { header("Authorization", authorization); field("link", link) }.answer<AllDebridEnvelopeDto<AllDebridUnlockDto>>()

    override suspend fun delayedLink(authorization: String, id: Long): Response<AllDebridEnvelopeDto<AllDebridDelayedDto>> =
        http.ask("POST", base, "v4/link/delayed") { header("Authorization", authorization); field("id", id) }.answer<AllDebridEnvelopeDto<AllDebridDelayedDto>>()
}
