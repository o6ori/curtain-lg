/**
 * The base app draws one dp of the Fire TV app as two pixels of a 1920 wide screen. Curtain on the Fire TV draws its
 * interface at 75 percent and its text 1.18 times as large as that, and leaves posters as they are (UiScaleResolver.kt,
 * TEXT_SCALE in Type.kt). This brings the base app's stylesheets to the same sizes; Curtain's own already have them.
 */
export const INTERFACE = 0.75;
export const TEXT = 0.885;

/** Sized by the screen or by the picture, not by the interface: also on the Fire TV they are no smaller. */
const KEEPS_SIZE =
  /tizen|legacy-webos|home-|content-poster|poster-card|hero-media|backdrop|stream-route-(left|right|shell)|player-(ass|html)|subtitle-(overlay|cue)|loading-?(sprite|indicator|spinner)|skeleton-row|ambient-|#player\b|#videoPlayer|boot|sr-only/i;
const TEXT_PROPERTY = /^(font-size|line-height|letter-spacing)$|^--.*(text|font|line-height)|^--modern-hero-.*-size$|^--detail-(?!control).*-size$/;
const WHOLE_SCREEN = /^(100|50)v[wh]$/;

export function sizedValue(property, value) {
  const by = TEXT_PROPERTY.test(property) ? TEXT : INTERFACE;
  return value.replace(/(?<![\w#.-])(-?\d*\.?\d+)(px|vw|vh)\b/g, (length, amount, unit) => {
    // Hairlines stay hairlines.
    if (WHOLE_SCREEN.test(length) || (unit === "px" && Math.abs(amount) <= 2)) return length;
    return `${Number((amount * by).toFixed(4))}${unit}`;
  });
}

export function curtainSizePlugin() {
  return {
    postcssPlugin: "curtain-size",
    Once(root) {
      root.walkDecls((decl) => {
        let parent = decl.parent;
        while (parent && parent.type !== "root") {
          if (parent.type === "atrule" && parent.name === "font-face") return;
          if (KEEPS_SIZE.test(parent.selector || parent.params || "")) return;
          parent = parent.parent;
        }
        if (!/url\(/.test(decl.value)) decl.value = sizedValue(decl.prop, decl.value);
      });
    }
  };
}
curtainSizePlugin.postcss = true;
