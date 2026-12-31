// The content calendar: which city each day has, and which special event. The game and all tools that make days follow it.
// To change what comes when, change CALENDAR or DATES, then run the tools under "The calendar" in the README.

// Each line starts on a date and goes round and round, without an end, until the line above it starts. A row is one round
// through the cities, a day each. The word after a city is an event from EVENTS in levels.ts, in place of one of its levels.
// Never change days that people have ridden: put a new line on top, from a later day. A new city does that too.
export const CALENDAR = [
  {
    from: '2026-12-31',
    rounds: [
      ['amsterdam', 'hamburg', 'berlin', 'paris bridges'],
      ['amsterdam', 'hamburg', 'berlin', 'paris'],
      ['amsterdam', 'hamburg', 'berlin', 'paris'],
      ['amsterdam', 'hamburg', 'berlin', 'paris'],
      ['amsterdam king', 'hamburg', 'berlin', 'paris'],
      ['amsterdam', 'hamburg', 'berlin', 'paris'],
      ['amsterdam', 'hamburg', 'berlin', 'paris'],
      ['amsterdam', 'hamburg', 'berlin', 'paris'],
    ],
  },
  { from: '2026-12-28', rounds: [['hamburg', 'berlin', 'paris']] }, // Hamburg came once more, and the order moved on by a day
  { from: '1970-01-01', rounds: [['hamburg', 'berlin', 'paris']] },
];

// Events that belong to a date, as month-day: every year the visit of the city closest to it has the event as well.
export const DATES = {
  '04-27': 'amsterdam king',
  '07-22': 'paris bridges',
};
const APART = 18; // days before and after such a visit on which the rounds don't bring the same event once more

// Lights, starts, goals and best ways are prepared for this many times through the rounds. After that they come again, see `sourceOf`.
const PREPARED = 2;
const SINGLE = '2026-12-31'; // days before this one were all made one by one

const dayOf = (date        ) => Date.parse(date) / 864e5;
const LINES = CALENDAR.map(({ from, rounds }) => ({ from: dayOf(from), days: rounds.flat().map((words) => words.split(' ')), cities: rounds[0].length }));
const lineOf = (day        ) => LINES.find(({ from }) => day >= from);
const at = (day        ) => {
  const { from, days } = lineOf(day);
  return days[(day - from) % days.length];
};

export const cityOf = (day        ) => at(day)[0];

// The name of a day's event, or null
export function eventNameOf(day        ) {
  const [city, usual = null] = at(day);
  const year = new Date(day * 864e5).getUTCFullYear();
  const { cities } = lineOf(day);
  for (const [date, words] of Object.entries(DATES)) {
    const [where, event] = words.split(' ');
    if (where !== city) continue;
    const off = [year - 1, year, year + 1].map((y) => day - dayOf(`${y}-${date}`));
    if (off.some((d) => Math.abs(d + 0.5) < cities / 2)) return event;
    if (event === usual && off.some((d) => Math.abs(d) <= APART)) return null;
  }
  return usual;
}

// The day whose lights, start, goal and best ways a day has: itself, as long as it is prepared. After that a prepared day with
// the same city and the same event, usually the one at the same place in the rounds. A date can bring an event to a day whose
// place has none, or the other way round. Then it is the fitting day furthest from that place, as that was longest ago.
export function sourceOf(day        ) {
  const { from, days, cities } = lineOf(day);
  const all = days.length * PREPARED;
  if (day < from + all || day < dayOf(SINGLE)) return day;
  const place = (day - from) % all;
  const event = eventNameOf(day);
  const fits = (d) => cityOf(d) === cityOf(day) && eventNameOf(d) === event;
  if (fits(from + place)) return from + place;
  let found = from + place; // if no prepared day has the event yet
  let most = 0;
  for (let i = place % cities; i < all; i += cities) {
    const away = Math.min(Math.abs(i - place), all - Math.abs(i - place));
    if (away > most && fits(from + i)) [found, most] = [from + i, away];
  }
  return found;
}

// The first day of the newest line and the first after its prepared ones
export const LOOP = { from: LINES[0].from, to: LINES[0].from + LINES[0].days.length * PREPARED };

// All days that have to be prepared, seen from `now`. Yesterday can still be ridden.
export function prepared(now) {
  const days = new Set     ();
  for (let day = now - 1; day < LOOP.from; day++) days.add(sourceOf(day));
  for (let day = LOOP.from; day < LOOP.to; day++) days.add(day);
  return [...days].sort((a, b) => a - b);
}
