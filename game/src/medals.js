// The times to beat. They come from trying many ways with both bikes, without boosters: for most days ahead
// of time and thoroughly (src/days.ts), otherwise a few here.
import { Route } from './route.js';
import { Ride, STEP, bikesIn } from './ride.js';
                                      

export const MEDALS          = [['Gold', 1], ['Silver', 1.12], ['Bronze', 1.35]];
const TRIES = 30; // ways to ride

// Yields after each ride so that the page can draw in between, and returns the gold time in seconds.
export function* golden(city      ) {
  if (city.gold) return city.gold;
  if (city.stops.size) return yield* tour(city);
  const treats = [...city.treats.keys()].sort((a, b) => city.home[b] - city.home[a]);
  const ways = new Map          (); // two sets of pastries can share a way
  for (let set = 0; set < 1 << treats.length; set++) {
    const stops = treats.filter((_, i) => set & (1 << i));
    if (stops.length > 4) continue;
    for (const green of [false, true]) {
      const nodes = [city.start];
      for (const n of [...stops, city.goal]) nodes.push(...leg(city, nodes.at(-1), n, green));
      const route = new Route(city, nodes);
      const saved = nodes.reduce((sum, n) => sum + (stops.includes(n) ? city.treats.get(n) : 0), 0);
      const riding = route.legs.reduce((sum, l) => sum + l.street.length / (6.9 + l.street.extra / 3.6), 0);
      ways.set(nodes.join(), { route, guess: riding + route.legs.filter((l) => l.light).length * 7 - saved });
    }
    if (set % 4 === 3) yield;
  }
  let best = Infinity;
  for (const { route } of [...ways.values()].sort((a, b) => a.guess - b.guess).slice(0, TRIES)) {
    for (const bike of bikesIn(city.of)) {
      const ride = new Ride(route, bike);
      while (ride.mode === 'ride') ride.step(STEP);
      if (ride.mode === 'done') best = Math.min(best, ride.time);
      yield;
    }
  }
  return Math.ceil(best / 5) * 5;
}

// The same for a city with places to pass, in every order
function* tour(city      ) {
  const orders = (list) => (list.length ? list.flatMap((n) => orders(list.filter((m) => m !== n)).map((o) => [n, ...o])) : [[]]);
  let best = Infinity;
  for (const order of orders([...city.stops.keys()])) for (const bike of bikesIn(city.of)) {
    const nodes = [city.start];
    for (const n of [...order, city.goal]) nodes.push(...leg(city, nodes.at(-1), n));
    const ride = new Ride(new Route(city, nodes), bike);
    while (ride.mode === 'ride') ride.step(STEP);
    if (ride.mode === 'done') best = Math.min(best, ride.time);
    yield;
  }
  return Math.ceil(Math.min(best, city.shortest / 5) / 5) * 5;
}

const known = new WeakMap();
function leg(city      , a, b, green = false) {
  if (!known.has(city)) known.set(city, new Map          ());
  const ways = known.get(city);
  const key = `${a} ${b} ${green}`;
  if (!ways.has(key)) ways.set(key, city.way(a, b, [], green));
  return ways.get(key);
}

// The slowest time for each medal, gold first
export const marks = (gold) => MEDALS.map(([name, k]) => ({ name, time: Math.round((gold * k) / 5) * 5 }));

export const medal = (gold        , time        ) => marks(gold).find((m) => time <= m.time)?.name ?? null;
