/** The picture of a streaming service, as ServiceCardArt.kt draws it: a scene under its colour, on the card with its name. */
const SCHEME = "nuvio-service-art://";
const MARGIN = 0.1;

export const isServiceArt = (url) => String(url || "").startsWith(SCHEME);

const decode = (text = "") => decodeURIComponent(text.replace(/\+/g, " "));

export function readServiceArt(url) {
  const [kind, colour, name, scene] = url.slice(SCHEME.length).split("/");
  const number = Number(colour);
  const where = decode(scene);
  return {
    card: kind === "card",
    colour: [(number >> 16) & 255, (number >> 8) & 255, number & 255],
    name: kind === "card" ? decode(name) : "",
    scene: where.startsWith("https://") ? where : ""
  };
}

const paint = ([r, g, b], share = 1, alpha = 1) => `rgba(${Math.floor(r * share)},${Math.floor(g * share)},${Math.floor(b * share)},${alpha})`;

/** A row of them comes at once; drawn one in each frame, no press has to wait for the whole row. */
let turn = Promise.resolve();
const myTurn = () => (turn = turn.then(() => new Promise((go) => requestAnimationFrame(() => setTimeout(go, 0)))));

/** [load] resolves with an image for an address, or null. */
export async function drawServiceArt(url, load) {
  const { card, colour, name, scene } = readServiceArt(url);
  const picture = scene ? await load(scene) : null;
  await myTurn();
  const canvas = document.createElement("canvas");
  const w = (canvas.width = card ? 400 : 960);
  const h = (canvas.height = card ? 600 : 540);
  const pen = canvas.getContext("2d");
  if (picture) {
    const scale = Math.max(w / picture.naturalWidth, h / picture.naturalHeight);
    const across = picture.naturalWidth * scale;
    const down = picture.naturalHeight * scale;
    pen.drawImage(picture, (w - across) / 2, (h - down) / 2, across, down);
    const rise = pen.createLinearGradient(0, h * 0.3, 0, h);
    rise.addColorStop(0, paint(colour, 0.55, 0));
    rise.addColorStop(1, paint(colour, 0.55));
    pen.fillStyle = rise;
    pen.fillRect(0, 0, w, h);
  } else {
    const ground = pen.createLinearGradient(0, 0, w, h);
    ground.addColorStop(0, paint(colour));
    ground.addColorStop(1, paint(colour, 0.22));
    pen.fillStyle = ground;
    pen.fillRect(0, 0, w, h);
    const light = pen.createRadialGradient(w * 0.85, h * 0.1, 0, w * 0.85, h * 0.1, Math.max(w, h) * 0.7);
    light.addColorStop(0, "rgba(255,255,255,0.27)");
    light.addColorStop(1, "rgba(255,255,255,0)");
    pen.fillStyle = light;
    pen.fillRect(0, 0, w, h);
  }
  // One word a line, as large as the longest allows.
  const words = name.split(" ").filter(Boolean);
  if (words.length) {
    const font = (size) => `700 ${size}px Figtree, Arial, sans-serif`;
    pen.font = font(100);
    const widest = Math.max(...words.map((word) => pen.measureText(word).width));
    const size = Math.min((100 * w * (1 - 2 * MARGIN)) / widest, w * 0.24);
    pen.font = font(size);
    pen.fillStyle = "#fff";
    words.forEach((word, at) => pen.fillText(word, w * MARGIN, h * 0.92 - size * 1.1 * (words.length - 1 - at)));
  }
  return canvas;
}
