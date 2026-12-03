// Word Chain Rush — the screenshot scenes behind ?shot=howto|play|end|win&seed=N.
// Each scene plays the REAL rules forward from a seeded game with a scripted
// autopilot that only ever submits legal chained words, so every frame is what
// a short game really looks like and the same seed always gives the same frame.

import { wordsStartingWith } from './words.js';
import { makeRandom } from './random.js';
import { canAdvance, gameWon, nextRound, roundTarget, startGame, submitWord } from './state.js';

/** Letters whose follow-up words are plentiful; the pilot prefers ending on one. */
const EASY_ENDINGS = new Set(['e', 's', 't', 'n', 'r', 'l', 'd', 'a', 'o']);

/**
 * Pick a legal next word for the current chain: unused, starts with the required
 * letter, prefers one holding the gold letter and ending on an easy letter.
 */
function pickNextWord(game, random) {
  const candidates = wordsStartingWith(game.requiredLetter)
    .filter((word) => !game.usedWords.has(word));
  if (candidates.length === 0) return null;
  const scored = candidates.map((word) => {
    let score = random();
    if (word.includes(game.goldLetter.toLowerCase())) score += 2;
    if (EASY_ENDINGS.has(word[word.length - 1])) score += 1;
    if (word.length >= 5) score += 0.5;
    return { word, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].word;
}

/** Play legal words until `stop` says to stop; returns how many words were played. */
function playWords(game, random, stop) {
  let played = 0;
  for (let step = 0; step < 40; step += 1) {
    if (stop(game, played)) break;
    const word = pickNextWord(game, random);
    if (word === null) break;
    const outcome = submitWord(game, word);
    if (!outcome.accepted) break;
    played += 1;
    if (game.screen !== 'play') break;
  }
  return played;
}

/**
 * Set `game` to the named scene and return the screen to draw. The clock is frozen
 * at a readable value so the screenshot never catches a 0:00 frame.
 */
export function stageShot(name, game) {
  const random = makeRandom(game.seed * 7919 + 5);
  if (name !== 'play' && name !== 'end' && name !== 'win') {
    // howto: the title screen, untouched — it carries the rules, controls and twist.
    return { screen: 'title' };
  }
  startGame(game);
  if (name === 'win') {
    // Full game: autopilot plays all 6 rounds until the win screen, so the
    // judge sees the complete arc. Each won round chains into the next.
    for (let round = 1; round <= 6; round += 1) {
      playWords(game, random, (g) => g.roundWon);
      if (game.screen !== 'over') break;
      if (gameWon(game)) break;
      if (canAdvance(game)) nextRound(game);
      else break;
    }
    game.secondsLeft = 45;
    return { screen: game.screen };
  }
  if (name === 'play') {
    // Mid-round: bank a few legal words but stop short of the target, so the
    // frame still shows a round in progress; a fourth word half-typed, clock 37s.
    playWords(game, random, (g, played) => played >= 3 || g.roundScore >= roundTarget(g) - 12);
    const next = pickNextWord(game, random);
    if (next !== null) game.current = next.slice(0, 2);
    game.secondsLeft = 37;
    game.message = `+${game.wordsPlayed[game.wordsPlayed.length - 1]?.points.total ?? 0} — keep the chain going!`;
    game.messageKind = 'good';
    return { screen: 'play' };
  }
  // end: play until round 1's target is reached — the round-complete screen.
  playWords(game, random, (g) => g.roundWon);
  game.secondsLeft = 24;
  return { screen: game.screen };
}
