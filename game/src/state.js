// Word Chain Rush — the rules engine: round state, word checks and scoring.
// Pure logic, no DOM here: render.js draws whatever this module reports.

import {
  CHAIN_BONUS_CAP,
  CHAIN_BONUS_PER_STEP,
  GOLD_LETTER_BONUS,
  LETTER_POINTS,
  MAX_STRIKES,
  MAX_WORD_LENGTH,
  MIN_WORD_LENGTH,
  ROUND_COUNT,
  ROUND_SECONDS,
  ROUND_TARGETS,
} from './config.js';
import { isKnownWord, wordsStartingWith } from './words.js';
import { makeRandom, pickOne } from './random.js';

/** The three screens the game shows. */
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Why a word was refused, shown to the player as feedback. */
export const REJECT_TOO_SHORT = 'too-short';
export const REJECT_NOT_A_WORD = 'not-a-word';
export const REJECT_WRONG_START = 'wrong-start';
export const REJECT_ALREADY_USED = 'already-used';

/** A fresh game: round 1, no score yet, waiting on the title screen. */
export function createGame(seed) {
  return {
    seed,
    screen: SCREEN_TITLE,
    round: 1,
    totalScore: 0,
    roundScore: 0,
    strikes: 0,
    streak: 0,
    bestStreak: 0,
    secondsLeft: ROUND_SECONDS,
    seedLetter: 'S',
    goldLetter: 'E',
    requiredLetter: 'S',
    wordsPlayed: [],
    usedWords: new Set(),
    current: '',
    message: '',
    messageKind: '',
    roundWon: false,
    roundsWon: 0,
    wordsTotal: 0,
    hintsLeft: 3,
    hintShown: false,
    inRound: false,
  };
}

/** Deal a round: fresh clock, fresh strikes, a seed letter and a gold letter. */
export function startRound(game, seedLetter) {
  const random = makeRandom(game.seed * 1000 + game.round * 17 + 3);
  game.roundScore = 0;
  game.strikes = 0;
  game.streak = 0;
  game.secondsLeft = ROUND_SECONDS;
  game.seedLetter = seedLetter;
  game.goldLetter = pickOne(random, 'AEIOU');
  game.requiredLetter = seedLetter;
  game.wordsPlayed = [];
  game.usedWords = new Set();
  game.current = '';
  game.message = `Round ${game.round}: start with ${seedLetter} — gold letter ${game.goldLetter} pays +${GOLD_LETTER_BONUS}!`;
  game.messageKind = 'info';
  game.roundWon = false;
  game.hintsLeft = 3;
  game.hintShown = false;
  game.inRound = true;
  game.screen = SCREEN_PLAY;
}

/** Start a whole new game from the title screen. */
export function startGame(game) {
  const random = makeRandom(game.seed);
  game.round = 1;
  game.totalScore = 0;
  game.roundsWon = 0;
  game.wordsTotal = 0;
  game.bestStreak = 0;
  game.inRound = false;
  // The seed letter comes from common letters only: a Q or X start would strand
  // a player with almost no opening words.
  startRound(game, pickOne(random, 'AEBCDGHLMNPRST'));
}

/** The target score for the current round. */
export function roundTarget(game) {
  return ROUND_TARGETS[Math.min(game.round, ROUND_COUNT) - 1];
}

/** Points for one word: letter values, plus gold-letter and chain bonuses. */
export function scoreWord(game, word) {
  const upper = word.toUpperCase();
  let letters = 0;
  let goldCount = 0;
  for (const ch of upper) {
    letters += LETTER_POINTS[ch.toLowerCase()] ?? 1;
    if (ch === game.goldLetter) goldCount += 1;
  }
  const chainBonus = Math.min(CHAIN_BONUS_CAP, CHAIN_BONUS_PER_STEP * Math.max(0, game.streak));
  return {
    letters,
    gold: goldCount * GOLD_LETTER_BONUS,
    chain: chainBonus,
    total: letters + goldCount * GOLD_LETTER_BONUS + chainBonus,
  };
}

/** Check a typed word against the rules; returns a reject reason or null. */
export function checkWord(game, word) {
  const lower = word.toLowerCase();
  if (lower.length < MIN_WORD_LENGTH) return REJECT_TOO_SHORT;
  if (!isKnownWord(lower)) return REJECT_NOT_A_WORD;
  if (lower[0] !== game.requiredLetter.toLowerCase()) return REJECT_WRONG_START;
  if (game.usedWords.has(lower)) return REJECT_ALREADY_USED;
  return null;
}

/** A player-friendly line for each reject reason. */
export function rejectMessage(reason, game) {
  switch (reason) {
    case REJECT_TOO_SHORT:
      return `Too short — words need ${MIN_WORD_LENGTH}+ letters.`;
    case REJECT_NOT_A_WORD:
      return 'Not in the word list — try another word.';
    case REJECT_WRONG_START:
      return `Must start with ${game.requiredLetter} — chain rule!`;
    case REJECT_ALREADY_USED:
      return 'Already played this round — find a new word.';
    default:
      return 'Nope — try again.';
  }
}

/**
 * Submit the typed word. On success it scores, extends the chain and may win the
 * round; on failure it costs a strike and may end the game. Returns the outcome.
 */
export function submitWord(game, rawWord) {
  const word = String(rawWord).trim().toLowerCase();
  if (game.screen !== SCREEN_PLAY || word.length === 0) return { accepted: false };
  const reason = checkWord(game, word);
  if (reason !== null) {
    game.strikes += 1;
    game.streak = 0;
    game.message = rejectMessage(reason, game);
    game.messageKind = 'bad';
    if (game.strikes >= MAX_STRIKES) {
      game.screen = SCREEN_OVER;
      game.roundWon = false;
      game.inRound = false;
    }
    return { accepted: false, reason };
  }
  const points = scoreWord(game, word);
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.roundScore += points.total;
  game.totalScore += points.total;
  game.wordsTotal += 1;
  game.usedWords.add(word);
  const lastLetter = word[word.length - 1].toUpperCase();
  game.wordsPlayed.push({ word: word.toUpperCase(), points });
  game.requiredLetter = lastLetter;
  game.current = '';
  const goldNote = points.gold > 0 ? ` Gold ${game.goldLetter} +${points.gold}!` : '';
  game.message = `+${points.total} — ${word.toUpperCase()}! Next word starts with ${lastLetter}.${goldNote}`;
  game.messageKind = 'good';
  if (game.roundScore >= roundTarget(game)) {
    game.roundWon = true;
    game.roundsWon += 1;
    game.screen = SCREEN_OVER;
    game.inRound = false;
  }
  return { accepted: true, points, word: word.toUpperCase() };
}

/** Move to the next round after a win, chaining from the last word's last letter. */
export function nextRound(game) {
  game.round += 1;
  const lastWord = game.wordsPlayed[game.wordsPlayed.length - 1];
  let seedLetter = lastWord ? lastWord.word[lastWord.word.length - 1] : game.requiredLetter;
  // A chained letter with almost no words would strand the player: re-seed
  // from the common letters instead and say so in the round message.
  let reseeded = false;
  if (wordsStartingWith(seedLetter).length < 10) {
    const random = makeRandom(game.seed * 1000 + game.round * 31 + 7);
    seedLetter = pickOne(random, 'AEBCDGHLMNPRST');
    reseeded = true;
  }
  startRound(game, seedLetter);
  if (reseeded) {
    game.message += ' (Chained letter was too thin — fresh common start.)';
  }
}

/** One second of clock. Returns true when time just ran out. */
export function tickClock(game) {
  if (game.screen !== SCREEN_PLAY) return false;
  game.secondsLeft -= 1;
  if (game.secondsLeft <= 0) {
    game.secondsLeft = 0;
    game.screen = SCREEN_OVER;
    game.roundWon = false;
    game.inRound = false;
    return true;
  }
  return false;
}

/** True when the game is over and the player won the whole game. */
export function gameWon(game) {
  return game.roundWon && game.round >= ROUND_COUNT;
}

/** True when the game is over and the player can still advance a round. */
export function canAdvance(game) {
  return game.screen === SCREEN_OVER && game.roundWon && game.round < ROUND_COUNT;
}
