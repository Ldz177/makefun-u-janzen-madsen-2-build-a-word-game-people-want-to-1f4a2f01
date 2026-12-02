// Word Chain Rush — input: keyboard typing plus clicks on the on-screen keyboard
// and buttons. One clear job: turn keys and taps into game actions, nothing else.

import { MAX_WORD_LENGTH } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, canAdvance, nextRound, startGame, submitWord } from './state.js';
import { soundBad, soundGood, soundLose, soundWin, toggleMute, unlockSound } from './sound.js';

/**
 * Wire up the page's input. `game` is the state, `rerender` repaints after each action.
 * Returns a small handle the tests and the shot scenes use to drive the game.
 */
export function bindInput(game, rerender) {
  const current = () => game.current;

  function typeLetter(letter) {
    if (game.screen !== SCREEN_PLAY) return;
    if (game.current.length >= MAX_WORD_LENGTH) return;
    game.current += letter.toLowerCase();
    game.message = '';
    rerender();
  }

  function backspace() {
    if (game.screen !== SCREEN_PLAY) return;
    game.current = game.current.slice(0, -1);
    rerender();
  }

  function clearWord() {
    if (game.screen !== SCREEN_PLAY) return;
    game.current = '';
    rerender();
  }

  function submit() {
    if (game.screen !== SCREEN_PLAY) return;
    const word = game.current;
    if (word.length === 0) return;
    const outcome = submitWord(game, word);
    if (outcome.accepted) {
      soundGood();
      if (game.screen === SCREEN_OVER) soundWin();
    } else {
      soundBad();
      if (game.screen === SCREEN_OVER) soundLose();
    }
    rerender();
  }

  function advance() {
    if (game.screen !== SCREEN_OVER) return;
    if (canAdvance(game)) {
      nextRound(game);
      soundGood();
    } else {
      startGame(game);
    }
    rerender();
  }

  function start() {
    unlockSound();
    if (game.screen === SCREEN_TITLE) {
      startGame(game);
      rerender();
    }
  }

  document.addEventListener('keydown', (event) => {
    unlockSound();
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (game.screen === SCREEN_TITLE) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        start();
      }
      return;
    }
    if (game.screen === SCREEN_OVER) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        advance();
      }
      return;
    }
    if (/^[a-zA-Z]$/.test(event.key)) {
      event.preventDefault();
      typeLetter(event.key.toUpperCase());
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      backspace();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      submit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      clearWord();
    } else if (event.key === 'm' || event.key === 'M') {
      toggleMute();
    }
  });

  document.getElementById('start-button').addEventListener('click', start);
  document.getElementById('next-button').addEventListener('click', advance);
  document.getElementById('mute-button').addEventListener('click', () => {
    unlockSound();
    const muted = toggleMute();
    document.getElementById('mute-button').textContent = muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
  });
  document.getElementById('howto-button').addEventListener('click', () => {
    if (game.screen === SCREEN_PLAY) {
      game.screen = SCREEN_TITLE;
      rerender();
    }
  });

  return { typeLetter, backspace, clearWord, submit, advance, start, current };
}
