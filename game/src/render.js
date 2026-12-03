// Word Chain Rush — the renderer: paints the game state into the page's DOM.
// Every screen (title, play, over) is one panel in index.html; this module shows
// the right one and fills in the numbers, the chain banner, the word history and
// the feedback line, so a screenshot always reads at a glance.

import { ROUND_COUNT, ROUND_SECONDS } from './config.js';
import { canAdvance, gameWon, roundTarget } from './state.js';

const $ = (id) => document.getElementById(id);

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Build the clickable on-screen keyboard once. `onKey` gets each letter tapped. */
export function buildKeyboard(onKey, onEnter, onClear) {
  const board = $('keyboard');
  board.innerHTML = '';
  for (const letter of LETTERS) {
    const key = document.createElement('button');
    key.type = 'button';
    key.className = 'key';
    key.textContent = letter;
    key.dataset.letter = letter;
    key.addEventListener('click', () => onKey(letter));
    board.appendChild(key);
  }
  $('enter-key').addEventListener('click', onEnter);
  $('clear-key').addEventListener('click', onClear);
}

/** Show one panel and hide the others. */
function showPanel(name) {
  for (const panel of ['title-panel', 'play-panel', 'over-panel']) {
    $(panel).classList.toggle('hidden', panel !== `${name}-panel`);
  }
}

/** The current word as big letter tiles; empty slots show as faint dashes. */
function renderCurrentWord(game) {
  const row = $('current-word');
  row.innerHTML = '';
  const shown = game.current.toUpperCase();
  for (let index = 0; index < 8; index += 1) {
    const tile = document.createElement('span');
    tile.className = 'tile';
    const ch = shown[index] ?? '';
    tile.textContent = ch || '·';
    tile.classList.toggle('empty', ch === '');
    tile.classList.toggle('gold', ch === game.goldLetter);
    tile.classList.toggle('hint', game.hintShown && ch !== '');
    row.appendChild(tile);
  }
}

/** The list of words played this round, newest first, each with its points. */
function renderHistory(game) {
  const list = $('word-history');
  list.innerHTML = '';
  if (game.wordsPlayed.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'history-empty';
    empty.textContent = 'No words yet — type your first word below.';
    list.appendChild(empty);
    return;
  }
  for (const entry of [...game.wordsPlayed].reverse().slice(0, 9)) {
    const item = document.createElement('li');
    item.className = 'history-item';
    const word = document.createElement('span');
    word.className = 'history-word';
    word.textContent = entry.word;
    const points = document.createElement('span');
    points.className = 'history-points';
    points.textContent = `+${entry.points.total}`;
    item.append(word, points);
    list.appendChild(item);
  }
}

/** Strikes as three hearts: lost ones are grey and crossed. */
function renderStrikes(game) {
  const row = $('strikes');
  row.innerHTML = '';
  for (let index = 0; index < 3; index += 1) {
    const heart = document.createElement('span');
    heart.className = 'strike' + (index < game.strikes ? ' lost' : '');
    heart.textContent = index < game.strikes ? '✕' : '♥';
    row.appendChild(heart);
  }
}

/** The play screen: timer, scores, chain banner, tiles, history, feedback. */
function renderPlay(game) {
  $('round-label').textContent = `ROUND ${game.round} / ${ROUND_COUNT}`;
  $('score-value').textContent = String(game.totalScore);
  $('round-score-value').textContent = `${game.roundScore} / ${roundTarget(game)}`;
  const clock = $('clock-value');
  clock.textContent = `${game.secondsLeft}s`;
  clock.classList.toggle('low', game.secondsLeft <= 10);
  renderStrikes(game);
  $('required-letter').textContent = game.requiredLetter;
  $('gold-letter').textContent = game.goldLetter;
  $('streak-value').textContent = `CHAIN ×${game.streak}`;
  $('seed-letter').textContent = game.seedLetter;
  renderCurrentWord(game);
  renderHistory(game);
  $('hint-count').textContent = `(${game.hintsLeft})`;
  $('hint-key').disabled = game.hintsLeft <= 0;
  const message = $('feedback');
  message.textContent = game.message;
  message.className = `feedback ${game.messageKind}`;
  const progress = $('round-progress');
  progress.style.width = `${Math.min(100, (game.roundScore / roundTarget(game)) * 100)}%`;
  $('status').textContent = `Round ${game.round}: ${game.roundScore} of ${roundTarget(game)} points, ${game.secondsLeft} seconds left, ${game.strikes} strikes. Next word starts with ${game.requiredLetter}.`;
}

/** The end screen: win, round complete, or round lost, with stats and the next step. */
function renderOver(game) {
  const title = $('over-title');
  const detail = $('over-detail');
  const nextButton = $('next-button');
  if (gameWon(game)) {
    title.textContent = '🏆 YOU WIN — ALL 6 ROUNDS!';
    detail.textContent = `Final score ${game.totalScore} · ${game.wordsTotal} words · best chain ×${game.bestStreak}. The chain never broke you.`;
    nextButton.textContent = '↻ PLAY AGAIN';
  } else if (game.roundWon) {
    title.textContent = `✓ ROUND ${game.round} COMPLETE!`;
    detail.textContent = `Round score ${game.roundScore} · total ${game.totalScore} · best chain ×${game.bestStreak}. Next round starts with ${game.requiredLetter}.`;
    nextButton.textContent = 'NEXT ROUND →';
  } else if (game.strikes >= 3) {
    title.textContent = '✕ THREE STRIKES — ROUND LOST';
    detail.textContent = `Three bad words. Score ${game.totalScore} · round ${game.round} of ${ROUND_COUNT}. The chain is unforgiving — try again!`;
    nextButton.textContent = '↻ TRY AGAIN';
  } else {
    title.textContent = '⏱ TIME UP — ROUND LOST';
    detail.textContent = `You reached ${game.roundScore} of ${roundTarget(game)} points in round ${game.round}. Total ${game.totalScore} · ${game.wordsTotal} words played.`;
    nextButton.textContent = '↻ TRY AGAIN';
  }
  $('over-score').textContent = String(game.totalScore);
  $('over-words').textContent = String(game.wordsTotal);
  $('over-streak').textContent = `×${game.bestStreak}`;
  $('over-round').textContent = `${game.round} / ${ROUND_COUNT}`;
  nextButton.dataset.action = canAdvance(game) ? 'next' : 'again';
  $('status').textContent = `${title.textContent} Total score ${game.totalScore}.`;
}

/** Paint the whole game: the right panel for the current screen, filled in. */
export function renderGame(game) {
  if (game.screen === 'title') {
    showPanel('title');
    $('start-button').textContent = game.inRound
      ? `▶ RESUME ROUND ${game.round}`
      : `▶ START ROUND ${game.round}`;
    $('status').textContent = 'Word Chain Rush. How to play: every word must start with the last letter of the previous word.';
  } else if (game.screen === 'play') {
    showPanel('play');
    renderPlay(game);
  } else {
    showPanel('over');
    renderOver(game);
  }
  // The timer bar is only meaningful while playing.
  $('clock-bar').style.width = game.screen === 'play'
    ? `${(game.secondsLeft / ROUND_SECONDS) * 100}%`
    : '0%';
}
