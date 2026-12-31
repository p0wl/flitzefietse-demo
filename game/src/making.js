// How the player drew and improved the way of a level: each finished change of the line or its jokers, and each try with
// its time. It is only for looking at (src/film.ts). The log a time is checked with is another one, in src/ride.ts.
//
// Stored as { v, roll, gold, start, goal, steps, tries }, small, as it is written at each change:
//   steps  [seconds since the step before, junctions kept at the start, junctions kept at the end, new ones between, jokers if they changed]
//   tries  [steps made before it, bike, milliseconds, 1 if it reached the goal]
//   roll, gold  the lights and pastries of a later level that day (src/rolls.ts), and its gold time: the game forgets those of past days
//   start, goal  of the first level, each [name, junction], if they aren't the city's usual ones
//   special  what else was special about the level that day, see SPECIAL in src/levels.ts
// `states` gives the steps back whole, as [seconds since the first, nodes, jokers], like the moves of a ride.
import { BIKES } from './ride.js';
                                        

export const MOST = 400; // steps
export const SIZE = 32000; // characters as JSON
const TRIES = 200;
const PAUSE = 3600; // seconds: a longer break counts as this long

export const blank = () => ({ v: 1, steps: [], tries: [] });

export function states({ steps }) {
  let [at, nodes, jokers] = [0, [], []];
  return steps.map(([after, head, tail, more, boosts]) => {
    at += after;
    nodes = [...nodes.slice(0, head), ...more, ...(tail ? nodes.slice(-tail) : [])];
    jokers = boosts ?? jokers;
    return [at, nodes, jokers];
  });
}

// Whether a log has the right shape. One from another player can hold anything, so this comes before `states`.
const NODES = 1500; // junctions of one way
const ALL = 250000; // of all ways together
const whole = (n        , most        ) => Number.isInteger(n) && n >= 0 && n <= most;
const joker = (b) => (b?.kind === 'light' ? whole(b.node, 1e7) : ['wind', 'smooth'].includes(b?.kind) && whole(b.from, 1e7) && whole(b.to, 1e7) && Number.isFinite(b.at) && b.at >= 0 && b.at < 1e5);
export function sound(log) {
  if (log?.v !== 1 || !Array.isArray(log.steps) || !Array.isArray(log.tries) || log.steps.length > MOST || log.tries.length > TRIES) return false;
  let [long, all] = [0, 0];
  for (const s of log.steps) {
    if (!Array.isArray(s) || !Number.isFinite(s[0]) || s[0] < 0 || !whole(s[1], long) || !whole(s[2], long - s[1])) return false;
    if (!Array.isArray(s[3]) || s[3].length > NODES || !s[3].every((n) => whole(n, 1e7))) return false;
    if (s[4] !== undefined && !(Array.isArray(s[4]) && s[4].length <= 3 && s[4].every(joker))) return false;
    long = s[1] + s[2] + s[3].length;
    all += long;
    if (!long || long > NODES || all > ALL) return false;
  }
  let last = 1;
  for (const t of log.tries) {
    if (!Array.isArray(t) || !whole(t[0], log.steps.length) || t[0] < last || !BIKES[t[1]] || !whole(t[2], 864e5) || ![0, 1].includes(t[3])) return false;
    [last] = t;
  }
  const end = (e) => e === undefined || (Array.isArray(e) && typeof e[0] === 'string' && e[0].length < 60 && whole(e[1], 1e7));
  return [log.gold, log.roll].every((n) => n === undefined || whole(n, 1e5)) && end(log.start) && end(log.goal);
}

const alike = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Only what a joker is, without anything the game may hang on to it
const plain = ({ kind, node, from, to, at }) => (kind === 'light' ? { kind, node } : { kind, from, to, at: Math.round(at * 100) / 100 });

function step(after, [, was, had]       , nodes          , jokers         ) {
  let [head, tail] = [0, 0];
  const least = Math.min(was.length, nodes.length);
  while (head < least && was[head] === nodes[head]) head++;
  while (tail < least - head && was.at(-1 - tail) === nodes.at(-1 - tail)) tail++;
  const out = [after, head, tail, nodes.slice(head, nodes.length - tail)];
  if (!alike(had, jokers)) out.push(jokers);
  return out;
}

export class Making {
                                                         

  // `log` is what `pack` gave, or null for a new one
  constructor(log) {
    this.log = sound(log) ? log : blank();
    this.last = states(this.log).at(-1) ?? [0, [], []];
    this.when = null; // the time of the last step in this visit
  }

  // The way as it is now. Returns whether it is new. `now` is in milliseconds.
  change(nodes          , boosts         , now) {
    const jokers = boosts.map(plain);
    if (nodes.length < 2 && !this.log.steps.length) return false; // nothing drawn yet
    if (alike(this.last[1], nodes) && alike(this.last[2], jokers)) return false;
    const after = this.when === null ? 0 : Math.max(0, Math.min(PAUSE, Math.round((now - this.when) / 100) / 10));
    this.when = now;
    this.log.steps.push(step(after, this.last, nodes, jokers));
    this.last = [this.last[0] + after, [...nodes], jokers];
    for (let n = 0; n < 5 && (this.log.steps.length > MOST || JSON.stringify(this.log).length > SIZE); n++) this.thin();
    return true;
  }

  tried(bike        , seconds        , done) {
    if (!this.log.steps.length) return;
    this.log.tries.push([this.log.steps.length, bike, Math.round(seconds * 1000), done ? 1 : 0]);
    if (this.log.tries.length > TRIES) this.log.tries.shift();
  }

  // Too long: leave out every second of the older steps, except those that were ridden.
  thin() {
    const all = states(this.log);
    const ridden = new Set(this.log.tries.map(([n]) => n - 1));
    const kept = all.map((_, i) => i).filter((i) => i === 0 || i % 2 || ridden.has(i) || i > all.length - 50);
    let before        = [0, [], []];
    this.log.steps = kept.map((i) => {
      const [at, nodes, jokers] = all[i];
      const out = step(Math.round((at - before[0]) * 10) / 10, before, nodes, jokers);
      before = all[i];
      return out;
    });
    const place = new Map(kept.map((i, k) => [i + 1, k + 1]));
    this.log.tries = this.log.tries.map(([n, ...rest]) => [place.get(n), ...rest]);
  }

  // Something to watch: at least one ride that reached the goal
  get worth() { return this.log.tries.some(([, , , done]) => done); }
}
