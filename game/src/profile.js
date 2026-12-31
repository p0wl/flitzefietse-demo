// What the profile shows: the cities ridden, day by day, with times and medals, and the garage with the bikes of the cities.
// It reads only the player's progress (src/progress.ts), so the website can show somebody else's the same way.
import { cityOf as calendar, eventNameOf } from './calendar.js';
import { EVENTS, LEVELS } from './levels.js';
import { MEDALS } from './medals.js';
import { medalName, medalsOf, metresOf, streakOf } from './progress.js';

// Every local bike there is: { id, name, city, power, day }. `day` is the one it was collected on, or null while it is missing.
export const garage = (progress, bikes) => Object.entries     (bikes).filter(([, { city }]) => city)
  .map(([id, { name, city, power }]) => ({ id, name, city, power, day: progress.bikes[id] ?? null }))
  .sort((a, b) => (a.day ?? Infinity) - (b.day ?? Infinity) || 0);

// The days with a time or a bike, the latest first: { day, city, event, levels: [{ level, name, time, medal, bike }], bikes: [id] }
export function days(progress, bikes, cityOf = calendar) {
  const all = new Map          ();
  const at = (day) => {
    if (!all.has(day)) all.set(day, { day, city: cityOf(day), event: EVENTS[eventNameOf(day)] ?? null, levels: [], bikes: [] });
    return all.get(day);
  };
  for (const [name, [time, won, bike]] of Object.entries     (progress.best)) {
    const [day, level] = name.split('.').map(Number);
    if (level > 3) continue;
    const on = at(day);
    const event = on.event?.level === level && on.event.city === on.city ? on.event : null;
    on.levels.push({ level, name: event?.name ?? LEVELS[on.city]?.[level]?.name ?? 'Day ride', time, medal: medalName(won), bike: bikes[bike] ? bike : null });
  }
  for (const [id, day] of Object.entries(progress.bikes)) if (bikes[id]) at(day).bikes.push(id);
  for (const on of all.values()) on.levels.sort((a, b) => a.level - b.level);
  return [...all.values()].sort((a, b) => b.day - a.day);
}

// The numbers on top. `medals` counts each kind: { Gold: 3, Silver: 1, Bronze: 0 }
export function sums(progress, today        ) {
  const medals = Object.fromEntries(MEDALS.map(([name]) => [name, 0]));
  for (const [, won] of Object.values     (progress.best)) if (won) medals[medalName(won)]++;
  return { metres: metresOf(progress), streak: streakOf(progress, today), medals, won: medalsOf(progress) };
}

export const dated = (day        , more = {}) => new Date(day * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC', ...more });
