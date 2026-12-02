// Word Chain Rush — tiny synthesized sounds. WebAudio beeps only, no audio files.
// The first user gesture creates the audio context; before that every call is a no-op.

let context = null;
let muted = false;

/** Create the audio context on the first gesture (browsers demand one). */
export function unlockSound() {
  if (context === null) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
  }
  if (context !== null && context.state === 'suspended') void context.resume();
}

/** Toggle all sounds. Returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Play one short beep at `frequency` Hz for `duration` seconds. */
function beep(frequency, duration, type, volume) {
  if (muted || context === null) return;
  try {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

/** A good word: two rising notes. */
export function soundGood() {
  beep(660, 0.09, 'sine', 0.12);
  setTimeout(() => beep(880, 0.12, 'sine', 0.12), 70);
}

/** A rejected word: one low buzz. */
export function soundBad() {
  beep(160, 0.18, 'square', 0.06);
}

/** A round won: three rising notes. */
export function soundWin() {
  beep(523, 0.1, 'sine', 0.12);
  setTimeout(() => beep(659, 0.1, 'sine', 0.12), 90);
  setTimeout(() => beep(784, 0.16, 'sine', 0.12), 180);
}

/** A round lost: two falling notes. */
export function soundLose() {
  beep(330, 0.14, 'sine', 0.1);
  setTimeout(() => beep(220, 0.22, 'sine', 0.1), 120);
}
