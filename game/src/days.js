// What makes a day: { day, city, key, levels: { 1: { roll, gold, best, start, goal }, 2: ..., 3: ... } }. Lights and pastries are
// drawn from `key` and `roll`. `start` and `goal` are [name, junction], another pair each time a city returns. Usually only the
// first level has them, and without them the city's usual ones count. A special day has more, see SPECIAL in src/levels.ts.
// `best` has the best way for each bike and is there only when the day is over. The page around the game gives all this
// (src/bridge.ts). Without one, all comes from src/stored.ts, and the key is the
// number of the day it is stored under: the day itself, or an earlier one once the prepared days start again (src/calendar.ts).
import { sourceOf } from './calendar.js';
import * as city from './city.js';
import { BEST, COURSES, ROLLS } from './stored.js';
                                          

const given = new Map          ();
export const give = (info         ) => { if (info) given.set(info.day, info); };

export function dayInfo(day        )          {
  if (given.has(day)) return given.get(day);
  const key = sourceOf(day);
  const best = BEST[key] ?? {};
  const later = Object.entries     (ROLLS[key] ?? {}).map(([level, own]) => [level, { ...own, best: best[level] ?? null }]);
  return { day, city: city.cityOf(day), key, levels: { 1: { roll: 0, gold: best[1] ? Math.ceil(best[1].plain / 5) * 5 : 0, best: best[1] ?? null, ...COURSES[key] }, ...Object.fromEntries(later) } };
}

export const cityOf = (day) => given.get(day)?.city ?? city.cityOf(day);
export const bestOf = (day, level        ) => dayInfo(day).levels[level]?.best ?? null; // the best way for each bike
export const goldAt = (day, level) => dayInfo(day).levels[level]?.gold ?? 0; // the stored gold time, or 0

// For trying out any city before the launch: a copy of the next day it comes round after tomorrow, under a number of its own.
// So its times are kept apart from those of the real day.
const APART = 500000;
const ASIDE = 600000; // the same for events that aren't on the calendar
export const isTrial = (day) => day >= APART;
export function trialOf(id        , today        ) {
  for (let day = today + 2; ; day++) if (cityOf(day) === id && !eventOn(day)) return copy(day);
}

// The same for an admin on the website, whose server gives such days to nobody else: { day, city, key, levels }
export function giveTrial(info         ) {
  give({ ...info, day: info.day + APART });
  return info.day + APART;
}

// Special events, see EVENTS in src/levels.ts: the level that has one that day, or undefined
export const eventOn = (day        ) => Object.entries(dayInfo(day).levels).map(([level, { event }]) => event && { event, level: Number(level) }).find(Boolean);
// The next day with one, to try it out, or 0 if none is known
// Or the `sample` of an event that isn't on the calendar, see EVENTS.
export function trialEvent(event        , today        , { level, sample }      = {}) {
  if (sample) return copy(sample.day, ASIDE, { ...dayInfo(sample.day).levels, [level]: { roll: sample.roll, gold: sample.gold, event } });
  for (let day = today; day < today + 100; day++) if (eventOn(day)?.event === event) return copy(day);
  return 0;
}
// After the page was loaded again
export function trialAgain(day        , events = {}) {
  if (day < ASIDE) return copy(day - APART);
  const [event, plan] = Object.entries     (events).find(([, { sample }]) => sample?.day === day - ASIDE) ?? [];
  if (!event) throw new Error('that day is over');
  return trialEvent(event, 0, plan);
}
function copy(day        , apart = APART, levels = dayInfo(day).levels) {
  give({ ...dayInfo(day), levels, day: day + apart });
  return day + apart;
}

// Where the first level of a day leads: { startName, goalName, goal }, without building it
export function courseOf(day) {
  const usual = city.brief(cityOf(day));
  const { start, goal } = dayInfo(day).levels[1] ?? {};
  return { startName: start?.[0] ?? usual.startName, goalName: goal?.[0] ?? usual.goalName, goal: goal?.[1] ?? usual.goal };
}
