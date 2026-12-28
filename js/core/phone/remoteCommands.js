/** Everything a paired phone can ask of the TV (RemoteCommands.kt). Nothing here plays a title or changes a setting by itself. */
export const REMOTE_KEYS = { UP: 38, DOWN: 40, LEFT: 37, RIGHT: 39, OK: 13, BACK: 461 };
const LONGEST_TEXT = 120;
const LONGEST_ID = 200;
const LONGEST_SEEK_SECONDS = 600;

const within = (value, longest) => typeof value === "string" && value.length >= 1 && value.length <= longest;

/** Null for anything that is not exactly one known command within its limits. */
export function readRemoteCommand(sent) {
  if (!sent || typeof sent !== "object") return null;
  switch (sent.do) {
    case "hello":
    case "playPause":
      return { do: sent.do };
    case "text": {
      // eslint-disable-next-line no-control-regex
      const value = typeof sent.value === "string" ? sent.value.replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").trim() : "";
      return within(value, LONGEST_TEXT) ? { do: "text", value } : null;
    }
    case "seek":
      return Number.isInteger(sent.seconds) && sent.seconds !== 0 && Math.abs(sent.seconds) <= LONGEST_SEEK_SECONDS ? { do: "seek", seconds: sent.seconds } : null;
    case "key":
      return Object.prototype.hasOwnProperty.call(REMOTE_KEYS, sent.key) ? { do: "key", key: sent.key } : null;
    case "open":
      return within(sent.type, LONGEST_ID) && within(sent.id, LONGEST_ID) ? { do: "open", type: sent.type, id: sent.id } : null;
    default:
      return null;
  }
}
