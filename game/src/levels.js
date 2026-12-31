// The second and third level of a city. They need an idea that only fits there, and their own rules of riding:
//   battery, legs   share of the strength at the start, for the Dance's battery and the Swapfiets' rider
//   pedal           how much further than usual the Dance's rider gets on an empty battery
//   tired           below this share the Swapfiets' rider slows down
//   traffic         rank of a street -> share of the usual speed. `path` is that on bike paths, where all the other bikes are
//   wind            { x, y, kmh, open, calm }: where it blows to, on which streets with full force, and its share elsewhere. With
//                   `turn` instead of x and y it changes on the way, see `blows` in city.ts
//   flood           street -> { until, wade }: under water from that second on, and the share of the speed that is left
//   march           people walking along a way through the city, see `demo` below. They slow the bike and stop it at crossings
//   closed          street -> [[from, until, side], ...]: nobody may enter it in those seconds, or only not from the junction `side`
//   ice             street -> share of the usual speed on frozen water, and on the steps down to it
//   snow            the same for small streets that nobody salts
//   calm, crowd     { streets, pace }: streets without cars, a little quicker, and streets full of people. See `bridges` below
//   rain            { showers, pace }: clouds that drift over the city, see `wet` in city.ts, and the share of the speed in the rain
//   waves           { streets }: bike routes with a green wave, free of cars. Their lights have a rhythm of their own, `wave` in city.ts
//   heavy           { flat, up }: with everything still on the bike it is slower by that share, and by that much more on climbs
//   exits           gate -> the second it closes: from then on nobody gets out of the field there. Getting in is up to `closed`
//   gate            what the bike came too late for when a street never opens again
// A ferry is a street of its own, for those who choose it, see `join`. Its timetable is { first, every, crossing, treat } in seconds.
// `suits` is the bike a level is made for. The other one can finish too, but isn't quick enough for gold. The game never says
// so: `trip` and `tip` give the clue. One level of each city suits the Dance and one the Swapfiets, so that they stay equal.
// tools/levels.ts rides them many times and picks the lights of each day (src/rolls.ts).
import { eventNameOf } from './calendar.js';
import { City, brief, cityOf, gap, hash, join, pop, push, sail } from './city.js';
import { dayInfo } from './days.js';
import { CANALS, SPOTS, STEPS } from './ice.js';
                                                                  

export const LEVELS = {
  hamburg: {
    2: { name: 'Heavy traffic', suits: 'dance', trip: 'Jammed streets, wind in your face', look: 'jam', tip: 'The big streets are jammed, and a strong east wind blows in your face. Bike paths and routes get you past. A café or the ferry can help.', ground: 'harbour', build: traffic },
    3: {
      name: 'Sternfahrt', suits: 'swapfiets', trip: 'Gather riders on a long way in', look: 'jam', story: 'From all over Hamburg to the Alster.',
      tip: 'You start as 3. Two or three groups are enough, but each leaves at its minute. Every rider also takes 5 s off. A long way, with no plug in sight.',
      ground: 'hamburg', build: star, sets: 200,
    },
  },
  berlin: {
    2: { name: 'Demo day', suits: 'swapfiets', trip: 'A demo ahead, wind at your back', look: 'day', tip: 'A strong wind pushes you north. A demo is in the way: pass ahead of it, behind it, or wait for a gap. A Späti gives new strength.', ground: 'berlin', build: demo },
    3: { name: 'Last gate', suits: 'dance', trip: 'Into the wind, before gates close', look: 'night', tip: 'The field is fast, without lights or cars. But be out before your gate closes: its sign says when you get there. Or ride around it.', ground: 'berlin', build: feld },
  },
  paris: {
    2: { name: '100% vélo', suits: 'swapfiets', trip: 'New bike lanes, wind at your back', look: 'day', tip: 'All these bike lanes are new since 2019. Each dot takes time off, once. Big dots, on the newest lanes, are worth seven times as much. Get them!', ground: 'paris', build: lanes },
    3: { name: 'City of light', suits: 'dance', trip: 'One climb, then the tower', look: 'night', tip: 'One hill is enough. Montmartre is close but steep, Étoile is gentler but further. Be at the bridge before the Eiffel Tower goes dark.', ground: 'paris', build: hills },
  },
  amsterdam: {
    2: { name: 'Four ferries', suits: 'dance', trip: 'Over the water, wind in your face', look: 'day', tip: 'NDSM lies across the water. Four free ferries go there or close by, each with its own timetable. The wind blows in your face.', ground: 'amsterdam', build: ferries },
    3: { name: 'The night boats', suits: 'swapfiets', trip: 'A long night, wind at your back', look: 'night', tip: 'Pass all three places, on both sides of the canal. Tall boats go up it at night, and one bridge after another opens and shuts you out.', ground: 'amsterdam', build: masts },
  },
};

// Special events: one replaces the second or third level of its city, and suits the same bike as that one. src/calendar.ts says when.
//   when, story     for the start card and the page before, where the story has one line of about 35 letters
//   sample          { day, roll, gold }, a day to try out an event that isn't on the calendar
//   limits          other limits than usual for tools/levels.ts, and `sets`, how many sets of lights it may try
// A stored day names its event: { roll, gold, event: 'bridges' }. The game goes by that.
export const EVENTS = {
  bridges: {
    city: 'paris', level: 2, name: 'Three bridges', suits: 'swapfiets', trip: 'Closed streets, wind at your back', look: 'calm',
    when: 'July 2024', story: 'July 2024: only three bridges open.',
    tip: 'The river is fenced off. Cross at Invalides, Notre-Dame or Sully, where crowds slow you down. Streets near the fences have no cars and are faster.',
    ground: 'paris', build: bridges, limits: { first: [0.1, 0.8], twist: [0, Infinity], finish: [0.7, 1] },
  },
  storm: {
    city: 'hamburg', level: 3, sample: { day: 20827, roll: 0, gold: 1485 }, name: 'Storm tide', suits: 'swapfiets', trip: 'A long night around the harbour', look: 'night',
    when: 'A stormy winter night', story: 'The Elbe rises over its quays.',
    tip: 'The water is rising. Pass all three places before it does, in any order, then head for the Fernsehturm. It is a long way, with no plug in sight.',
    ground: 'harbour', build: storm, limits: { first: [0.02, 0.6] },
  },
  boat: {
    city: 'paris', level: 2, sample: { day: 20825, roll: 3, gold: 1045 }, name: 'The boat', suits: 'swapfiets', trip: 'A boat ahead, wind at your back', look: 'day',
    when: 'A day at the canal', story: 'A boat climbs Canal Saint-Martin.',
    tip: 'A boat climbs the canal, and three bridges open for it. Pass all three places, on both banks. The wind pushes you along.',
    ground: 'paris', build: canal, limits: { first: [0.1, 0.8] },
  },
  king: {
    city: 'amsterdam', level: 2, name: 'King’s Day', suits: 'dance', trip: 'Two parties, and crowds in orange', look: 'orange',
    when: '27 April', story: 'The whole city wears orange today.',
    tip: 'No cars or lights in the orange centre. But at the minute on its sign, each party starts to fill up, and crowds slow you down.',
    ground: 'amsterdam', build: king, limits: { first: [0.1, 0.85] },
  },
  papers: {
    city: 'paris', level: 3, sample: { day: 20821, roll: 0, gold: 1655 }, name: 'The paper round', suits: 'dance', trip: 'A heavy load, and a hill at the end', look: 'day',
    when: 'Paris, 1932', story: '1932: couriers race to Montmartre.',
    tip: '15 kg of papers slow you down, above all uphill. Each kiosk takes its bundle. Pass all four, in any order, then climb to Place du Tertre.',
    ground: 'paris', build: papers, limits: {},
  },
  shift: {
    city: 'berlin', level: 3, sample: { day: 20836, roll: 6, gold: 1640 }, name: 'Night shift', suits: 'dance', trip: 'Far across town, while lights sleep', look: 'night',
    when: 'Any night of the week', story: 'At night, many lights are off.',
    tip: 'It is far, so look for the pink streets: their lights are off tonight, and you roll through. Coming from a side street, you give way first.',
    ground: 'berlin', build: shift, limits: {},
  },
  runners: {
    city: 'berlin', level: 2, sample: { day: 20820, roll: 0, gold: 1105 }, name: 'Before the race', suits: 'swapfiets', trip: 'Empty marathon streets, but not for long', look: 'day',
    when: 'Marathon morning', story: 'Race day, and the streets are empty.',
    tip: 'On the blue line there are no cars and no red lights. But the racers come from behind, faster than you. Turn off before they catch you.',
    ground: 'berlin', build: runners, limits: { bikes: [0.1, 0.35] },
  },
  tunnel: {
    city: 'amsterdam', level: 2, sample: { day: 20834, roll: 0, gold: 1120 }, name: 'Tunnel day', suits: 'dance', trip: 'Through the car tunnel, or by ferry', look: 'day',
    when: 'One Sunday in September', story: 'Today, the car tunnel is for bikes.',
    tip: 'Bikes may use the IJtunnel today, once its cars are out. It has no ferry to wait for, but a climb at the end. Or take a ferry, as on any day.',
    ground: 'amsterdam', build: tunnel, limits: {},
  },
  marathon: {
    city: 'amsterdam', level: 3, sample: { day: 20838, roll: 0, gold: 1050 }, name: 'Cross the marathon', suits: 'swapfiets', trip: 'Runners everywhere, wind at your back', look: 'day',
    when: 'A Sunday in October', story: 'The marathon cuts the city in two.',
    tip: 'You can only cross at the yellow dots, once in the north and once in the south. Draw over one, and it says how long you wait there.',
    ground: 'amsterdam', build: marathon, limits: {},
  },
  wave: {
    city: 'hamburg', level: 2, sample: { day: 20823, roll: 2, gold: 1120 }, name: 'Green wave', suits: 'dance', trip: 'Lights that switch for bikes', look: 'jam',
    when: 'A weekday morning', story: 'Three bike routes have a green wave.',
    tip: 'On three bike routes, green moves along with you at 24 km/h. Join while it passes. Off it, the streets are jammed.',
    ground: 'harbour', build: wave, limits: {},
  },
  showers: {
    city: 'hamburg', level: 3, sample: { day: 20835, roll: 0, gold: 1150 }, name: 'Between the showers', suits: 'swapfiets', trip: 'Rain on the move, wind at your back', look: 'day',
    when: 'One of 133 rainy days', story: 'Showers drift across the city.',
    tip: 'Showers drift from west to east, and in the rain you ride at half speed. Pass ahead of them, behind them, or through a gap.',
    ground: 'hamburg', build: showers, limits: { twist: [0.08, Infinity] },
  },
  couriers: {
    city: 'berlin', level: 2, sample: { day: 20824, roll: 1, gold: 1265 }, name: 'The couriers’ race', suits: 'swapfiets', trip: 'Three parcels, wind at your back', look: 'day',
    when: 'Berlin, August 1993', story: '1993: 500 couriers race in Berlin.',
    tip: 'Pick up each parcel before you deliver it, the red one at the red door. You can carry all three. Which order is the shortest?',
    ground: 'berlin', build: couriers, limits: { bikes: [0.08, 0.3], twist: [0, Infinity], left: [0.03, 0.45], first: [0.1, 0.7] },
  },
  gale: {
    city: 'amsterdam', level: 3, sample: { day: 20822, roll: 1, gold: 1150 }, name: 'The wind turns', suits: 'swapfiets', trip: 'A storm that changes its mind', look: 'day',
    when: 'An autumn storm', story: 'A front passes, and the wind turns.',
    tip: 'A storm blows, and on the way it turns. Pass all three places, in the order that keeps it at your back.',
    ground: 'amsterdam', build: gale, limits: { bikes: [0.08, 0.3], twist: [0.02, Infinity], left: [0.03, 0.45] },
  },
  freeze: {
    city: 'amsterdam', level: 3, sample: { day: 20830, roll: 1, gold: 590 }, name: 'The big freeze', suits: 'swapfiets', trip: 'Frozen canals, but the ice is melting', look: 'winter',
    when: 'A frosty February', story: 'February 2012: bikes on the ice.',
    tip: 'Frozen canals have no cars and no lights. But they are melting: each holds as long as its sign says. White streets are snowed in and slow.',
    ground: 'amsterdam', build: freeze, limits: { ways: [3, Infinity], twist: [0.04, Infinity] },
  },
};

// What a level is, or the event in its place
export const planOf = (id        , level        , event        ) => (event ? EVENTS[event] : LEVELS[id]?.[level]);

// The event the calendar has for a day, with the level it replaces, or null. All tools that make days ask here.
export function eventOf(day        ) {
  const event = eventNameOf(day);
  return event && { event, level: EVENTS[event].level };
}

// The maps a level needs, to load them before `buildCity`
export const mapsOf = (id        , level = 1, event = undefined) => [level > 1 ? planOf(id, level, event).ground : id];

const near = (city      , spot) => city.junction(...(city.spot(...(spot                    ))                    ));

// How many levels a city has
export const levels = (id        ) => (LEVELS[id] ? 3 : 1);

// A level with its lights and pastries, for the game and for the referee's server. `key` is what they are drawn from, `roll`
// gives the same key other ones, and `gold` is the time for gold in seconds, if it is known. `start` and `goal` are both
// [name, junction]. The later levels have them only on a special day, and then nothing of what is written above is left of them.
// `own` is all else that makes a day special, see SPECIAL.
export function buildCity({ city: id, key, level = 1, roll = 0, gold = 0, start, goal, ...own }     ) {
  const { closed, event } = own;
  if (level === 1) return special(Object.assign(new City(id, roll ? `${key} 1 ${roll}` : key, { start, goal, closed }), { gold }), own);
  const { ground, build, name, look, tip, suits, when } = planOf(id, level, event);
  const city = new City(ground, `${key} ${level} ${roll}`, { start, goal, closed });
  Object.assign(city, { level, gold }, start ? { levelName: 'Day ride' } : { look, tip, suits, levelName: name, event, when });
  // Facts about the start and the goal of the first level keep their places.
  if (ground !== id) city.ends = { start: [brief(id).startName, city.junction(...(city.spot(9.96867, 53.55691)                    ))], goal: [brief(id).goalName, null] };
  if (!start) build(city);
  return special(city, own);
}

// What the file of a day may say about a level to make it special (docs/lovable/days.md)
export const SPECIAL = ['event', 'name', 'trip', 'tip', 'look', 'suits', 'wind', 'battery', 'legs', 'pedal', 'tired', 'closed'];
export const WINDS = { west: 0, 'north-west': 45, north: 90, 'north-east': 135, east: 180, 'south-east': 225, south: 270, 'south-west': 315 };
export const specialOf = (level           )          => Object.fromEntries(SPECIAL.filter((k) => level?.[k] !== undefined).map((k) => [k, level[k]]));

function special(city      , { name, tip, look, suits, wind, battery, legs, pedal, tired }     ) {
  const given = (what) => Object.fromEntries(Object.entries(what).filter(([, v]) => v !== undefined));
  Object.assign(city, given({ levelName: name, tip, look, suits }));
  Object.assign(city.rules, given({ battery, legs, pedal, tired, wind: wind && breeze(WINDS[wind.from], wind.kmh) }));
  return city;
}

// A level of a day. The tools try out another `roll`, and an `event` before it is stored.
export function levelCity(id, day        , level, roll , event         ) {
  const { city, key, levels } = dayInfo(day);
  const known = city === id ? levels[level] : null;
  return buildCity({ ...known, city: id, key, level, roll: roll ?? known?.roll, event: event === undefined ? known?.event : event });
}

// Another start and goal, with pastries on the way
function course(city      , [startName, from], [goalName, to]) {
  Object.assign(city, { startName, goalName, start: near(city, from), goal: near(city, to) });
  city.home = city.distances(city.goal);
  city.shortest = city.home[city.start];
  city.best = [city.start, ...city.way(city.start, city.goal)];
  city.treats = city.bake();
}

// Places to pass: [name, spot, minutes until it is too late, if any]. `spare` of them may be left out.
function visits(city      , list, spare = 0) {
  city.treats = new Map          ();
  city.spare = spare;
  for (const [name, spot, minutes] of list) {
    const n = near(city, spot);
    city.stops.set(n, { name, until: minutes ? minutes * 60 : undefined, home: city.distances(n) });
  }
  city.places = city.places.filter(([name]) => name !== city.startName && ![...city.stops.values()].some((s) => s.name === name)); // they have signs of their own
  tour(city);
}

// A wind that blows towards `degrees` (0 is east, 90 south), with full force on the streets in `open`
const breeze = (degrees, kmh, calm = 1, open = new Set     ()) => ({ x: Math.cos((degrees * Math.PI) / 180), y: Math.sin((degrees * Math.PI) / 180), kmh, open, calm });

const cafes = (city      , spots, share = 0.25, seconds = 120) => { for (const spot of spots) city.cafes.set(near(city, spot), { share, seconds }); };

function demo(city      ) {
  course(city, ['Kottbusser Tor', [13.418, 52.499]], ['Mauerpark', [13.4025, 52.5415]]);
  cafes(city, [[13.4013, 52.5297], [13.4275, 52.5285]]);
  city.cafeName = 'Späti';
  city.treats = new Map([...city.treats].slice(0, 4)); // there is enough to see already
  const nodes = [near(city, [13.4365, 52.5175])];
  for (const spot of [[13.4285, 52.5183], [13.415, 52.5216], [13.4015, 52.5185], [13.389, 52.517], [13.3805, 52.5164]]) nodes.push(...city.way(nodes.at(-1), near(city, spot)));
  city.rules = { battery: 0.4, pedal: 2, legs: 0.45, tired: 0.4, wind: breeze(-90, 5), march: march(city, nodes, { head: 1500, length: 1300, speed: 1.1, pace: 0.25, every: 80, open: 14 }) };
  // Ways to pass it, for tools/levels.ts
  city.choices = [['ahead', [13.3965, 52.518]], ['through', [13.4075, 52.5203]], ['behind', [13.4285, 52.5183]]].map(([name, spot]) => ({ name, via: near(city, spot) }));
}

// The outline around some spots
function hull(spots) {
  const side = (list) => list.reduce((out, p) => {
    while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) <= (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0])) out.pop();
    return [...out, p];
  }, []).slice(0, -1);
  const sorted = [...spots].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return [...side(sorted), ...side(sorted.reverse())];
}

// Where along its way the march meets each street and junction, in metres
function march(city      , nodes          , how) {
  const [spans, at] = [new Map          (), new Map([[nodes[0], 0]])];
  const pts = [];
  let d = 0;
  for (let k = 1; k < nodes.length; k++) {
    const street = city.link(nodes[k - 1], nodes[k]);
    spans.set(street.i, [d, d + street.length]);
    pts.push(...(street.a === nodes[k - 1] ? street.pts : [...street.pts].reverse()).slice(k > 1 ? 1 : 0));
    at.set(nodes[k], (d += street.length));
  }
  const along = [0];
  for (let k = 1; k < pts.length; k++) along.push(along[k - 1] + gap(pts[k - 1], pts[k]));
  return { ...how, spans, nodes: at, pts, at: along };
}

function feld(city      ) {
  course(city, ['S Sonnenallee', [13.4555, 52.473]], ['S Südkreuz', [13.3655, 52.4765]]);
  const inside = ([x, y]       ) => x > west && x < east && y > north && y < south;
  const [[west, north], [east, south]] = [[13.3863, 52.4812], [13.4182, 52.4675]].map((spot) => city.spot(...(spot                    )));
  // Streets behind the railway and across Columbiadamm lie in the same box, but no way of the field leads there.
  const paths = new Set(city.streets.filter((s) => s.rank === 1 && inside(s.middle)));
  const spots = [near(city, [13.4022, 52.4733])];
  const field = [];
  for (const n of spots) for (const { street, to } of city.links[n]) if (paths.delete(street)) {
    field.push(street);
    spots.push(to);
  }
  const within = new Set(field.map((s) => s.i));
  // A gate is where a way of the field meets a street outside. Once it is closed, nobody gets in or out there. The two in
  // the north are the last, for those who are too late for the one in the west.
  const [soon, last] = [15 * 60, 18 * 60];
  const upper = [[13.402, 52.4812], [13.4066, 52.481]].map((spot) => near(city, spot));
  const closed = new Map          ();
  const exits = new Map          ();
  for (const s of field) for (const n of [s.a, s.b]) if (city.links[n].some(({ street }) => !within.has(street.i))) {
    exits.set(n, upper.includes(n) ? last : soon);
    closed.set(s.i, [...(closed.get(s.i) ?? []), [exits.get(n), Infinity, n]]);
  }
  city.treats = new Map([...city.treats].slice(0, 4));
  city.gates = [{ name: 'Gate', node: near(city, [13.3864, 52.4761]) }, { name: 'Last gate', node: upper[0] }];
  city.meadow = hull(field.flatMap((s) => s.pts));
  city.sorry = 'The gates of Tempelhofer Feld are closed';
  city.advice = 'Get out sooner, or take the last gate';
  city.rules = { battery: 0.95, pedal: 2.5, legs: 0.8, tired: 0.7, wind: breeze(15, 4.5, 0.8, within), closed, exits, traffic: { 2: 0.85, 3: 0.75 }, calm: { streets: within, pace: 1.2 }, gate: 'Tempelhofer Feld' };
  city.choices = [{ name: 'field', via: near(city, [13.4022, 52.4733]) }, { name: 'around', avoid: within }];
}

function canal(city      ) {
  course(city, ['République', [2.3636, 48.8674]], ['Cité des Sciences', [2.3868, 48.8955]]);
  visits(city, [['Gare de l’Est', [2.359, 48.8765]], ['Hôtel du Nord', [2.3648, 48.8728]], ['Buttes-Chaumont', [2.381, 48.8785]]]);
  cafes(city, [[2.3715, 48.8755], [2.3735, 48.8850]]);
  // The three bridges that move, from south to north, and when the boat is there
  // The first two are only open to bikes, so the map doesn't have them.
  const quays = [[[2.36536, 48.8707], [2.36593, 48.87107]], [[2.36355, 48.87262], [2.36417, 48.87327]]].map((ends) => ends.map((spot) => near(city, spot)));
  const [dieu, grange] = quays.map(([a, b], i) => join(city, a, b, [], ['Pont de la rue Dieu', 'Pont de la Grange-aux-Belles'][i]));
  const crimee = city.under(...(city.spot(2.3794, 48.8884)                    ), 40).street;
  city.bridges = [[dieu, 0.5], [grange, 3.5], [crimee, 13]].map(([street, minute]) => ({ street, from: minute * 60, until: (minute + 5) * 60 }));
  // It waits in front of each bridge until that has opened. [minute, longitude, latitude]
  const [d, g, k] = city.bridges.map((b) => b.from / 60);
  const stops = [[-3, 2.3668, 48.8694], [d + 0.5, 2.36575, 48.8707], [d + 2.5, 2.36525, 48.8713], [g + 0.5, 2.3642, 48.8727], [g + 2.5, 2.3635, 48.8735], [g + 3.2, 2.3633, 48.875], [g + 5, 2.3645, 48.8765], [g + 6, 2.3663, 48.8786], [g + 7, 2.3695, 48.8824], [g + 8, 2.3712, 48.8842], [k + 0.8, 2.3788, 48.8881], [k + 3, 2.3799, 48.8886], [k + 6, 2.3838, 48.8906]];
  const pts = stops.map(([, ...spot]) => city.spot(...(spot                    )));
  city.boat = { pts, times: stops.map(([minute]) => minute * 60), at: pts.map((_, i) => pts.slice(1, i + 1).reduce((sum, p, j) => sum + gap(p, pts[j]), 0)) };
  city.rules = { battery: 0.35, pedal: 2, legs: 0.5, tired: 0.4, shove: 0.4, wind: breeze(-50, 5), closed: new Map(city.bridges.map((b) => [b.street.i, [[b.from, b.until]]])) };
}

function hills(city      ) {
  course(city, ['Gare du Nord', [2.3553, 48.8809]], ['Pont de l’Alma', [2.3015, 48.8637]]);
  // One of them is enough. Whichever it is, there is time for it: the choice decides about the medal, not about arriving.
  visits(city, [['Montmartre', [2.3431, 48.8862]], ['Étoile', [2.2965, 48.8745]]], 1);
  city.until = 25 * 60;
  city.sparkle = 300; // seconds before that
  city.tower = city.spot(2.2945, 48.8584);
  city.sorry = 'The Eiffel Tower is dark again';
  city.advice = 'One hill is enough, try the other one';
  city.ask = 'Draw over Montmartre or Étoile';
  city.rules = { legs: 0.85, pedal: 2.5, tired: 0.95 };
}

// Over the IJ to NDSM, by one of the four lines of `sail` in src/city.ts
function ferries(city      ) {
  sail(city);
  course(city, ['Rijksmuseum', [4.8852, 52.36]], ['NDSM', [4.8945, 52.4015]]);
  city.treats = new Map([...city.treats].slice(0, 4)); // there is enough to see already
  cafes(city, [[4.8837, 52.3745], [4.9125, 52.3895]]);
  city.rules = { battery: 0.75, pedal: 2.5, legs: 0.4, tired: 0.6, wind: breeze(70, 9.5) };
  city.choices = city.ferries.map(({ i, b, ferry }) => ({ name: ferry.tag, via: b, avoid: new Set(city.ferries.map((f) => f.i).filter((k) => k !== i)) }));
}

// Once a year bikes may ride through the IJtunnel, which is only for cars otherwise. It isn't on the map, so it is added here: with its
// ramps from Prins Hendrikkade to Meeuwenlaan, 20 metres down and up again. When it opens differs from day to day, and with that
// whether it is worth the wait, or one of the ferries is quicker.
const TUBE = [[4.9095, 52.374], [4.9103, 52.3752], [4.9122, 52.379], [4.915, 52.383], [4.9172, 52.385], [4.9188, 52.3855]];
function tunnel(city      ) {
  sail(city);
  const [south, ...under] = TUBE;
  const [a, b] = [near(city, south), near(city, under.pop())];
  const street = join(city, a, b, under.map((spot) => city.spot(...(spot                    ))), 'IJtunnel');
  const [ramp, flat] = [Array(13).fill(0.04), Array(12).fill(0)];
  street.slopes = [...ramp.map((v) => -v), ...flat, ...ramp];
  course(city, ['Museumplein', [4.882, 52.358]], ['Mosveld', [4.911, 52.3925]]);
  city.treats = new Map([...city.treats].slice(0, 5));
  const opens = Math.round(60 * (9 + 6 * hash(`${city.day} tunnel`)));
  city.bridges = [{ street, spot: city.nodes[a], from: 0, until: opens, name: 'IJtunnel' }];
  city.queue = 'Waiting for the tunnel to open';
  city.rules = { battery: 0.75, pedal: 2.5, legs: 0.5, tired: 0.6, wind: breeze(70, 5), closed: new Map([[street.i, [[0, opens]]]]) };
  const across = [{ i: street.i, b, name: 'tunnel' }, ...city.ferries.map(({ i, b: pier, ferry }) => ({ i, b: pier, name: ferry.tag }))];
  city.choices = across.map(({ i, b: via, name }) => ({ name, via, avoid: new Set(across.map((o) => o.i).filter((k) => k !== i)) }));
}

// The Amsterdam marathon runs between the centre and the south twice. Bikes only get over it at a few crossings, which open in turns
// like a lock. That is real, as is about where it runs. Which crossings there are and when they open is not.
const LAPS = [
  [[4.8569, 52.3441], [4.8555, 52.3558], [4.8739, 52.3611], [4.88, 52.3629], [4.8855, 52.3605], [4.892, 52.358], [4.8985, 52.3575], [4.9038, 52.3587], [4.912, 52.361], [4.92, 52.364], [4.9268, 52.3659]],
  [[4.8569, 52.3441], [4.8584, 52.3452], [4.8725, 52.347], [4.8769, 52.3469], [4.8854, 52.3474], [4.892, 52.3467], [4.899, 52.3463], [4.9029, 52.3465], [4.9115, 52.3471]],
];
const LOCKS = [['Leidseplein', [4.88, 52.3629]], ['Rijksmuseum', [4.8855, 52.3605]], ['Vijzelgracht', [4.892, 52.358]], ['Frederiksplein', [4.8985, 52.3575]], ['Wibautstraat', [4.9085, 52.3601]],
  ['Beethovenstraat', [4.8769, 52.3469]], ['Scheldestraat', [4.892, 52.3467]], ['Waalstraat', [4.9, 52.3464]], ['Rijnstraat', [4.905, 52.3466]]];
function marathon(city) {
  course(city, ['Centraal Station', [4.8997, 52.3766]], ['Amstelpark', [4.894, 52.331]]);
  city.race = LAPS.map((spots) => {
    const nodes = [near(city, spots[0])];
    for (const spot of spots.slice(1)) for (const n of city.way(nodes.at(-1), near(city, spot))) {
      if (nodes.includes(n)) nodes.length = nodes.indexOf(n);
      nodes.push(n);
    }
    const all = march(city, nodes, { length: 1e6, speed: 3.3 });
    return { ...all, head: all.at.at(-1) };
  });
  const on = new Set(city.race.flatMap(({ nodes }) => [...nodes.keys()]));
  const run = new Set(city.race.flatMap(({ spans }) => [...spans.keys()]));
  const locks = new Map          ();
  for (const [name, spot] of LOCKS) {
    const [x, y] = city.spot(...(spot                    ));
    const node = ([...on]            ).filter((n) => city.links[n].filter(({ to }) => !on.has(to)).length > 1).reduce((a        , b        ) => (gap(city.nodes[b], [x, y]) < gap(city.nodes[a], [x, y]) ? b : a));
    const luck = (what) => hash(`${city.day} ${name} ${what}`);
    const every = Math.round(150 + 150 * luck('every'));
    locks.set(node, { name, every, open: 25, first: Math.round(every * luck('first')) });
  }
  // Nobody gets onto the course, or over it anywhere else.
  city.close(new Set(city.streets.filter((s) => run.has(s.i) || [s.a, s.b].some((n) => on.has(n) && !locks.has(n)))));
  city.fenced = [];
  city.lights = new Map([...city.lights].filter(([n]) => !on.has(n)));
  course(city, ['Centraal Station', [4.8997, 52.3766]], ['Amstelpark', [4.894, 52.331]]);
  city.treats = new Map([...city.treats].slice(0, 4));
  city.queue = 'Waiting for a gap in the race';
  city.rules = { battery: 0.5, pedal: 2, legs: 0.6, tired: 0.4, wind: breeze(100, 5), locks };
  city.choices = [...locks].slice(0, 5).map(([via, { name }]) => ({ name, via, avoid: new Set([...locks.keys()].slice(0, 5).filter((n) => n !== via).flatMap((n) => city.links[n].map(({ street }) => street.i))) }));
}

// Whether a street leads over the line from p to q
function crosses({ pts }, p, q) {
  const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return pts.some((b, k) => k && side(p, q, pts[k - 1]) !== side(p, q, b) && side(pts[k - 1], b, p) !== side(pts[k - 1], b, q));
}

// The Staande Mastroute: boats with tall masts cross the city in a convoy at night, from south to north, and the nine bridges
// over the Kostverlorenvaart open one after another. They go at about 7 km/h.
function masts(city      ) {
  course(city, ['Olympisch Stadion', [4.854, 52.3435]], ['Het Schip', [4.8735, 52.3905]]);
  visits(city, [['Mercatorplein', [4.8507, 52.3707]], ['De Hallen', [4.868, 52.3668]], ['Erasmuspark', [4.8555, 52.3738]]]);
  cafes(city, [[4.8605, 52.3602], [4.8735, 52.3755]]);
  const water = [[4.8485, 52.342], [4.8507, 52.3484], [4.8523, 52.351], [4.8536, 52.3548], [4.8547, 52.358], [4.8575, 52.362], [4.8595, 52.3648], [4.8615, 52.367], [4.865, 52.3701], [4.8668, 52.3722], [4.8694, 52.3755], [4.8726, 52.3791], [4.874, 52.3808], [4.8791, 52.3818], [4.8812, 52.3846], [4.8815, 52.3852], [4.8832, 52.387], [4.8845, 52.3893], [4.8855, 52.3912]];
  const pts = water.map((spot) => city.spot(...(spot                    )));
  const at = pts.map((_, i) => pts.slice(1, i + 1).reduce((sum, p, j) => sum + gap(p, pts[j]), 0));
  const [speed, ahead, length] = [2, 700 + 1900 * hash(`${city.day} boats`), 350]; // metres in a second, on their way at the start (which decides the best order of the places), and from the first boat to the last
  city.boat = { pts, at, times: at.map((d) => (d - ahead) / speed), fleet: 4, behind: length / 3 };
  // Zeilbrug, Theophile de Bockbrug, Overtoomse Sluis, Kinkerbrug, Wiegbrug, Beltbrug, Van Hallbrug, Kattenslootbrug and Willemsbrug
  city.bridges = [2, 3, 4, 6, 8, 10, 11, 13, 15].map((k) => {
    const { street } = city.under(...(pts[k]            ), 90, city.streets.filter((s) => crosses(s, pts[k - 1], pts[k]) || crosses(s, pts[k], pts[k + 1])));
    const from = Math.max(0, (at[k] - 100 - ahead) / speed);
    return { street, spot: pts[k], from, until: Math.max(0, (at[k] + length + 40 - ahead) / speed) };
  }).filter(({ until }) => until); // the boats have passed the first ones
  city.rules = { battery: 0.6, pedal: 2, legs: 0.75, tired: 0.4, wind: breeze(-55, 5), closed: new Map(city.bridges.map((b) => [b.street.i, [[b.from, b.until]]])) };
}

// King's Day: the centre is closed to cars, so its lights are off. But around the parties the streets fill with people in orange.
// Each crowd starts at its own minute, grows, and leaves only walking pace. The places are real, see the README, the minutes are not.
//   name, spot, minutes at which the crowd starts (from and to), whether it is one to pass, how far it grows if not as usual
const PARTIES          = [
  ['Heinekenplein', [4.8915, 52.3557], [4, 11], true], // first, as its sign has the least room
  ['Noordermarkt', [4.886, 52.3797], [0, 1], true, 340], ['Vondelpark', [4.8737, 52.3602], [4, 9], true], ['Nieuwmarkt', [4.9005, 52.3724], [0, 8], true],
  ['Amstelveld', [4.8968, 52.3634], [2, 9], true],
  ['Leidseplein', [4.8828, 52.3642], [1, 6]], ['Rembrandtplein', [4.8965, 52.366], [1, 6]], ['Spui', [4.8895, 52.3683], [0, 5]],
];
const CROWD = { small: 80, grow: 0.75, pace: 0.38 }; // metres around the spot at first, metres a second, share of the usual speed
const BIG = 260; // metres around the spot in the end
const CENTRE = [[4.8755, 52.3845], [4.8765, 52.3745], [4.8772, 52.3665], [4.8815, 52.3626], [4.8895, 52.3603], [4.8985, 52.3592], [4.9055, 52.3606], [4.9095, 52.367], [4.9085, 52.3735], [4.9, 52.3795], [4.89, 52.3835], [4.883, 52.3875]];
function king(city      ) {
  course(city, ['Westerpark', [4.8775, 52.3862]], ['Sarphatipark', [4.8975, 52.3543]]);
  visits(city, PARTIES.filter(([, , , pass]) => pass).map(([name, spot]) => [name, spot]), 3);
  city.ask = 'Draw over two of the five parties';
  const outline = CENTRE.map((spot) => city.spot(...(spot                    )));
  const within = ([x, y]       ) => outline.reduce((odd, [x1, y1], i) => {
    const [x2, y2] = outline.at(i - 1);
    return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !odd : odd;
  }, false);
  city.lights = new Map([...city.lights].filter(([n]) => !within(city.nodes[n])));
  city.centre = outline;
  city.parties = PARTIES.map(([name, spot, [from, to], pass, big = BIG]) => {
    const [x, y] = city.spot(...(spot                    ));
    return { name, x, y, pass, big, from: Math.round(60 * (from + (to - from) * hash(`${city.day} ${name}`))) };
  });
  const full = new Map          (); // street -> the second at which a crowd reaches it
  for (const s of city.streets) for (const { x, y, big, from } of city.parties) {
    const off = gap(s.middle, [x, y]);
    if (off < big) full.set(s.i, Math.min(full.get(s.i) ?? Infinity, from + Math.max(0, off - CROWD.small) / CROWD.grow));
  }
  city.rules = { battery: 0.8, pedal: 2.5, legs: 0.65, tired: 0.6, wind: breeze(-45, 6), calm: { streets: new Set(city.streets.filter((s) => within(s.middle)).map((s) => s.i)), pace: 1 }, party: { full, ...CROWD } };
}

// The Sternfahrt: groups wait at their corners and roll on to the Alster without those who come too late. Each rider who comes along
// takes seconds off the time, so every group is worth a thought. With enough riders it is a critical mass as well, and the crossings
// are held for it. The places are real, sizes and minutes are not.
//   name, spot, minutes until which the group waits (from and to), sizes it can have, where it comes from
export const GROUPS          = [
  ['Steilshoop', [10.058, 53.6105], [9, 14], [5, 6], [10.03, 53.63]],
  ['Barmbek', [10.0445, 53.5872], [18, 23], [5, 6], [10.02, 53.61]],
  ['Jarrestadt', [10.0245, 53.5845], [22, 29], [3, 6], [10.0, 53.6]],
  ['Winterhude', [10.0055, 53.5915], [22, 28], [7, 9], [9.952, 53.62]],
  ['Wandsbek', [10.074, 53.5925], [12, 18], [3, 5], [10.105, 53.6]],
  ['Dulsberg', [10.061, 53.5815], [18, 23], [6, 8], [10.105, 53.585]],
  ['Eilbek', [10.047, 53.5685], [23, 28], [3, 6], [10.105, 53.555]],
  ['Hohenfelde', [10.029, 53.5605], [26, 32], [9, 12], [10.07, 53.55]],
];
const ROLL = 4.2; // metres a second a group rides on its own
function star(city      ) {
  course(city, ['Bramfeld', [10.0766, 53.612]], ['Jungfernstieg', [9.9937, 53.5532]]);
  city.treats = new Map          ();
  city.ask = 'Get to 16 riders, and no light stops you';
  city.crew = 3; // the player and two friends
  city.mass = 16; // more than 15 may ride as one group, § 27 StVO
  city.thanks = 5; // seconds that each rider takes off
  for (const [name, spot, [from, to], [least, most], origin] of GROUPS) {
    const luck = (what) => hash(`${city.day} ${name} ${what}`);
    const until = 60 * Math.round(from + (to - from) * luck('minute'));
    city.groups.set(near(city, spot), { name, size: least + Math.floor((most - least + 1) * luck('size')), until, speed: ROLL, origin });
  }
  city.places = city.places.filter(([name]) => name !== city.goalName && !GROUPS.some(([g]) => g === name));
  city.rules = { battery: 0.8, shove: 0.7, pedal: 2.5, tired: 0.6, traffic: { 2: 0.65, 3: 0.5, path: 0.7 } };
}

// The canals are frozen, and each is a street without cars and lights until it thaws. The city salts the main routes for cars and
// bikes, but not the small streets, so the quays are slow. Which canals freeze is real: those the city closes to boats in a frost.
const THAW      = { Brouwersgracht: [4, 8], Prinsengracht: [4, 8], Keizersgracht: [4, 9], Leidsegracht: [6, 9], Lijnbaansgracht: [7, 11], Reguliersgracht: [7, 11], Spiegelgracht: [7, 11], Boerenwetering: [9, 14] }; // minutes, from and to
function freeze(city      ) {
  const first = city.nodes.length;
  // Other days share the junctions, so this city gets its own.
  city.nodes = [...city.nodes, ...SPOTS];
  city.links = [...city.links, ...SPOTS.map(() => [])];
  const [ice, closed, canals] = [new Map          (), new Map          (), new Map          ()];
  for (const [spot, junction] of STEPS) ice.set(join(city, first + spot, junction, [], 'Steps').i, 0.3);
  for (const [name, a, b, flat] of CANALS) {
    const street = join(city, first + a, first + b, Array.from({ length: flat.length / 2 }, (_, i) => flat.slice(2 * i, 2 * i + 2)), name);
    street.rank = 2; // found by a finger from far out too
    ice.set(street.i, 1);
    if (!canals.has(name)) {
      const [from, to] = THAW[name] ?? [4, 9];
      canals.set(name, { name, until: 60 * Math.round(from + (to - from) * hash(`${city.day} ${name}`)), streets: [], small: !THAW[name] });
    }
    canals.get(name).streets.push(street);
    closed.set(street.i, [[canals.get(name).until, Infinity]]);
  }
  city.canals = [...canals.values()];
  course(city, ['Noordermarkt', [4.8863, 52.3797]], ['Beatrixpark', [4.8838, 52.3445]]);
  // Stalls with pea soup and hot chocolate on the ice, instead of pastries
  city.treatName = 'Koek-en-zopie';
  const spots = SPOTS.map((_, i) => first + i).filter((n) => city.home[n] < city.shortest - 300).sort((a, b) => hash(`${city.day} ${a} stall`) - hash(`${city.day} ${b} stall`));
  city.treats = new Map          ();
  for (const n of spots) {
    if (city.treats.size === 4) break;
    if ([...city.treats.keys()].every((t) => gap(city.nodes[t], city.nodes[n]) > 500)) city.treats.set(n, 10 + 5 * Math.floor(4 * hash(`${city.day} ${n} worth`)));
  }
  city.sorry = 'The ice has melted here';
  city.advice = 'Be there sooner, or take another canal';
  city.rules = { battery: 0.35, pedal: 2, legs: 0.5, tired: 0.4, wind: breeze(90, 5), ice, snow: 0.6, closed, gate: 'the ice' };
  // Ways to go, for tools/levels.ts
  const on = (spot) => { const p = city.spot(...(spot                    )); return SPOTS.reduce((best, q, i) => (gap(p, q) < gap(p, SPOTS[best]) ? i : best), 0) + first; };
  const without = (...names) => new Set(names.flatMap((name) => canals.get(name).streets.map((s) => s.i)));
  city.choices = [
    { name: 'streets', avoid: new Set(ice.keys()) },
    { name: 'Prinsengracht', via: on([4.8824, 52.369]), avoid: without('Keizersgracht') },
    { name: 'Keizersgracht', via: on([4.8846, 52.37]), avoid: without('Prinsengracht') },
    { name: 'both', via: on([4.8871, 52.3658]) },
    { name: 'Lijnbaansgracht', via: on([4.8775, 52.3705]), avoid: without('Prinsengracht', 'Keizersgracht') },
  ];
}


// Paris in July 2024: from 18 to 25 July the Seine was closed for an opening show on the water. Between Bir-Hakeim and
// Charles de Gaulle, bikes without a pass could only cross at these three bridges (guide of Paris en Selle, 15 July 2024).
// The quays, the houses at the river and the islands were closed too, and few cars were allowed around it. The outline of the
// closed zone here is close to that of the city's maps, not exact. Wind, crowds and the low battery are invented.
const OPEN = [['Invalides', 'Pont des Invalides'], ['Notre-Dame', 'Pont Notre-Dame'], ['Sully', 'Pont de Sully']];
const SEINE = [[2.2865, 48.8553], [2.2905, 48.8597], [2.2965, 48.8627], [2.302, 48.8633], [2.312, 48.8634], [2.3205, 48.8627], [2.33, 48.8597], [2.3385, 48.858], [2.3415, 48.857], [2.347, 48.8565], [2.3525, 48.8547], [2.357, 48.8525], [2.3605, 48.8503], [2.3655, 48.8455], [2.3685, 48.8427]];
const ARM = [[2.3415, 48.857], [2.3445, 48.8543], [2.347, 48.8533], [2.351, 48.8518], [2.355, 48.8505], [2.3585, 48.8498], [2.3655, 48.8455]]; // south of the islands
const QUAY = /^(Quai|Voie|Port|Promenade|Berges|Cours la Reine|Cours Albert|Tunnel|Souterrain|Avenue de New York|Allée|Jardin|Esplanade)/i;
const SMALL = /^Petit-Pont/; // leads on from Pont Notre-Dame
const ISLAND = /Cité|Lutèce|Parvis/; // the way between the two
// Squares and parks full of stands: [west, east, south, north], and whether bigger streets stay open
const STANDS = [[2.3185, 2.3235, 48.8642, 48.8668], [2.3235, 2.3325, 48.8615, 48.865, true], [2.2895, 2.3025, 48.8535, 48.859, true], [2.2868, 2.2925, 48.8597, 48.8622]];

function bridges(city      ) {
  const [seine, arm] = [SEINE, ARM].map((line) => line.map((spot) => city.spot(...(spot                    ))));
  const inside = ({ middle: [x, y] }     , [west, east, south, north]) => {
    const [[x0, y1], [x1, y0]] = [city.spot(west, south), city.spot(east, north)];
    return x > x0 && x < x1 && y > y0 && y < y1;
  };
  const free = new Set(OPEN.map(([, name]) => name));
  const over = city.streets.filter((s) => free.has(s.name) || SMALL.test(s.name));
  const shut = new Set(city.streets.filter((s) => {
    if (over.includes(s) || !inside(s, [2.2868, 2.3688, 48.842, 48.8665])) return false;
    const off = Math.min(beside(s.middle, seine), beside(s.middle, arm));
    return (off < 170 && QUAY.test(s.name)) || (off < 130 && /^(Pont|Passerelle)/.test(s.name)) || (off < 75 && !ISLAND.test(s.name))
      || STANDS.some(([w, e, s0, n, small]) => inside(s, [w, e, s0, n]) && (!small || s.rank === 1));
  }));
  // The short bits of quay that lead on from an open bridge
  for (const { a, b } of over) for (const n of [a, b]) for (const { street } of city.links[n]) if (street.length < 45) shut.delete(street);
  city.close(shut);
  course(city, ['Saint-Lazare', [2.3255, 48.8763]], ['Denfert-Rochereau', [2.3325, 48.8339]]);
  city.treats = new Map([...city.treats].slice(0, 4)); // there is enough to see already

  city.river = line(seine);
  city.quays = [...shut].filter((s) => /^(Quai|Cours|Port)/.test(s.name) && beside(s.middle, seine) < 130);
  city.barrier = 'Fenced off here';
  city.open = OPEN.map(([name, full]) => {
    const streets = city.streets.filter((s) => s.name === full);
    const longest = streets.reduce((a, b) => (b.length > a.length ? b : a));
    return { name, streets, spot: longest.middle, via: longest.a };
  });
  const posts = [...shut].flatMap((s) => s.pts);
  const calm = new Set(city.streets.filter((s) => inside(s, [2.28, 2.375, 48.838, 48.875]) && posts.some((p) => gap(p, s.middle) < 260)).map((s) => s.i));
  const crowd = new Set(city.open.flatMap((b) => b.streets.map((s) => s.i)));
  city.rules = { battery: 0.48, pedal: 3.5, legs: 0.65, tired: 0.4, wind: breeze(90, 5), calm: { streets: calm               , pace: 1.12 }, crowd: { streets: crowd               , pace: 0.6 } };
  // Sully leads too far east from here to win.
  city.choices = city.open.slice(0, 2).map((b) => ({ name: b.name, via: b.via, most: 1.45 * city.shortest, avoid: new Set(city.open.filter((o) => o !== b).flatMap((o) => o.streets.map((s) => s.i))) }));
}

// The race of the newspaper couriers, 1926 to the late 1950s: from Rue Réaumur to Place du Tertre with 15 kg of papers. Start,
// goal and weight are real. The kiosks and how the 15 kg are shared out are not, and that differs from day to day.
const KIOSKS = [['Palais-Royal', [2.3367, 48.8635]], ['République', [2.3636, 48.8674]], ['Gare de l’Est', [2.359, 48.8765]], ['Opéra', [2.3316, 48.8720]]];
const BUNDLES = [7, 4, 3, 1];
function papers(city      ) {
  course(city, ['Rue Réaumur', [2.3463, 48.8671]], ['Place du Tertre', [2.3407, 48.8865]]);
  visits(city, KIOSKS);
  const order = KIOSKS.map(([name]) => name).sort((a, b) => hash(`${city.day} ${a} bundle`) - hash(`${city.day} ${b} bundle`));
  for (const stop of city.stops.values()) stop.kg = BUNDLES[order.indexOf(stop.name)];
  city.kilos = 15;
  city.ask = 'Draw past all four kiosks, in any order';
  city.rules = { battery: 1.4, pedal: 2.5, legs: 0.9, tired: 0.8, heavy: { flat: 0.22, up: 7 } };
}

// The morning of the Berlin marathon. Its course, painted on the streets as a blue line, is free of cars and its lights are off. But
// the first racers, on handbikes, come from behind at 39 km/h, and from then on the course is theirs. How far away they are
// differs from day to day, so it does as well where it is best to turn off. The course is real (from km 24 on), the minutes are not.
const COURSE = [[13.3325, 52.465], [13.322, 52.4565], [13.3085, 52.4668], [13.29, 52.4705], [13.2812, 52.4772], [13.2985, 52.4865], [13.3147, 52.4905], [13.3132, 52.4955], [13.3155, 52.4995], [13.32, 52.5012], [13.327, 52.5025],
  [13.3352, 52.5047], [13.3432, 52.5017], [13.3537, 52.4995], [13.3625, 52.4975], [13.3675, 52.5043], [13.3765, 52.5094], [13.39, 52.5105], [13.3893, 52.517], [13.3787, 52.5163]];
const MARKS = [['Fehrbelliner Platz', 6], ['Ku’damm', 10], ['Nollendorfplatz', 13], ['Potsdamer Platz', 16]]; // where signs say when the racers come
function runners(city      ) {
  course(city, ['Roseneck', COURSE[4]], ['Brandenburger Tor', COURSE.at(-1)]);
  const nodes = [near(city, COURSE[0])];
  for (const spot of COURSE.slice(1)) for (const n of city.way(nodes.at(-1), near(city, spot))) {
    if (nodes.includes(n)) nodes.length = nodes.indexOf(n); // no way there and back
    nodes.push(n);
  }
  const spots = COURSE.map((spot) => nodes.reduce((a, b) => (gap(city.nodes[b], city.spot(...(spot                    ))) < gap(city.nodes[a], city.spot(...(spot                    ))) ? b : a)));
  const on = march(city, nodes, { length: 1e6, speed: 10.8, pace: 0.35, every: 80, open: 14, name: 'Racers', line: '#2b6bff' });
  on.head = Math.round(on.nodes.get(city.start) - 1000 - 2000 * hash(`${city.day} racers`)); // metres along the course
  on.marks = MARKS.map(([name, k]) => ({ name, node: spots[k], until: (on.nodes.get(spots[k]) - on.head) / on.speed }));
  city.lights = new Map([...city.lights].filter(([n]) => !on.nodes.has(n)));
  city.treats = new Map          (); // so that the signs can be read
  city.queue = 'Waiting for a gap in the race';
  city.rules = { battery: 0.5, pedal: 2.6, legs: 0.7, tired: 0.4, wind: breeze(0, 4), march: on, calm: { streets: new Set(on.spans.keys()), pace: 1.2 } };
  // How far to follow the course, for tools/levels.ts
  const after = (n        ) => new Set([...on.spans].filter(([, [from]]) => from >= on.nodes.get(n)).map(([i]) => i));
  city.choices = [['never', 4], ['Fehrbellin', 6], ['Kudamm', 10], ['Nollendorf', 13], ['Potsdamer', 16]].map(([name, k]       ) => ({ name, via: k > 4 ? spots[k] : undefined, avoid: after(spots[k]) }));
}

// Berlin at night: about a third of its lights are switched off then, and also in this level. Whole streets sleep, others every night.
// Who follows one rolls through, who comes from the side has to give way.
const ASLEEP = 0.36; // share of the streets
function shift(city) {
  course(city, ['Frankfurter Tor', [13.454, 52.5158]], ['Savignyplatz', [13.3225, 52.5058]]);
  const main = (n        ) => city.links[n].map((l) => l.street).reduce((a, b) => (b.rank > a.rank ? b : a));
  const sleeps = (name        ) => Boolean(name) && hash(`${city.day} ${name} asleep`) < ASLEEP;
  const off = ([n]       ) => sleeps(main(n).name);
  const count = new Map          (); // lights of each street
  for (const n of city.lights.keys()) count.set(main(n).name, (count.get(main(n).name) ?? 0) + 1);
  city.dark = new Map([...city.lights].filter(off));
  city.lights = new Map([...city.lights].filter((l) => !off(l)));
  city.asleep = city.streets.filter((s) => s.rank > 1 && count.get(s.name) > 2 && sleeps(s.name));
  city.treats = new Map          ();
  cafes(city, [[13.3895, 52.5265], [13.3535, 52.4995]]);
  city.cafeName = 'Späti';
  city.rules = { battery: 0.95, pedal: 2.5, legs: 0.95, tired: 0.7, wind: breeze(0, 5), calm: { streets: new Set(city.asleep.map((s) => s.i)), pace: 1.3 } };
  city.choices = [['north', [13.3465, 52.5255]], ['centre', [13.35, 52.5145]], ['south', [13.3432, 52.5017]]].map(([name, spot]) => ({ name, via: near(city, spot) }));
}

// Bike lanes that Paris opened or rebuilt since 2019: [name, year, [south, north]
// if only a part of the street is meant]. Sources are in the README, see "100% vélo".
// The one from République to Opéra bears the name of a cyclist who was killed, so it isn't for eating.
const FRESH          = [
  ['Rue de Rivoli', 2019], ['Boulevard de Sébastopol', 2019], ['Boulevard Voltaire', 2019], ['Rue du Faubourg Saint-Antoine', 2022], ['Boulevard Saint-Martin', 2024],
  ['Boulevard Henri IV', 2025], ['Rue du Chemin Vert', 2025], ['Avenue Parmentier', 2026, [48.857, 48.8655]], ['Rue de Charenton', 2026, [48.8494, 48.854]],
];
// Where works are to start in 2027, https://lebonbon.fr/paris/news/velo-nouvelles-pistes-cyclables-paris-2027/
const SOON = [['Avenue Ledru-Rollin', [48.845, 48.858]], ['Avenue du Docteur Arnold Netter', [48.84, 48.848]], ['Rue des Pyrénées', [48.847, 48.857]]];
const CRUMB = 0.05; // seconds that a metre of bike lane takes off
const NEWEST = 2025;
const FRESHER = 7; // a lane since then takes that many times as much, more than riding it takes with its lights and the way there

function lanes(city      ) {
  course(city, ['Louvre', [2.3364, 48.8611]], ['Nation', [2.3959, 48.8483]]);
  city.treats = new Map          ();
  const inner = ([x]       ) => x > city.nodes[city.start][0] - 40 && x < city.spot(2.42, 0)[0]; // nothing to fetch behind the start, and suburbs have streets of the same names
  const part = (name, [south, north]        = [48.83, 48.89]) => city.streets.filter((s) => s.name === name && inner(s.middle) && s.middle[1] < city.spot(0, south)[1] && s.middle[1] > city.spot(0, north)[1]);
  city.dots = new Map          (); // street -> seconds off for riding all of it, the first time
  city.fresh = FRESH.map(([name, year, rows]) => {
    const streets = part(name, rows).filter((s) => s.lane);
    for (const s of streets) city.dots.set(s.i, Math.max(1, Math.round(s.length * CRUMB * (year >= NEWEST ? FRESHER : 1))));
    return { name, year, big: year >= NEWEST, streets, seconds: streets.reduce((sum, s) => sum + city.dots.get(s.i), 0) };
  });
  city.soon = SOON.map(([name, rows]       ) => ({ name, streets: part(name, rows) }));
  city.rules = { battery: 0.35, pedal: 2, legs: 0.7, tired: 0.6, shove: 0.1, wind: breeze(18, 5) };
}

// Metres from a spot to a line
const beside = (p, line) => Math.min(...line.slice(1).map((b, k) => {
  const a = line[k];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / gap(a, b) ** 2));
  return gap(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
}));

// A line with the metres along it
const line = (pts         ) => ({ pts, at: pts.map((_, i) => pts.slice(1, i + 1).reduce((sum, p, j) => sum + gap(p, pts[j]), 0)) });

// Green wave: the lights along three of Hamburg's bike routes switch for bikes, one after another
const WAVES          = [
  ['Route 1', ['1'], [[9.9325, 53.5497], [9.9925, 53.5513], [10.005, 53.553]]],
  ['Route 2', ['16', '2'], [[9.9352, 53.5565], [9.955, 53.5722], [9.9985, 53.5572]]],
  ['Route 5', ['5', '6'], [[9.9925, 53.5513], [9.9985, 53.5572], [10.0135, 53.5665], [10.0215, 53.5735]]],
];
// Junctions along bike routes, past these spots
function trunk(city      , names, spots) {
  const nodes = [near(city, spots[0])];
  for (const spot of spots.slice(1)) {
    const [from, to] = [nodes.at(-1), near(city, spot)];
    const best = new Map([[from, 0]]);
    const came = new Map          ();
    const heap = [[0, from]];
    while (heap.length) {
      const [d, n] = pop(heap);
      if (n === to) break;
      if (d > best.get(n)) continue;
      for (const { street, to: next } of city.links[n]) {
        const e = d + street.length * (street.routes.some((r) => names.includes(r.name)) ? 1 : 4);
        if (e >= (best.get(next) ?? Infinity)) continue;
        best.set(next, e);
        came.set(next, n);
        push(heap, [e, next]);
      }
    }
    const part = [];
    for (let n = to; n !== from; n = came.get(n)) part.unshift(n);
    for (const n of part) {
      if (nodes.includes(n)) nodes.length = nodes.indexOf(n); // no way there and back
      nodes.push(n);
    }
  }
  return nodes;
}
function wave(city      ) {
  course(city, ['Altona', [9.9352, 53.5565]], ['St. Georg', [10.0128, 53.5655]]);
  city.treats = new Map          (); // so that the waves can be seen
  const lights = new Map(city.lights);
  const taken = new Set     ();
  city.waves = WAVES.map(([name, routes, spots]) => {
    const line = march(city, trunk(city, routes, spots), { name, speed: 6.7, every: 80, band: 26 });
    line.first = Math.round(80 * hash(`${city.day} ${name}`));
    line.on = new Set(line.spans.keys());
    for (const [n, at] of line.nodes) {
      if (!lights.has(n)) continue;
      if (taken.has(n)) lights.delete(n); // where two waves meet, the light is off
      else lights.set(n, { ...lights.get(n), offset: `${name} ${at}`       , wave: { ...line, at } });
      taken.add(n);
    }
    return line;
  });
  city.lights = lights;
  city.rules = { battery: 0.85, legs: 0.7, tired: 0.4, wind: breeze(180, 5), traffic: { 1: 0.8, 2: 0.55, 3: 0.45, path: 0.65 }, waves: { streets: new Set(city.waves.flatMap(({ on }) => [...on])) } };
  city.choices = [['south', [9.965, 53.5497]], ['north', [9.972, 53.5632]], ['straight', [9.9655, 53.5563]]].map(([name, spot]) => ({ name, via: near(city, spot) }));
}

// Between the showers: rain drifts over the city with the wind, and whoever rides in it is slow
function showers(city      ) {
  course(city, ['Landungsbrücken', [9.9698, 53.5462]], ['Stadtpark', [10.018, 53.5945]]);
  const luck = (what) => hash(`${city.day} ${what}`);
  const a = -0.35 + 0.7 * luck('sky'); // they come from the west, a little from the north or south
  const [vx, vy] = [5 * Math.cos(a), 5 * Math.sin(a)];
  const [x, y] = city.spot(9.992, 53.572); // the middle of the trip
  // One line of showers after another, each with gaps in other places
  const list = [];
  for (const [i, back] of [-600, 1300, 3400, 5600, 7800].entries()) for (const side of [-2300, 0, 2300]) {
    const [along, across] = [-back + 700 * (luck(`${i} ${side} along`) - 0.5), side + 900 * (luck(`${i}`) - 0.5) + 600 * (luck(`${i} ${side} across`) - 0.5)];
    list.push({ x: x + Math.cos(a) * along - Math.sin(a) * across, y: y + Math.sin(a) * along + Math.cos(a) * across, vx, vy, r: 520 + 330 * luck(`${i} ${side} size`) });
  }
  city.treats = new Map          ();
  city.rules = { battery: 0.55, pedal: 2, legs: 0.62, tired: 0.4, shove: 0.8, wind: breeze(-50, 4), rain: { showers: list, pace: 0.45 } };
  city.choices = [['west', [9.9905, 53.5745]], ['east', [10.0145, 53.5715]], ['far west', [9.977, 53.578]]].map(([name, spot]) => ({ name, via: near(city, spot) }));
}

// The couriers' race: each parcel has to be picked up before it can be delivered
const PARCELS          = [['Red', '#ff4326', 'Checkpoint Charlie', [13.3904, 52.5075]], ['Blue', '#2b6bff', 'Friedrichstraße', [13.387, 52.5205]], ['Green', '#00a875', 'Hackescher Markt', [13.4022, 52.5228]]];
const DOORS          = [['Gendarmenmarkt', [13.3922, 52.5137]], ['Hausvogteiplatz', [13.3997, 52.5125]], ['Alexanderplatz', [13.4125, 52.522]]];
function couriers(city      ) {
  course(city, ['Brandenburger Tor', [13.3795, 52.5163]], ['Jannowitzbrücke', [13.418, 52.5145]]);
  const doors = [...DOORS].sort((a, b) => hash(`${city.day} ${a[0]}`) - hash(`${city.day} ${b[0]}`));
  for (const [i, [parcel, colour, name, spot]] of PARCELS.entries()) {
    const [door, at] = doors[i];
    const [from, to] = [near(city, spot), near(city, at)];
    city.stops.set(from, { name, parcel, colour, home: city.distances(from) });
    city.stops.set(to, { name: door, parcel, colour, after: from, home: city.distances(to) });
  }
  city.treats = new Map          ();
  city.places = city.places.filter(([name]) => name !== city.startName && ![...city.stops.values()].some((s) => s.name === name));
  tour(city);
  city.ask = 'Pick up each parcel, then deliver it';
  city.rules = { battery: 0.5, pedal: 2.5, legs: 0.75, tired: 0.4, wind: breeze(-10, 6) };
}

// Against the storm: the wind turns while one rides
const GALE = [['Kwakersplein', [4.8715, 52.3675]], ['Vondelpark', [4.876, 52.36]], ['Artis', [4.913, 52.3668]]];
function gale(city      ) {
  course(city, ['Frederiksplein', [4.8985, 52.3597]], ['Rembrandtplein', [4.8965, 52.366]]);
  visits(city, GALE);
  const luck = (what) => hash(`${city.day} gale ${what}`);
  const from = [-80, -40, 20, 170][Math.floor(4 * luck('from'))];
  const by = luck('way') < 0.5 ? 100 : -100;
  city.ask = 'Draw past all three places, in any order';
  const at = Math.round(60 * (5 + 6 * luck('at')));
  city.rules = { battery: 0.5, pedal: 2, legs: 0.85, tired: 0.4, wind: { kmh: 19, open: new Set        (city.streets.filter((s) => s.rank > 1).map((s) => s.i)), calm: 0.5, turn: { from, to: from + by, at, over: 60 } }         };
}

// The last day up to `day` on which a city is on, or -1 if there was none
export function lastDay(id, day        ) {
  while (day >= 0 && cityOf(day) !== id) day--;
  return day;
}

function traffic(city) {
  city.rules = { battery: 0.7, legs: 0.6, tired: 0.4, wind: breeze(180, 7), traffic: { 2: 0.65, 3: 0.45, path: 0.75 } };
  for (const spot of [[9.933, 53.5525], [9.9635, 53.5625], [9.96, 53.551]]) city.cafes.set(city.junction(...city.spot(...(spot                    ))), { share: 0.25, seconds: 120 });
  // Line 62 along the river, from Övelgönne to Landungsbrücken
  const pier = city.junction(...(city.spot(9.9698, 53.5462)                    ));
  const river = [[9.9150, 53.5432], [9.9230, 53.5424], [9.9365, 53.5429], [9.9510, 53.5438], [9.9620, 53.5445], [9.9690, 53.5452]].map((p) => city.spot(...(p                    )));
  city.ferries = [join(city, city.start, pier, river, 'Ferry 62', { first: 60, every: 900, crossing: 1050, treat: 120 })];
}

function storm(city      ) {
  city.start = city.junction(...(city.spot(9.979, 53.5484)                    ));
  city.startName = 'Michel';
  [city.goalName, city.goal] = ['Fernsehturm', city.junction(...(city.spot(9.9758, 53.5630)                    ))]; // away from the water, and about as far from either end of the quays
  city.home = city.distances(city.goal);
  city.treats = new Map          ();
  for (const [name, minutes, spot] of [['Fischmarkt', 15, [9.951, 53.5447]], ['Dockland', 22, [9.9365, 53.5442]], ['Speicherstadt', 22, [9.9887, 53.5438]]]         ) {
    const n = city.junction(...(city.spot(...(spot                    ))                    ));
    city.stops.set(n, { name, until: minutes * 60, home: city.distances(n) });
  }
  city.places = city.places.filter(([name]) => ![...city.stops.values()].some((s) => s.name === name) && name !== city.startName && name !== city.goalName); // they have signs of their own
  tour(city);
  // The streets along the quays. The height data is too coarse for them, so they are listed by hand.
  const quays = { Fischmarkt: ['Große Elbstraße', 'St. Pauli Fischmarkt', 'Fischmarkt'], Dockland: ['Van-der-Smissen-Straße', 'Neumühlen'], Speicherstadt: ['Am Sandtorkai', 'Brooktorkai', 'Kehrwieder', 'Pickhuben', 'Am Sande'] };
  const flood = new Map          ();
  for (const { name, until } of city.stops.values()) for (const s of city.streets) if (quays[name].includes(s.name)) flood.set(s.i, { until, wade: 0.35 });
  const shore = /Hafenstraße|Landungsbr|Johannis|Vorsetzen|Baumwall|Niederbaum/;
  const open = new Set(city.streets.filter((s) => flood.has(s.i) || shore.test(s.name)).map((s) => s.i));
  city.rules = { battery: 0.8, pedal: 2.5, legs: 0.85, tired: 0.4, wind: breeze(20, 3, 0.4, open), flood };
}

// The shortest way past the places
function tour(city      ) {
  city.shortest = city.onward(city.start, [...city.stops.keys()]);
  city.best = [city.start];
  for (let todo = [...city.stops.keys()]; todo.length > city.spare; ) {
    const from = city.best.at(-1);
    const next = todo.filter((n) => !todo.includes(city.stops.get(n).after)).reduce((a, b) => (via(city, from, b, todo) < via(city, from, a, todo) ? b : a));
    city.best.push(...city.way(from, next));
    todo = todo.filter((n) => n !== next);
  }
  city.best.push(...city.way(city.best.at(-1), city.goal));
}

const via = (city      , from        , stop, todo) => city.stops.get(stop).home[from] + city.onward(stop, todo.filter((n) => n !== stop));

[LEVELS.hamburg[2], LEVELS.hamburg[3]] = [LEVELS.hamburg[3], LEVELS.hamburg[2]];
