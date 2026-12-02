// Word Chain Rush — bootstrap: read ?shot= and ?seed=, build the game, wire the
// keyboard and the one-second clock, and paint the first frame. A ?shot= scene is
// staged once and frozen (no ticking clock), so a screenshot always catches it.

import { SCREEN_PLAY, createGame, tickClock } from './state.js';
import { bindInput } from './input.js';
import { buildKeyboard, renderGame } from './render.js';
import { stageShot } from './shots.js';
import { soundLose } from './sound.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

const game = createGame(seed);

buildKeyboard(
  (letter) => input.typeLetter(letter),
  () => input.submit(),
  () => input.clearWord(),
);
const input = bindInput(game, () => renderGame(game));

if (shot !== null) {
  stageShot(shot, game);
  renderGame(game);
} else {
  renderGame(game);
  // The live clock: one second per tick, only while a round is being played.
  window.setInterval(() => {
    if (game.screen === SCREEN_PLAY) {
      const timedOut = tickClock(game);
      if (timedOut) soundLose();
      renderGame(game);
    }
  }, 1000);
}

// Keep the page from scrolling on spacebar while playing.
window.addEventListener('keydown', (event) => {
  if (event.key === ' ' && game.screen !== 'title') event.preventDefault();
});
