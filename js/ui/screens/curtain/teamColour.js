/** A team's colour out of its badge, as TeamArt.kt takes it: the schedule names none. */
const SAMPLE = 48;
const DARK_ENOUGH = 0.11;
const BRIGHT_ENOUGH = 0.015;
export const NO_TEAM_COLOUR = "rgb(42,47,58)";

const linear = (part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const towards = (colour, end, share) => colour.map((part) => part + (end - part) * share);

/** [pixels] as a canvas gives them. The strongest hue counts; what is nearly black, white or grey does not. */
export function teamColour(pixels) {
  const hues = Array.from({ length: 12 }, () => [0, 0, 0, 0]);
  for (let at = 0; at < pixels.length; at += 4) {
    if (pixels[at + 3] < 128) continue;
    const [r, g, b] = [pixels[at] / 255, pixels[at + 1] / 255, pixels[at + 2] / 255];
    const high = Math.max(r, g, b);
    const delta = high - Math.min(r, g, b);
    if (high < 0.12 || delta < 0.08 || delta / high < 0.18) continue;
    const turn =
      high === r ? (g - b) / delta : high === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
    const hue = hues[Math.min(11, Math.floor(((turn * 60 + 360) % 360) / 30))];
    const weight = (delta / high) ** 2 * high;
    [weight, r * weight, g * weight, b * weight].forEach((more, part) => (hue[part] += more));
  }
  const [weight, ...sums] = hues.reduce((best, hue) => (hue[0] > best[0] ? hue : best));
  if (!weight) return NO_TEAM_COLOUR;
  let colour = sums.map((sum) => sum / weight);
  while (luminance(colour) < BRIGHT_ENOUGH) colour = towards(colour, 1, 0.08);
  // White words have to be readable on it.
  while (luminance(colour) > DARK_ENOUGH) colour = towards(colour, 0, 0.08);
  return `rgb(${colour.map((part) => Math.round(part * 255)).join(",")})`;
}

const known = new Map();

/** Asked for as data, because a page may not look into a picture of another address. */
async function read(logo) {
  const response = await fetch(logo, { credentials: "omit" });
  if (!response.ok) throw new Error(String(response.status));
  const address = URL.createObjectURL(await response.blob());
  try {
    const image = await new Promise((resolve, reject) => {
      const node = new Image();
      node.onload = () => resolve(node);
      node.onerror = reject;
      node.src = address;
    });
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SAMPLE;
    const brush = canvas.getContext("2d");
    brush.drawImage(image, 0, 0, SAMPLE, SAMPLE);
    return teamColour(brush.getImageData(0, 0, SAMPLE, SAMPLE).data);
  } finally {
    URL.revokeObjectURL(address);
  }
}

/** The colour if it is known already, else null and [then] is told once it is. */
export function colourOf(logo, then) {
  if (!logo) return NO_TEAM_COLOUR;
  const now = known.get(logo);
  if (typeof now === "string") return now;
  const asked = now || read(logo).catch(() => NO_TEAM_COLOUR);
  if (!now) {
    known.set(logo, asked);
    void asked.then((colour) => known.set(logo, colour));
  }
  void asked.then(then);
  return null;
}
