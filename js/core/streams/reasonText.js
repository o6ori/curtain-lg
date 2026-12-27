import { I18n } from "../../i18n/index.js";

/**
 * The words for what the shared code answers about a source (tier and reasons): the Fire TV app's ReasonText.kt. Names of
 * formats stay as their makers write them.
 */
const SEPARATOR = " · ";
const NAMES = {
  HI10P: "Hi10P", Hi10p: "Hi10P", AV1: "AV1", HEVC: "HEVC", AVC: "H.264", VC1: "VC-1", VP9: "VP9", MPEG2: "MPEG-2", XVID_DIVX: "XviD and DivX",
  HDR10_PLUS: "HDR10+", HDR10: "HDR10", HLG: "HLG", TRUEHD: "Dolby TrueHD", ATMOS: "Atmos", DTS_X: "DTS:X", DTS_HD_MA: "DTS-HD MA", DTS: "DTS",
  DDP: "Dolby Digital Plus", DD: "Dolby Digital", AAC: "AAC", OPUS: "Opus", FLAC: "FLAC", PCM: "PCM", REMUX: "Remux", BLURAY: "Blu-ray",
  WEB_DL: "WEB-DL", WEBRIP: "WEBRip", HDTV: "HDTV", DVD: "DVD", IMAX: "IMAX", OPEN_MATTE: "Open Matte", REPACK: "REPACK"
};
const TRAITS = {
  DV_ONLY: "dv_only", DV_HDR10: "dv_hdr10", CAM: "cam", TELESYNC: "telesync", SCREENER: "screener", THREE_D: "three_d", AI_UPSCALE: "ai_upscale",
  HARDCODED_SUBS: "hardcoded_subs", SAMPLE: "sample", DISC_IMAGE: "disc_image", EXTENDED: "extended", DUBBED: "dubbed", MULTI: "multi", Sdr: "sdr",
  Interlaced: "interlaced", HighFrameRate: "high_frame_rate", ReadyToPlay: "ready", UnknownGroup: "unknown_group", OriginalLanguage: "original_language"
};
const PLAIN = {
  REMUX: "remux", DOLBY_VISION: "dolby_vision", PLAYS_AS_HDR10: "plays_as_hdr10", HDR10_PLUS: "hdr10_plus", HDR10: "hdr10", ATMOS: "atmos",
  CORE_TRACK: "core_track", STEREO: "stereo", READY_TO_PLAY: "ready", NEEDS_DOWNLOAD: "needs_download", MAY_BUFFER: "may_buffer",
  DEBRID_MAY_REFUSE: "debrid_may_refuse", INCOMPLETE_PACK: "incomplete_pack", UNTRUSTED_4K_ENCODE: "untrusted_4k_encode", PINNED: "pinned",
  DOLBY_VISION_ONLY: "dolby_vision_only"
};
const WITH_WORD = { FITS_SPEED: "fits_speed", SOURCE_PRIORITY: "source_priority", ADDON_ORDER: "addon_order" };
const WITH_TRAIT = {
  PREFERRED: "preferred", NEVER_CHOICE: "never", MISSING_MUST: "missing_must", FAILS_ON_THIS_TV: "fails_on_tv", SLOW_ON_THIS_TV: "slow_on_tv"
};
const TIERS = { BEST: "best", GOOD: "good", MAY_BUFFER: "may_buffer", OTHER: "other", HIDDEN_BY_STYLE: "hidden_style", HIDDEN_FOR_TV: "hidden_tv" };

const say = (key, args = []) => I18n.t(key, args);
const why = (key, ...args) => say(`stream_reason_${key}`, args);

function resolution(p) {
  const lines = Number.parseInt(p, 10);
  if (!lines) return "";
  return lines >= 2160 ? why("resolution_4k") : why("resolution_p", String(lines));
}

function trait(arg) {
  if (!arg) return "";
  if (NAMES[arg]) return NAMES[arg];
  if (TRAITS[arg]) return say(`stream_trait_${TRAITS[arg]}`);
  if (arg === "Stereo") return why("stereo");
  return /^\d+p$/.test(arg) ? resolution(arg) : arg;
}

/** "a group · a top remux group", from "group|LIST|tier". */
function trustedGroup(arg) {
  const [group, list, tier] = String(arg || "").split("|");
  if (!group || !list) return "";
  if (list === "GOOD_SMALL_FILES") return why("group", group, say("stream_trusted_small_files"));
  const place = Math.min(3, Math.max(1, Number.parseInt(tier, 10) || 3));
  return why("group", group, say(`stream_trusted_tier_${place}`, [say(`stream_trusted_list_${list.toLowerCase()}`)]));
}

export function reasonText({ kind, arg }) {
  if (PLAIN[kind]) return why(PLAIN[kind]);
  if (WITH_WORD[kind]) return arg ? why(WITH_WORD[kind], arg) : "";
  if (WITH_TRAIT[kind]) return arg ? why(WITH_TRAIT[kind], trait(arg)) : "";
  switch (kind) {
    case "RESOLUTION":
      return resolution(arg);
    case "LOSSLESS":
      return Number(arg) > 0 ? why("lossless_channels", Number(arg).toFixed(1)) : why("lossless");
    case "TRUSTED_GROUP":
      return trustedGroup(arg);
    case "SEADEX_BEST":
      return why(arg === "GROUP" ? "seadex_group" : "seadex_release");
    case "TOP_GROUP":
      return arg ? why("top_group", arg) : why("seadex_release");
    case "LOW_QUALITY_GROUP":
      return arg ? why("group", arg, why("low_quality")) : why("low_quality");
    case "SMALL_FOR_LABEL":
      return arg ? why("small_for_label_mbps", arg) : why("small_for_label");
    default:
      return "";
  }
}

/** The reasons in the engine's order, a remux folded into its resolution ("4K remux"), at most five. */
export function reasonLine(reasons = []) {
  const remux = reasons.some(({ kind }) => kind === "REMUX");
  const size = reasons.some(({ kind, arg }) => kind === "RESOLUTION" && arg);
  const parts = [];
  for (const reason of reasons) {
    if (reason.kind === "REMUX" && size) continue;
    let text = reasonText(reason);
    if (text && reason.kind === "RESOLUTION" && remux) text = why("resolution_remux", text);
    if (text && !parts.includes(text)) parts.push(text);
    if (parts.length === 5) break;
  }
  return parts.join(SEPARATOR);
}

/** How many, in the words the language has for that number. */
export function countText(name, count) {
  let form = count === 1 ? "one" : "other";
  try {
    form = new Intl.PluralRules(I18n.getLocale()).select(count);
  } catch (_) {
    // An engine without the rules of this language says it as in English.
  }
  const key = `${name}_${form}`;
  const text = say(key, [count]);
  return text && text !== key ? text : say(`${name}_other`, [count]);
}

/** The heading over a group of sources. */
export function tierText(tier, count = 0) {
  return TIERS[tier] ? say(`stream_tier_${TIERS[tier]}`, [count]) : "";
}

/** The line in a card: why the best one won, that a source may buffer, why one is hidden, and who else has it. */
export function cardReason({ tier, reasons = [], alsoOn = 0 } = {}) {
  const slow = reasons.some(({ kind }) => kind === "MAY_BUFFER");
  let text = "";
  if (tier === "BEST") {
    const line = reasonLine(reasons.filter(({ kind }) => kind !== "MAY_BUFFER"));
    text = line && `${why("why")}${SEPARATOR}${line}`;
  } else if (tier === "HIDDEN_BY_STYLE" || tier === "HIDDEN_FOR_TV") text = reasonLine(reasons);
  return [text, slow && !/^HIDDEN/.test(tier) && reasonText({ kind: "MAY_BUFFER" }), alsoOn && countText("stream_list_also_on", alsoOn)]
    .filter(Boolean)
    .join(SEPARATOR);
}
