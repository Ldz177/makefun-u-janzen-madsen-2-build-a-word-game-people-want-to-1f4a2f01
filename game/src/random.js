// Word Chain Rush — a tiny seeded random generator (mulberry32), so a screenshot
// scene with a fixed seed always deals the same letters and the same round.

/** Make a `() => number in [0, 1)` generator from an integer seed. */
export function makeRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one item from `items` using `random`. */
export function pickOne(random, items) {
  return items[Math.floor(random() * items.length)];
}

/** A random capital letter from A to Z. */
export function randomLetter(random) {
  return String.fromCharCode(65 + Math.floor(random() * 26));
}
