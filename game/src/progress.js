// What a player has done so far: kilometres, days in a row, best times and medals. It is kept on the device, and on the website
// also with the account, so that a new phone goes on where the old one was. It only tells players about themselves: the server
// never uses it for a ranking.
//   { metres: { [device]: metres }, rode: [day, ...], best: { [`${day}.${level}`]: [seconds, medal, bike] }, bikes: { [bike]: day } }
// `bikes` are the local bikes collected, with the day of the city they were won on. Times from before 30 December 2026 may lack the bike.
// Every device adds to its own part, so two copies can always be put together, in any order and as often as you like.
import { MEDALS } from './medals.js';
                                          

const MOST = { devices: 50, rode: 2000, best: 2200, bikes: 100 }; // the latest stay, which is two years of playing everything
const RANKS = MEDALS.map(([name]) => name).reverse(); // a medal is kept as 1, 2 or 3, and 0 is none

const BIKE = /^[a-z]+(-[a-z]+)?$/; // also one this version of the game doesn't know yet

export const empty = ()           => ({ metres: {}, rode: [], best: {}, bikes: {} });

const whole = (n, most        ) => Number.isInteger(n) && n >= 0 && n <= most;
const entries = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o) : []);
const named = (bike        ) => typeof bike === 'string' && bike.length < 30 && BIKE.test(bike);
const latest = (list, most        ) => list.sort((a, b) => a - b).slice(-most);

// Only what makes sense, whatever came in
export function check(it)           {
  const best = entries(it?.best).filter(([at, v]) => /^\d{1,6}\.[1-9]$/.test(at) && Array.isArray(v) && v[0] > 0 && v[0] < 1e5 && whole(v[1], RANKS.length));
  return {
    metres: Object.fromEntries((entries(it?.metres)                      ).filter(([id, m]) => /^\w{1,16}$/.test(id) && whole(m, 1e9)).sort(([a], [b]) => (a < b ? -1 : 1)).slice(0, MOST.devices)),
    rode: latest([...new Set(Array.isArray(it?.rode) ? it.rode.filter((d) => whole(d, 1e6)) : [])], MOST.rode),
    best: Object.fromEntries(best.sort(([a], [b]) => (a       ) - (b       )).slice(-MOST.best).map(([at, [seconds, won, bike]]       ) => [at, named(bike) ? [seconds, won, bike] : [seconds, won]])),
    bikes: Object.fromEntries((entries(it?.bikes)                      ).filter(([id, day]) => named(id) && whole(day, 1e6)).sort(([a], [b]) => (a < b ? -1 : 1)).slice(0, MOST.bikes)),
  };
}

export function merge(a          , b          ) {
  const out = { metres: { ...a.metres }, rode: [...a.rode, ...b.rode], best: { ...a.best }, bikes: { ...a.bikes } };
  for (const [id, m] of Object.entries        (b.metres)) out.metres[id] = Math.max(m, out.metres[id] ?? 0);
  for (const [at, [seconds, won, bike]] of Object.entries     (b.best)) {
    const old = out.best[at] ?? [Infinity, 0];
    const by = seconds < old[0] ? bike : seconds > old[0] ? old[2] : [bike, old[2]].filter(Boolean).sort()[0];
    out.best[at] = [Math.min(seconds, old[0]), Math.max(won, old[1]), by];
  }
  for (const [id, day] of Object.entries        (b.bikes)) out.bikes[id] = Math.min(day, out.bikes[id] ?? Infinity);
  return check(out);
}

// `won` is the name of the medal, or null.
export const reached = (it, day, level, seconds        , won, bike         ) => merge(it, { ...empty(), best: { [`${day}.${level}`]: [Math.round(seconds * 100) / 100, RANKS.indexOf(won) + 1, bike] } });
export const rode = (it, day        ) => merge(it, { ...empty(), rode: [day] });
export const collected = (it, bike        , day        ) => merge(it, { ...empty(), bikes: { [bike]: day } });
export const farther = (it, device, metres        ) => merge(it, { ...empty(), metres: { [device]: (it.metres[device] ?? 0) + Math.round(metres) } });

export const metresOf = (it) => Object.values        (it.metres).reduce((sum, m) => sum + m, 0);
export const medalsOf = (it) => Object.values(it.best).filter(([, won]) => won).length;
export const medalName = (won        ) => RANKS[won - 1] ?? null;
export const timeOf = (it, day, level        ) => it.best[`${day}.${level}`]?.[0] ?? null;

// How many days in a row someone reached a goal, up to today or yesterday
export function streakOf(it, today        ) {
  const days = new Set(it.rode);
  let at = days.has(today) ? today : today - 1;
  let n = 0;
  while (days.has(at)) [n, at] = [n + 1, at - 1];
  return n;
}
