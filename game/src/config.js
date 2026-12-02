// Word Chain Rush — game-wide constants: rounds, timer, targets, letter points.
// One clear job: every number the rules use lives here, so tuning never touches logic.

/** How many rounds a full game runs. */
export const ROUND_COUNT = 6;
/** Seconds on the clock each round. */
export const ROUND_SECONDS = 60;
/** Target score for each round, index 0 is round 1. */
export const ROUND_TARGETS = [40, 60, 80, 100, 120, 150];
/** Shortest word the game accepts. */
export const MIN_WORD_LENGTH = 3;
/** Longest word the list holds. */
export const MAX_WORD_LENGTH = 8;
/** Bad words in a row before the round is lost. */
export const MAX_STRIKES = 3;
/** Bonus points for each gold letter inside a played word. */
export const GOLD_LETTER_BONUS = 5;
/** Extra points per step of the unbroken chain, capped by CHAIN_BONUS_CAP. */
export const CHAIN_BONUS_PER_STEP = 2;
export const CHAIN_BONUS_CAP = 10;

/** Points per letter, Scrabble-style: common letters cheap, rare letters rich. */
export const LETTER_POINTS = {
  a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3,
  n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10,
};

/** Canvas-free layout: the page is DOM, sized for a desktop window. */
export const LAYOUT = {
  minWidth: 900,
  minHeight: 620,
};
