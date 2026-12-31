// Small sounds, made on the spot.
let audio = null;
let muted = false;

// Browsers allow sound only after a touch.
export function wake() {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
  } catch { /* no sound here */ }
}

export const mute = (on) => { muted = on; };

function tone(pitch, at, length, loud = 0.12, type = 'triangle', to = pitch) {
  const t = audio.currentTime + at;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(pitch, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(loud, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

const note = (n        ) => 440 * 2 ** (n / 12);
const SOUNDS = {
  green: (n) => tone(note(3 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n - 1)]), 0, 0.16, 0.07),
  wave: () => [3, 7, 10, 15].forEach((n, i) => tone(note(n), i * 0.06, 0.22, 0.09)),
  push: () => tone(note(5), 0, 0.2, 0.06, 'sine', note(17)),
  corner: () => tone(note(5), 0, 0.2, 0.04, 'sine', note(17)),
  dock: () => [5, 12].forEach((n, i) => tone(note(n), i * 0.07, 0.24, 0.07, 'sine', note(n + 7))),
  dots: () => [3, 10].forEach((n, i) => tone(note(n), i * 0.07, 0.08, 0.06, 'square')),
  treat: () => [15, 22].forEach((n, i) => tone(note(n), i * 0.09, 0.3, 0.12, 'sine')),
  stop: () => [7, 12, 19].forEach((n, i) => tone(note(n), i * 0.08, 0.3, 0.11)),
  join: () => [7, 12, 14].forEach((n, i) => tone(note(n), i * 0.07, 0.24, 0.1)),
  mass: () => [3, 7, 10, 15, 19, 22].forEach((n, i) => tone(note(n), 0.2 + i * 0.07, 0.35, 0.12)),
  cafe: () => [12, 8, 15].forEach((n, i) => tone(note(n), i * 0.1, 0.25, 0.08, 'sine')),
  red: () => tone(170, 0, 0.18, 0.07, 'triangle', 120),
  fact: () => [10, 17].forEach((n, i) => tone(note(n), i * 0.07, 0.22, 0.05, 'sine')),
  place: () => tone(note(7), 0, 0.12, 0.08, 'sine', note(14)),
  Gold: () => [3, 7, 10, 15, 10, 15, 19].forEach((n, i) => tone(note(n), i * 0.11, 0.4, 0.12)),
  Silver: () => [3, 7, 10, 15].forEach((n, i) => tone(note(n), i * 0.12, 0.4, 0.12)),
  Bronze: () => [3, 7, 10].forEach((n, i) => tone(note(n), i * 0.13, 0.4, 0.12)),
  home: () => [3, 7].forEach((n, i) => tone(note(n), i * 0.14, 0.35, 0.1)),
  spent: () => [3, -1, -5].forEach((n, i) => tone(note(n), i * 0.2, 0.35, 0.1)),
};

// What the phone does along with it, in milliseconds on, off, on
const BUZZ = { red: 35, treat: 15, dock: 15, wave: [15, 50, 25], stop: [20, 40, 20], join: 20, mass: [30, 50, 30, 50, 60], Gold: [30, 60, 30, 60, 80], Silver: [30, 60, 50], Bronze: 40 };

export function play(name        , value ) {
  if (!muted && BUZZ[name]) try { navigator.vibrate?.(BUZZ[name]); } catch { /* not in this frame */ }
  if (!audio || muted || audio.state !== 'running') return;
  SOUNDS[name]?.(value);
}
