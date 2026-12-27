/** What the source rules want to know about this TV, from webOS and from the engine. */

const text = (value) => String(value || "");

function parsed(value) {
  try {
    return typeof value === "string" ? JSON.parse(value) : value || {};
  } catch (_) {
    return {};
  }
}

const yes = (value) => value === true || value === "true";

/** [details] is webOS's own description of the device, [plays] says whether the engine plays a type. */
export function tvFacts(details = {}, plays = () => "") {
  const uhd = yes(details.uhd) || yes(details.UHD) || yes(details.uhd8K);
  const verdict = (type) => (plays(type) ? "PLAYS" : "NOT_CHECKED");
  return {
    dolbyVision: yes(details.dolbyVision),
    // Every UHD set of 2020 and later shows HDR10 and HLG. Older descriptions leave it out.
    hdr10: details.hdr10 === undefined ? uhd : yes(details.hdr10),
    hlg: details.hdr10 === undefined ? uhd : yes(details.hdr10),
    hdr10Plus: false,
    codecs: {
      AVC: "PLAYS",
      HEVC: verdict('video/mp4; codecs="hvc1.2.4.L153.B0"'),
      AV1: verdict('video/mp4; codecs="av01.0.12M.10"'),
      VP9: verdict('video/webm; codecs="vp9"')
    },
    dd: true,
    ddp: true
  };
}

export function readTvFacts(runtime = globalThis) {
  const video = runtime.document?.createElement?.("video");
  const plays = (type) => text(video?.canPlayType?.(type));
  const base = { ...parsed(runtime.PalmSystem?.deviceInfo), ...parsed(runtime.webOSSystem?.deviceInfo) };
  return new Promise((resolve) => {
    const finish = (more) => {
      clearTimeout(timer);
      resolve(tvFacts({ ...base, ...parsed(more) }, plays));
    };
    const timer = setTimeout(finish, 2000);
    if (typeof runtime.webOS?.deviceInfo !== "function") {
      finish();
      return;
    }
    try {
      runtime.webOS.deviceInfo(finish);
    } catch (_) {
      finish();
    }
  });
}
