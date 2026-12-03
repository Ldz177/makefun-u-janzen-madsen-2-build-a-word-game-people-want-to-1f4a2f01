// Word Chain Rush — input: keyboard typing plus clicks on the on-screen keyboard
// and buttons. One clear job: turn keys and taps into game actions, nothing else.

import { MAX_WORD_LENGTH } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, canAdvance, nextRound, startGame, submitWord } from './state.js';
import { wordsStartingWith } from './words.js';
import { soundBad, soundGood, soundLose, soundWin, toggleMute, unlockSound } from './sound.js';

/** Keep the mute button's label in step with the real muted state. */
function updateMuteLabel(muted) {
  document.getElementById('mute-button').textContent = muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
}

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
    game.hintShown = false;
    game.message = '';
    rerender();
  }

  function backspace() {
    if (game.screen !== SCREEN_PLAY) return;
    game.current = game.current.slice(0, -1);
    game.hintShown = false;
    rerender();
  }

  function clearWord() {
    if (game.screen !== SCREEN_PLAY) return;
    game.current = '';
    game.hintShown = false;
    rerender();
  }

  function submit() {
    if (game.screen !== SCREEN_PLAY) return;
    const word = game.current;
    if (word.length === 0) return;
    game.hintShown = false;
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

  /**
   * Spend one hint (3 per round): suggest a legal next word as a ghost
   * suggestion in the tiles. The player still has to press PLAY to play it.
   */
  function hint() {
    if (game.screen !== SCREEN_PLAY) return;
    if (game.hintsLeft <= 0) {
      game.message = 'No hints left this round.';
      game.messageKind = 'bad';
      rerender();
      return;
    }
    const candidates = wordsStartingWith(game.requiredLetter)
      .filter((word) => !game.usedWords.has(word));
    if (candidates.length === 0) {
      game.message = 'No word exists for that letter — the chain is stuck.';
      game.messageKind = 'bad';
      rerender();
      return;
    }
    const gold = game.goldLetter.toLowerCase();
    const pick = candidates.find((word) => word.includes(gold)) ?? candidates[0];
    game.hintsLeft -= 1;
    game.current = pick;
    game.hintShown = true;
    game.message = `Hint: try ${pick.toUpperCase()} — press PLAY to play it. (${game.hintsLeft} hints left)`;
    game.messageKind = 'info';
    rerender();
  }

  function start() {
    unlockSound();
    if (game.screen === SCREEN_TITLE) {
      // A round in progress is only paused on the title screen: resume it
      // instead of starting over.
      if (game.inRound) {
        game.screen = SCREEN_PLAY;
      } else {
        startGame(game);
      }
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
    // Shift+M mutes: plain M must keep typing the letter M (common in words —
    // the first play-test showed M-as-mute swallowing the M in MACHINE), so
    // the mute shortcut needs the Shift modifier to avoid eating the letter.
    if ((event.key === 'm' || event.key === 'M') && event.shiftKey) {
      updateMuteLabel(toggleMute());
    } else if (/^[a-zA-Z]$/.test(event.key)) {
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
    }
  });

  document.getElementById('start-button').addEventListener('click', start);
  document.getElementById('next-button').addEventListener('click', advance);
  document.getElementById('mute-button').addEventListener('click', () => {
    unlockSound();
    updateMuteLabel(toggleMute());
  });
  document.getElementById('hint-key').addEventListener('click', hint);
  document.getElementById('howto-button').addEventListener('click', () => {
    if (game.screen === SCREEN_PLAY) {
      game.screen = SCREEN_TITLE;
      rerender();
    }
  });

  return { typeLetter, backspace, clearWord, submit, advance, start, hint, current };
}
