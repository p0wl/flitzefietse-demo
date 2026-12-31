// The first ride: a short real stretch of Hamburg that has one of everything. While riding, a small card says what comes
// next, just before the bike gets there, and time runs more slowly until it is read. Nothing stops the ride and nothing
// has to be confirmed. Nothing counts either: no medals, no best time.
// The hints look at the way that was drawn, not at a script. So whoever takes another way gets the hints that fit it.
import { City } from './city.js';
import { BOOSTERS, Route } from './route.js';
import { Ride } from './ride.js';

export const MAP = 'hamburg';
const FROM = [9.96086, 53.55271]; // Wohlwillstraße
const TREAT = [9.96481, 53.56007];
const TO = [9.96551, 53.56411]; // Schanzenstraße
const WORTH = 10; // seconds the pastry takes off

export const FLOW = 8; // seconds of riding in one real second
const READ = 0.35; // share of that while a card is new
const NEW = 2.6; // real seconds a card counts as new
const LEAST = 3.2; // and stays at least
const MOST = 5; // and at most, unless the bike stands at the light it is about

// The kinds of streets for bikes: the first that fits a street explains it.
const LANES = [
  { id: 'highway', is: (s) => s.route === 2, title: () => 'Bike highway', look: 'Dark green' },
  { id: 'route', is: (s) => s.route === 1, title: (s) => `Bike route ${s.routes[0].name}`, look: 'Strong green' },
  { id: 'street', is: (s) => s.lane === 'street', title: () => 'Bike street', look: 'All pale green' },
  { id: 'path', is: (s) => s.lane, title: () => 'Bike lane', look: 'Thin green' }, // painted or beside the street, both count the same
];

export function practice() {
  const city = new City(MAP, 'practice'       );
  const at = (spot) => city.junction(...(city.spot(...(spot                    ))                    ));
  const [start, treat, goal] = [FROM, TREAT, TO].map(at);
  Object.assign(city, { practice: true, start, goal, startName: 'Wohlwillstraße', goalName: 'Schanzenstraße', ends: { start: ['Wohlwillstraße', start], goal: ['Schanzenstraße', goal] } });
  city.home = city.distances(goal);
  city.shortest = city.home[start];
  city.best = [start, ...city.way(start, goal)];
  city.treats = new Map([[treat, WORTH]]);
  // One traffic light is enough to understand them.
  const first = new Route(city, city.best).legs.find((l) => l.light);
  city.lights = new Map([...city.lights].filter(([n]) => first && city.sameLights(n, first.to)));
  return city;
}

// Set the light so that it is red from when its card shows until shortly after the bike gets there.
export function setLight(route       , bike        ) {
  const { city } = route;
  const leg = route.legs.find((l) => l.light);
  if (!leg) return;
  const ride = new Ride(new Route(city, route.nodes, [{ kind: 'light', node: leg.to }]), bike);
  while (ride.mode === 'ride' && ride.d < leg.start + leg.length - 1) ride.step();
  const red = (s) => city.signal(leg.to, leg.street, ride.clock + s) === 'red';
  const lights = [...city.lights.values()];
  for (let offset = 0; offset < 200; offset++) {
    for (const light of lights) light.offset = offset;
    if (red(-16) && red(0) && red(14) && !red(20)) return;
  }
}

// The hints in the order they matter: where the thing begins and ends on the way, how many metres before it the card
// comes, and what it says. `press` is the button to use.
const HINTS        = [
  ...LANES.map((lane) => ({ id: lane.id, icon: lane.id, ahead: 40, most: 3.8, find: (route, d) => stretch(route, d, (s) => LANES.find((l) => l.is(s)) === lane), say: ({ legs }, { from }) => {
    const { street } = legs.find((l) => l.start >= from);
    return { title: lane.title(street), text: `${lane.look}, ${street.extra} km/h faster` };
  } })),
  {
    id: 'light', icon: 'light', ahead: 110, press: 'boost',
    find: ({ legs }, d) => legs.filter((l) => l.light && l.start + l.length > d).map((l) => ({ from: l.start + l.length, to: l.start + l.length, node: l.to }))[0],
    say: ({ greens, boosts }, { node }) => (greens.has(node) ? { title: 'Green for you', text: 'No waiting at this light', done: true }
      : { title: 'Red light ahead', text: boosts.length < BOOSTERS ? 'Tap “Green light” to ride through' : 'Red lights cost time' }),
  },
  {
    id: 'smooth', icon: 'smooth', ahead: 70, press: 'boost',
    find: (route, d) => stretch(route, d, (s) => s.stones),
    say: ({ smooths, boosts }, { to }) => (smooths.some(([, end]) => end >= to - 1) ? { title: 'Smooth ride', text: 'These cobbles don’t slow you', done: true }
      : { title: 'Cobbles slow you', text: boosts.length < BOOSTERS ? 'Tap “Smooth cobbles” to glide' : 'Ride around them if you can' }),
  },
  {
    id: 'treat', icon: 'treat', ahead: 60,
    find: ({ legs, city }, d) => legs.filter((l) => city.treats.has(l.to) && l.start + l.length > d).map((l) => ({ from: l.start + l.length, to: l.start + l.length }))[0],
    say: ({ city }) => ({ title: city.treatName, text: `It takes ${WORTH} s off your time` }),
  },
  {
    id: 'wind', icon: 'wind', press: 'gust', ahead: 0,
    // On a free stretch, once the rest is explained
    find: ({ legs, winds, boosts, length }, d) => (!legs.length || length - d < 120 || (!winds.length && boosts.length >= BOOSTERS) ? null : { from: d, to: length }),
    last: true,
    say: ({ winds }) => (winds.length ? { title: 'What a push!', text: '10 km/h faster for 300 m', done: true } : { title: 'Need a push?', text: 'Tap “Tailwind”' }),
  },
];

// The next stretch of streets of one kind, from the bike on
function stretch({ legs }, d, is) {
  const i = legs.findIndex((l) => l.start + l.length > d && is(l.street));
  if (i < 0) return null;
  let k = i;
  while (legs[k + 1] && is(legs[k + 1].street)) k++;
  return { from: legs[i].start, to: legs[k].start + legs[k].length };
}

export class Teacher {
                                            

  constructor() {
    this.seen = new Set     ();
    this.card = null; // { id, icon, title, text, press, age, spot }
  }

  // How fast time runs now
  get flow() {
    return FLOW * (this.card && this.card.age < NEW && !this.card.done ? READ : 1);
  }

  // `dt` in real seconds. Says which card to show, if any.
  look(ride      , dt        ) {
    const { route, d } = ride;
    const { card } = this;
    if (card) {
      card.age += dt;
      const waits = ride.red !== null && card.id === 'light';
      const past = d > card.spot.to;
      if (!waits && (past || card.age > (card.hint.most ?? MOST)) && card.age > LEAST) this.card = null;
      else this.write(card, route);
      return this.card;
    }
    for (const hint of HINTS) {
      if (this.seen.has(hint.id) || (hint.last && HINTS.some((h) => !h.last && !this.seen.has(h.id) && h.find(route, d)))) continue;
      const spot = hint.find(route, d);
      if (!spot || spot.from - d > hint.ahead) continue;
      this.seen.add(hint.id);
      this.card = { hint, id: hint.id, icon: hint.icon, spot, age: 0 };
      this.write(this.card, route);
      break;
    }
    return this.card;
  }

  // Using the joker changes what the card says, and gives time to read that.
  write(card, route       ) {
    const { title, text, done = false } = card.hint.say(route, card.spot);
    if (done && !card.done) card.age = Math.min(card.age, LEAST - 1.6);
    Object.assign(card, { title, text, done, press: done || route.boosts.length >= BOOSTERS ? null : card.hint.press ?? null });
  }
}
