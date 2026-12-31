// A short diary of the game, kept on this device only, to find out why it stopped when nobody could watch.
// While the game runs it leaves a sign of life every few seconds. The next start tells from the last one how it ended.
import { VERSIONS } from './bridge.js';

const MOST = 80; // lines

const read = (key        ) => {
  try { return JSON.parse(localStorage.getItem(`bikerdemo.${key}`)); } catch { return null; }
};
const write = (key        , value) => {
  try { localStorage.setItem(`bikerdemo.${key}`, JSON.stringify(value)); } catch { /* storage off or full */ }
};

let pulse = null; // the latest sign of life: { at, what, left, hidden }

export function note(what, at = Date.now()) {
  const lines = read('log') ?? [];
  if (lines.at(-1)?.[1] === what) return; // the same trouble again and again fills no diary
  write('log', [...lines, [at, what]].slice(-MOST));
}

export const diary = () => (read('log') ?? []).map(([at, what]) => `${new Date(at).toLocaleString()}  ${what}`).join('\n');

// How a game ended, by its last sign of life: 'left' when the page was closed or loaded again, 'hidden' when it
// ended in the background, 'stopped' when it was in full view, and null if there was none
export const ending = (last) => (!last ? null : last.left ? 'left' : last.hidden ? 'hidden' : 'stopped');

export function beat(what) {
  pulse = { ...pulse, at: Date.now(), what };
  write('pulse', pulse);
}

// Returns how the last game ended.
export function begin() {
  const last = read('pulse');
  const end = ending(last);
  if (end) note(`${{ left: 'Page closed or loaded again', hidden: 'Ended in the background', stopped: 'STOPPED SUDDENLY' }[end]}, ${last.what}`, last.at);
  note(`Start, ${VERSIONS}, ${innerWidth} x ${innerHeight} at ${devicePixelRatio}, ${navigator.userAgent}`);
  pulse = { at: Date.now(), what: 'start', left: false, hidden: document.hidden };
  write('pulse', pulse);
  const mark = (change) => { pulse = { ...pulse, at: Date.now(), ...change }; write('pulse', pulse); };
  addEventListener('pagehide', () => mark({ left: true }));
  addEventListener('pageshow', () => mark({ left: false }));
  document.addEventListener('visibilitychange', () => mark({ hidden: document.hidden }));
  addEventListener('error', (e) => note(`Error: ${e.error?.stack ?? e.message}`));
  addEventListener('unhandledrejection', (e) => note(`Error: ${e.reason?.stack ?? e.reason}`));
  return end;
}
