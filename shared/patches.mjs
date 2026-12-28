import { readFileSync } from "node:fs";

/** Changes to single files that no stand-in can make. Each must still find its text, or the copy fails. */
const keep = (start) => (text) => {
  const at = text.indexOf(start);
  if (at < 0) throw new Error(`nothing starts with ${start}`);
  const head = text.match(/^package .*$/m)[0];
  let depth = 0;
  for (let i = at; i < text.length; i += 1) {
    if (text[i] === "{") depth += 1;
    if (text[i] === "}" && (depth -= 1) === 0) return `${head}\n\n${text.slice(at, i + 1)}\n`;
  }
  throw new Error(`${start} never ends`);
};

/** The named pieces and nothing else, with the imports they need. */
const pieces = (starts, imports) => (text) => {
  const head = text.match(/^package .*$/m)[0];
  const found = starts.map((start) => {
    const at = text.indexOf(start);
    if (at < 0) throw new Error(`nothing starts with ${start}`);
    const end = text.indexOf("\n}\n", at);
    return text.slice(at, end + 3);
  });
  return `${head}\n\n${imports.map((name) => `import ${name}`).join("\n")}\n\n${found.join("\n")}`;
};

/** A test without the ones about what LG does not have, or that read a file of the Android project. */
const without = (...names) => (text) => names.reduce((left, name) => {
  const at = left.indexOf(`    fun \`${name}\``);
  if (at < 0) throw new Error(`no test called ${name}`);
  const start = left.lastIndexOf("    @Test", at);
  return left.slice(0, start) + left.slice(left.indexOf("\n    }\n", at) + 7);
}, text);

/** A view model without the Compose screen under it: up to [end], and [more] pieces from below. */
const untilScreen = (end, more = "") => (text) => {
  const at = text.indexOf(end);
  if (at < 0) throw new Error(`no ${end}`);
  return text.slice(0, at).replace(/^import (androidx\.(compose|activity|tv|hilt|lifecycle\.compose)|coil3|android\.text|java\.time\.format|com\.nuvio\.tv\.ui\.(components\.(?!posteroptions)|theme|v2|screens\.(detail|calendar))).*\n/gm, "")
    .replace(/^@OptIn\(.*\)\n(?=$)/gm, "").replace(/^private val \w+ = \d+\.dp\n/gm, "") + more;
};
export default {
  "core/aitranslate/TranslateConnectors.kt": (text) => {
    const part = (start) => {
      const at = text.indexOf(start);
      if (at < 0) throw new Error(`TranslateConnectors: no ${start}`);
      return text.slice(at, text.indexOf("\n    }\n", at) + 7);
    };
    return `package com.nuvio.tv.core.aitranslate

import com.nuvio.tv.core.scout.ask.*
import kotlinx.serialization.json.*

data class TranslateUsage(val inputTokens: Long, val outputTokens: Long)

/** Of the subtitle translation only what an answer costs, for the daily limit on asking. */
object TranslateModels {
${part("    fun microUsdPerToken(")}
${part("    fun costMicroUsd(")}}

object TranslateConnectors {
    private val json = Json { ignoreUnknownKeys = true; isLenient = true }

${part("    fun replyCostMicroUsd(")}
${part("    private fun reportedCost(")}
${part("    private fun usage(")}}
`;
  },
  "core/scout/ScoutMixLibrary.kt": [
    ["local().resources.getQuantityString(R.plurals.scout_mixes_name_more, more, first, second, more)", 'jvm.printf(lg.Texts.counted("scout_mixes_name_more", more), arrayOf(first, second, more))']
  ],
  "ui/screens/scout/ScoutCountryPage.kt": (text) => untilScreen("/** The country's name as Android")(text),
  "ui/screens/scout/ScoutReadyMixesPage.kt": (text) => untilScreen("@Composable\ninternal fun readyMixName")(text),
  "ui/screens/scout/ScoutMixOwnScreen.kt": (text) => untilScreen("/** The mix's name: the choices made")(text)
    .replace("private data class OwnLine", "internal data class OwnLine").replace("private fun ownLines", "internal fun ownLines"),
  "core/warnings/ContentWarnings.kt": (text) => text.slice(0, text.indexOf("@EntryPoint\n")).replace(/^import (androidx\.compose|dagger\.hilt\.(EntryPoint|InstallIn|components|internal|android\.EntryPoint)).*\n/gm, ""),
  "core/streamrules/SeaDexClient.kt": (text) => text.slice(0, text.indexOf("@Module\n")).replace(/^import (com\.nuvio\.tv\.core\.network|dagger|okhttp3\.Cache|java\.io\.File).*\n/gm, ""),
  "core/streamrules/StreamRulesSource.kt": (text) => text.slice(0, text.indexOf("@Module\n")),
  "data/repository/ArcDiagnostics.kt": pieces(["object ArcStreamPicks {"], ["java.text.SimpleDateFormat", "java.util.Date", "java.util.Locale"]),
  "data/simkl/SimklApiMetadata.kt": pieces(["class SimklApiConfiguration("], []),
  "core/streamrules/Patterns.kt": [["        override fun fillInStackTrace(): Throwable = this\n", ""]],
  // The LG player remembers its last link itself; the rules only need the shape of one.
  "data/local/StreamLinkCacheDataStore.kt": (text) => text.slice(0, text.indexOf("@Singleton\n")).replace(/^import .*\n/gm, ""),
  // LG always tells its language and country.
  "test/core/scout/ScoutRegionTest.kt": without("with no box region the old country from the app language is kept"),
  "test/core/scout/ask/AskEngineTest.kt": without("the search line waits for a sentence or an empty result", "a main service keeps no model from the phone form", "the phone form rejects bad input", "the state sent to the phone never holds a key"),
  "test/core/scout/sync/ScoutRatingSyncLogicTest.kt": without("ratings answers are read in every known shape", "request body carries ids, whole ratings and the date"),
  "test/core/party/Bip340Test.kt": [[/val stream = .*\n\s*return stream\.bufferedReader\(\)\.readLines\(\)/, () => `return """${readFileSync(new URL("test/bip340-test-vectors.csv", import.meta.url), "utf8").trim()}""".lines()`]],
  "test/core/tracking/TrackingMediaTest.kt": without("history marks without episode coordinates only pass for films"),
  "test/core/sports/SportsLinksTest.kt": (text) => without("a backup treats them as secrets")(text).replace(/^import com\.nuvio\.tv\.core\.backup.*\n/gm, "")
    .replace(/.*ShadowLog\.getLogs.*\n/, ""),
  "test/core/debrid/AllDebridDirectDebridResolverTest.kt": (text) => {
    const at = text.indexOf("    private fun dataStore()");
    const end = text.indexOf("    private fun stream()", at);
    if (at < 0 || end < 0) throw new Error("AllDebridDirectDebridResolverTest changed");
    return (text.slice(0, at) + "    private fun resolver(api: AllDebridApi): AllDebridDirectDebridResolver = resolverFor(api)\n\n    private fun accounts(api: AllDebridApi): DebridAccounts = accountsFor(api)\n\n" + text.slice(end))
      .replace(/^import io\.mockk.*\n/gm, "");
  },
  "test/ui/screens/player/SlowStartServerTest.kt": [["java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(json.toByteArray())", "(js(\"btoa\")(json) as String).replace('+', '-').replace('/', '_').trimEnd('=')"]],
  // A browser can't stop a pattern half way; the ones that could run on and on go to re2js (src/compat/Re2j.kt) instead.
  "test/core/streamrules/StreamReaderTest.kt": without("an expert pattern that runs out of time is refused on save and dropped after three time-outs"),
  "test/core/scout/ScoutLocalAwardsTest.kt": without("every new tile has enough titles in the bundled file"),

  // Which rows stand on which page. The large state of the Android screens stays behind.
  "ui/screens/home/HomeShelf.kt": (text) => text.slice(0, text.indexOf("\ninternal fun ModernHomePresentationState.onShelf"))
    .replace(/HOME\(Screen\.Home\.route\)/, 'HOME("home")').replace(/MOVIES\(Screen\.Movies\.route\)/, 'MOVIES("movies")')
    .replace(/SHOWS\(Screen\.Shows\.route\)/, 'SHOWS("shows")').replace(/^import com\.nuvio\.tv\.ui\.navigation\.Screen\n/m, ""),
  "ui/screens/home/HomeViewModelCatalogUtils.kt": pieces(
    ["internal fun disableHomeCatalogKey(", "internal fun isHomeCatalogDisabled(", "internal fun CatalogDescriptor.shouldShowOnHome()"],
    ["com.nuvio.tv.domain.model.*"]
  ),
  // Only the answer every service gives; the service itself is not part of Curtain for LG yet.
  "core/debrid/TorboxDirectDebridResolver.kt": keep("sealed class DirectDebridResolveResult"),
  "core/debrid/LinkSnappyDirectDebridResolver.kt": [["answer.request.url.isHttps", 'answer.request.url.startsWith("https://")']],
  "core/server/SetupServer.kt": keep("enum class SetupAnswer"),
  "core/tracking/TrackingProvider.kt": keep("enum class TrackingProviderId"),
  // The page keeps Trakt, Simkl and MDBList itself; of the trackers only AniList runs in here.
  "core/tracking/TrackingScrobbleCoordinator.kt": (text) => text.slice(0, text.indexOf("@Singleton\n")).replace(/^import .*\n/gm, ""),
  "core/tracking/TrackerMarkRetry.kt": (text) => text.slice(0, text.indexOf("@Singleton\nclass TrackerMarkRetry ")).replace("@androidx.annotation.Keep\n", "")
    .replace(/^import (android\.content|com\.google|com\.nuvio\.tv\.core\.profile|dagger|javax).*\n/gm, ""),
  "data/anilist/AniListTrackingProvider.kt": (text) => {
    const from = text.indexOf("@Singleton\nclass AniListTrackingProvider ");
    const to = text.indexOf("/** Marks set by hand,");
    const end = text.indexOf("@Singleton\nclass AniListRatings ");
    return (text.slice(0, from) + text.slice(to, end))
      .replace(/^import com\.nuvio\.tv\.core\.tracking\.(TrackingCapability|TrackingProvider|TrackingProviderDescriptor|TrackingRatingProvider|TrackingScrobbler)\n/gm, "");
  },
  "ui/navigation/KeptPages.kt": (text) => keep("internal object RemoteIdle")(text).replace(/^package .*$/m, "$&\n\nimport kotlinx.coroutines.delay"),
  // There is no Hilt here: the gate is set when Curtain starts.
  "data/local/HiddenTitlesStore.kt": (text) => text.slice(0, text.search(/\n@(dagger\.hilt\.)?EntryPoint\n|\n@EntryPoint\n/))
    .replace(/^import (androidx\.(compose|lifecycle)|dagger\.hilt|android\.content).*\n/gm, ""),
  // These parts of a title cross to the page; the whole of it does not.
  "domain/model/Meta.kt": [[/^data class (MetaLink|MetaBehaviorHints|MetaTrailer)\(/gm, "@kotlinx.serialization.Serializable\ndata class $1("]],
  "core/ratinglimit/RatingLimit.kt": [
    [/@dagger\.hilt\.EntryPoint\n[\s\S]*?\n}\n\n/, ""],
    [/dagger\.hilt\.android\.EntryPointAccessors.*/, "RatingLimits.gate"],
    [/fun ratingLimitGateOrNull\([\s\S]*?\n}\n/, "fun ratingLimitGateOrNull(context: android.content.Context): RatingLimitGate? = RatingLimits.gate\n"]
  ],
  // The store is made by hand in Core.kt.
  "core/profile/PinAsk.kt": (text) => text.slice(0, text.indexOf("@dagger.hilt.EntryPoint")),
  // The browser has these ready made and tested; the Fire TV app's own arithmetic would be too slow in a TV's browser.
  "core/party/Bip340.kt": (text) => `${text.match(/^package .*$/m)[0]}

import noble.signed
import noble.unsigned
import org.khronos.webgl.Uint8Array

internal object Bip340 {
    fun publicKey(secretKey: ByteArray): ByteArray = noble.schnorr.getPublicKey(secretKey.unsigned()).unsafeCast<Uint8Array>().signed()
    fun sign(message: ByteArray, secretKey: ByteArray, auxRand: ByteArray): ByteArray {
        require(auxRand.size == 32) { "aux rand must be 32 bytes" }
        return noble.schnorr.sign(message.unsigned(), secretKey.unsigned(), auxRand.unsigned()).unsafeCast<Uint8Array>().signed()
    }
    fun verify(message: ByteArray, publicKey: ByteArray, signature: ByteArray): Boolean =
        publicKey.size == 32 && signature.size == 64 &&
            runCatching { noble.schnorr.verify(signature.unsigned(), message.unsigned(), publicKey.unsigned()) as Boolean }.getOrDefault(false)
    /** x coordinate of secret × the point with x-only [publicKey]; the same from either side of a pair. */
    fun sharedX(secretKey: ByteArray, publicKey: ByteArray): ByteArray? = if (publicKey.size != 32) null else runCatching {
        noble.secp256k1.getSharedSecret(secretKey.unsigned(), (byteArrayOf(2) + publicKey).unsigned()).unsafeCast<Uint8Array>().signed().copyOfRange(1, 33)
    }.getOrNull()
}
`,
  "core/party/PartyCrypto.kt": [
    [/internal fun pbkdf2\([\s\S]*?\n    }\n/, `internal fun pbkdf2(password: ByteArray, salt: ByteArray, iterations: Int, length: Int): ByteArray {
        val options: dynamic = js("({})")
        options.c = iterations
        options.dkLen = length
        return noble.pbkdf2(noble.sha256, password.unsigned(), salt.unsigned(), options).signed()
    }
`],
    [/^import javax\.crypto\.Mac$/m, "import javax.crypto.Mac\nimport noble.signed\nimport noble.unsigned"],
    // Worked out ahead by the browser itself, off the page's thread; by hand it would stop a TV for seconds.
    ["fun deriveRoom(code: String, iterations: Int = KDF_ITERATIONS): PartyRoomKeys {\n", `/** Codes whose slow part was done ahead. */
    val ready = HashMap<String, ByteArray>()

    fun deriveRoom(code: String, iterations: Int = KDF_ITERATIONS): PartyRoomKeys {
`],
    [/String\((cipher\.doFinal\(raw, NONCE_BYTES, raw\.size - NONCE_BYTES\)), Charsets\.UTF_8\)/, "$1.decodeToString(throwOnInvalidSequence = true)"],
    ["val derived = pbkdf2(", "val derived = ready[code]?.takeIf { iterations == KDF_ITERATIONS } ?: pbkdf2("]
  ],
  "domain/model/Scout.kt": [[/private val picksOn: Boolean by lazy \{[\s\S]*?\n    }\n/, "private val picksOn = true\n"]],
  "core/streams/StreamRanking.kt": [
    ["match.group(1).toInt()", "match.group(1)!!.toInt()"],
    ["suffix.group(1)", "suffix.group(1).orEmpty()"],
    ["prefix.group(1)", "prefix.group(1).orEmpty()"]
  ]
};
