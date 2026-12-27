/**
 * The player of a watch party, seen from another thread. The page tells where its player stands ten times a second, as
 * often as the party looks; between two of these the position goes on by the clock. What the party orders is sent back,
 * and until the page has done it, what the page said before does not count.
 */
export const SAY_EVERY_MS = 100;

/** Reads the page's [player]; see playerParty.js. */
export const standOf = (player, done) => ({
  done,
  at: Date.now(),
  position: player.position(),
  duration: player.duration(),
  wantsToPlay: player.wantsToPlay(),
  buffering: player.buffering(),
  speedAllowed: player.speedAllowed(),
  away: player.away()
});

/** The player as the shared code wants it. [order] sends { order, act, value } to the page. */
export function partyMirror(first, order, now = Date.now) {
  let stand = first;
  let speed = 1;
  let orders = first.done;
  const position = () => {
    const runs = stand.wantsToPlay && !stand.buffering && !stand.away;
    const since = stand.position + (runs ? Math.max(0, now() - stand.at) * speed : 0);
    return Math.round(stand.duration > 0 ? Math.min(since, Math.max(stand.position, stand.duration)) : since);
  };
  const tell = (act, value, change) => {
    stand = { ...stand, position: position(), at: now(), ...change };
    order({ order: (orders += 1), act, value });
  };
  return {
    hear(next) {
      if (next.done >= orders) stand = next;
    },
    position,
    duration: () => stand.duration,
    wantsToPlay: () => stand.wantsToPlay,
    buffering: () => stand.buffering,
    speedAllowed: () => stand.speedAllowed,
    away: () => stand.away,
    play: () => tell("play", null, { wantsToPlay: true }),
    pause: () => tell("pause", null, { wantsToPlay: false }),
    seek: (ms) => tell("seek", ms, { position: ms }),
    speed: (x) => {
      tell("speed", x, {});
      speed = x;
    }
  };
}
