// One ride along a route. The same route, bike and day always give the same ride.
import { blows } from './city.js';
import { BOOSTERS, Route, SIGHT, nameOf } from './route.js';
                                                                               
                                      

const TURN = 25; // metres of detour that are worth a turn less, for each radian
export const STEP = 0.05; // seconds
// The version of everything that decides a time: this file, route.ts, city.ts, levels.ts and the maps. It goes up when the same
// ride takes another time than before, as a server refuses rides of another version than the day was made for.
export const RULES = '5';

const KMH = 1 / 3.6;
const BRAKE = 2.6; // m/s²
const YIELD = 1.5; // m/s, where a light is off and the other street goes first
const STONES = 0.62; // share of the top speed on cobbles
const JOLTS = 1.5; // cobbles cost this much more strength
const GUST = 10; // km/h more with wind from behind
export const WAVE = 3; // green lights in a row that make a green wave
const SURF = 9; // seconds its push lasts
const CALM = 12; // km/h of tailwind that would make riding cost nothing
const LEAST_EFFORT = 0.5; // even then it costs this share

// top is km/h. push is m/s² from standing; it shrinks towards the top speed, the more the higher `fade`, and at 0 not at all.
// On slopes, up divides the top speed by 1 + up × slope, down adds km/h for each 1 of slope, and climbing costs
// `climb` × slope more strength. battery and legs are the metres each lasts on smooth, level streets. start is metres of strength for each m/s gained.
// wind is how much of the wind it feels from ahead and from behind: a motor hardly minds the first and stops helping at 25 km/h with the second.
// `good` and `but` explain each bike below its picture where it is chosen, on one line each on a small phone. STATION in them becomes
// the sign of the docks on the map. `power` says in one line what is special about a local bike, `sign` and `line` are for its stage.
// The powers of local bikes: treats multiplies what a pastry takes off, and greens, docks and corners are the seconds of push from a
// green light, a dock and a turn into another street. As every push, it ends at a red light. The ids stay when a name changes.
export const BIKES = {
  dance: { name: 'Dance', good: 'Steady 25 km/h, also uphill', but: 'But climbs empty the battery fast', sign: ['25', 'km/h'], line: 'Steady, <br>with a motor', top: 25, push: 1.8, fade: 0, battery: 11000, legs: 3000, start: 2, up: 0, down: 170, climb: 45, wind: [0.25, 0.25], flat: { top: 16, push: 0.5, up: 22 } },
  swapfiets: { name: 'Swapfiets', good: 'Up to 30 km/h on your own legs', but: 'But slow to get going, and hills tire you', sign: ['30', 'km/h'], line: 'At best, <br>on your own legs', top: 30, push: 1.6, fade: 2.55, battery: 0, legs: 16500, start: 4, up: 6, down: 260, climb: 25, wind: [1, 1] },
  // The bike that only one city has, see the powers above
  'berlin-cargo': { name: 'Packesel', good: 'Pastries take off twice the time', but: 'But slow, with its big box', city: 'berlin', power: 'Pastries count twice', sign: ['×2', 'pastries'], line: 'Slow, with <br>a big box', top: 22.5, push: 1.1, fade: 1, battery: 0, legs: 14000, start: 5, up: 8, down: 260, climb: 28, wind: [1, 0.6], treats: 2 },
  'hamburg-wave': { name: 'Möwe', good: 'A push after every green light', but: 'But slow without it, and red ends it', city: 'hamburg', power: 'Every green light gives a push', sign: ['+14', 'km/h'], line: 'After every <br>green light', top: 22, push: 1.3, fade: 1, battery: 0, legs: 15000, start: 4, up: 7, down: 240, climb: 26, wind: [1, 1], greens: 25, kick: 14 },
  'paris-station': { name: 'Moineau', good: 'A sprint from every bike station', but: 'But slow without it. Look for STATION on the map', city: 'paris', power: 'Every bike station gives a sprint', sign: ['+15', 'km/h'], line: 'After every <br>dock', top: 23, push: 1.3, fade: 1, battery: 0, legs: 15000, start: 4, up: 7, down: 240, climb: 26, wind: [1, 0.6], docks: 90, kick: 15 },
  'amsterdam-corner': { name: 'Reiger', good: 'A push after every corner', but: 'But slow on long, straight streets', city: 'amsterdam', power: 'Every corner gives a push', sign: ['+18', 'km/h'], line: 'After every <br>corner', top: 18.3, push: 1.3, fade: 1, battery: 0, legs: 15000, start: 4, up: 7, down: 240, climb: 26, wind: [1, 0.6], corners: 15, kick: 18 },
};
// The bikes to pick from in a city
export const bikesIn = (id        ) => Object.keys(BIKES).filter((bike) => !BIKES[bike].city || BIKES[bike].city === id);
// What a pastry takes off on a bike
export const worthOn = (bike        , seconds        ) => seconds * (BIKES[bike].treats ?? 1);

export class Ride {
                                                                                                                                                        
                                                                                                                                                                     
                                                                                                                                                       
                                                                                                                                                          
                                                                                                                                                                   
                                                                                                                                                    

  constructor(route       , bike        ) {
    this.route = route;
    this.city = route.city;
    this.bike = bike;
    this.restart();
  }

  get spec() {
    return BIKES[this.bike];
  }

  restart() {
    this.before = this.waits?.size ? this.waits : this.before; // where the last ride lost time
    this.d = 0; // metres along the route
    this.v = 0;
    this.clock = 0;
    this.travel = 0;
    this.mode = 'ride'; // 'ride' | 'end' of the drawn route | 'done' | 'spent'
    this.waits = new Map          (); // seconds lost at each light
    this.red = null; // the light the bike stands at
    this.held = ''; // what else it waits for: 'bridge' or 'march'
    const { battery = 1, legs = 1, pedal = 1 } = this.city.rules;
    this.battery = this.spec.battery * battery;
    this.legs = this.fresh = this.spec.legs * (this.spec.battery ? pedal : legs); // `fresh`: at the start
    this.seen = new Set     (); // stops passed
    this.late = null; // what the bike came too late for
    this.crew = this.city.crew; // riders on the way together, see `groups` in city.ts
    this.joined = new Set     (); // the groups among them, by junction
    this.rest = null; // the break being taken at a café: { left, share, seconds }
    this.sails = null; // the second at which the ferry leaves, once the bike is at the pier
    this.gale = 0; // km/h of wind from behind, below zero from ahead
    this.now = 0; // index of the current leg
    this.got = new Map          (); // pastries eaten: junction -> [clock, seconds]
    this.saved = 0;
    this.slope = 0;
    this.streak = 0; // green lights in a row
    this.surf = 0; // seconds of push left from a green wave
    this.trace = [0]; // metres along the route at each full second
    this.used = new Set     (); // names of the boosters that have helped, even if only for a moment. They stay used, also off the way.
    this.noted = null; // the way as it was last written down
    this.log = []; // the whole way and its boosters each time they changed: [tick, nodes, boosters], see `record`
    this.news = []; // what just happened, for sounds and messages: [name, value]
  }

  // The same moment of the ride, to go on along another route
  copy(route       ) {
    const other = Object.assign(Object.create(Ride.prototype), this, { route, waits: new Map(this.waits), got: new Map(this.got), seen: new Set(this.seen), joined: new Set(this.joined), used: new Set(this.used), log: [], rest: this.rest && { ...this.rest }, trace: [], news: [] });
    other.trace.length = this.trace.length;
    return other;
  }

  // This moment as plain data that fits into JSON, without the way and the city
  pack() {
    const { route, city, news, noted, ...rest } = this;
    return Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, v instanceof Map ? { map: [...v] } : v instanceof Set ? { set: [...v] } : v]));
  }

  static unpack(route       , packed) {
    const ride = new Ride(route, packed.bike);
    for (const [k, v] of Object.entries     (packed)) ride[k] = Array.isArray(v?.map) ? new Map(v.map) : Array.isArray(v?.set) ? new Set(v.set) : v;
    return ride;
  }

  // How many junctions of the way can't change any more: those behind the bike, and every street it already rides towards
  get locked() {
    const { d, now, clock } = this;
    const { legs, nodes } = this.route;
    if (!clock) return 1;
    let i = now;
    while (legs[i] && legs[i].start + legs[i].length - d <= SIGHT) i++;
    return Math.min(nodes.length, i + 2);
  }

  // Boosters still in the pocket
  get pocket() {
    return Math.max(0, BOOSTERS - new Set([...this.used, ...this.route.boosts.map(nameOf)]).size);
  }

  // Put a booster on the way, or take it back as long as it hasn't helped.
  place(offer) {
    return Boolean(offer) && (this.pocket > 0 || this.used.has(nameOf(offer))) && this.route.place(offer);
  }

  remove(boost) {
    if (this.used.has(nameOf(boost))) return false;
    this.route.remove(boost);
    return true;
  }

  // Those of these boosters the ride may have: the used ones, and others as long as there are any left
  allowed(boosts         ) {
    const all = [...new Map([...this.route.boosts.filter((b) => this.used.has(nameOf(b))), ...boosts].map((b) => [nameOf(b), b])).values()];
    let left = BOOSTERS - this.used.size;
    return all.filter((b) => this.used.has(nameOf(b)) || left-- > 0);
  }

  // Go back to an earlier plan. What is ridden stays, if the plan comes past there. Otherwise the ride starts again.
  replan({ nodes, boosts }) {
    const { route } = this;
    const ridden = route.nodes.slice(0, this.locked);
    if (ridden.some((n, i) => nodes[i] !== n)) {
      const joined = [...nodes.keys()].filter((i) => nodes[i] === ridden.at(-1)).map((i) => [...ridden, ...nodes.slice(i + 1)]).find((way) => new Route(route.city, way).complete);
      if (joined) nodes = joined;
      else this.restart();
    }
    route.boosts = this.allowed(boosts);
    route.nodes = [...nodes];
    route.measure();
  }

  // Pull the way over to x, y. `hold` is how it was when the finger took it: { base, boosts, from }.
  bend(hold, x        , y        , hand        , rough) {
    const { route, locked } = this;
    // The bike rides on meanwhile, along the way as it is now. Once that differs behind the bike, the finger bends this one.
    if (route.nodes.slice(0, locked).some((n, i) => n !== hold.base[i])) {
      const from = route.closest(x, y, this.d);
      if (!from) return;
      Object.assign(hold, { base: [...route.nodes], boosts: [...route.boosts], from });
    }
    const { nodes, boosts, complete } = route;
    route.pull(hold.base, this.allowed(hold.boosts), hold.from.d, x, y, hand, rough, locked);
    if (!complete || route.complete) return;
    Object.assign(route, { nodes, boosts }); // it would have lost a place to pass
    route.measure();
  }

  // Before a step: write down the way and the boosters if they changed. With that, the ride can be ridden again.
  record() {
    const { route, log, d } = this;
    if (this.noted === route.state) return;
    this.noted = route.state;
    const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
    const names = (move) => move[2].map(nameOf);
    const [last, before] = [log.at(-1), log.at(-2)];
    const now       = [Math.round(this.clock / STEP), [...route.nodes], route.boosts.map((b) => ({ ...b }))];
    if (last && same(last[1], now[1]) && same(names(last), names(now))) return;
    // A finger tries many ways in a second. One that the bike never got to see is left out.
    if (before && same(names(before), names(last))) {
      const kept = this.locked;
      const helped = ([, nodes, boosts]) => new Route(this.city, [...nodes], boosts).helps.filter(([from]) => from <= d).flat();
      if (same(before[1].slice(0, kept), last[1].slice(0, kept)) && same(helped(before), helped(last))) log.pop();
      if (same(log.at(-1)[1], now[1]) && same(names(log.at(-1)), names(now))) return;
    }
    log.push(now);
  }

  // Shares left, 0 to 1
  get charge() {
    return this.spec.battery ? Math.max(0, this.battery / this.spec.battery) : 0;
  }

  get stamina() {
    return Math.max(0, this.legs / this.spec.legs);
  }

  // The same for the meter. Levels that give the Dance's rider more than usual start with a full meter, too.
  get strength() {
    return Math.max(0, this.legs / Math.max(this.spec.legs, this.fresh));
  }

  get waited() {
    return [...this.waits.values()].reduce((a, b) => a + b, 0);
  }

  // How many times quicker than riding time runs for the player: on the ferry, at a café and at red lights there is nothing to do
  idles(loose = false, taught = false) {
    if (this.aboard || this.rest) return 4;
    return this.red === null || taught ? 1 : loose ? 3 : 2;
  }

  // Enough riders for a critical mass? Then the crossings are held for it, and no light stops it.
  get mass() {
    return this.crew >= this.city.mass;
  }

  // Kilos still on the bike, and their share of all at the start
  get kilos() {
    let sum = 0;
    for (const [n, { kg = 0 }] of this.city.stops) if (!this.seen.has(n)) sum += kg;
    return sum;
  }

  // Colours of the parcels on the bike
  get parcels() {
    const list = [];
    for (const [n, { colour, after }] of this.city.stops) if (after !== undefined && this.seen.has(after) && !this.seen.has(n)) list.push(colour);
    return list;
  }

  get load() {
    return this.city.rules.heavy ? this.kilos / this.city.kilos : 0;
  }

  // Metres still to go by the shortest way
  get left() {
    return this.route.left(this.d, this.route.legs[this.now]);
  }

  // What counts in the end: the clock, minus the pastries, or the riders who came along
  get time() {
    return this.clock - this.saved;
  }

  // On the ferry, or waiting for it
  get aboard() {
    return this.mode === 'ride' && Boolean(this.route.legs[this.now]?.street.ferry);
  }

  get progress() {
    return this.mode === 'done' ? 1 : Math.max(0, Math.min(1, 1 - this.left / this.city.shortest));
  }

  // How fast the bike may be here, given the bends, red lights and the end of the way ahead
  limit() {
    const { legs, greens } = this.route;
    let most = Infinity;
    this.red = null;
    this.held = '';
    for (let i = this.now; i < legs.length; i++) {
      const leg = legs[i];
      const far = leg.start + leg.length - this.d;
      if (far > SIGHT) break;
      const next = legs[i + 1];
      let v = Infinity;
      if (!next) v = leg.to === this.city.goal ? 4 : 0;
      else {
        const turn = Math.cos(this.city.leaving(leg.to, next.street) - this.city.leaving(leg.to, leg.street)); // -1 is straight on
        v = 3 + 3.5 * (1 - turn);
        if (this.spec.corners) v = Math.max(v, 9.5); // it doesn't have to brake for them
        if (!leg.pass && this.city.yields(leg.to, leg.street)) v = Math.min(v, YIELD);
        // Too close to stop for a light that has just changed: ride on.
        const canStop = far >= (this.v * this.v) / (2 * BRAKE) * 0.9;
        if (canStop && leg.light && !this.mass && !greens.has(leg.to) && !this.city.green(leg.to, leg.street, this.clock)) {
          v = 0;
          if (far < 1 && this.v < 0.8) this.red = leg.to;
        }
        // A closed bridge or gate, or a march across the way
        const shut = canStop ? this.city.shut(next.street, leg.to, this.clock, leg.street) : 0;
        const wait = shut || (canStop ? this.city.held(leg.to, leg.street, next.street, this.clock) : 0);
        if (wait) {
          v = 0;
          if (far < 1 && this.v < 0.8) {
            this.red = leg.to;
            this.held = shut ? 'bridge' : 'march';
            if (wait === Infinity) this.late = this.city.rules.gate;
          }
        }
      }
      if (v < Infinity) most = Math.min(most, Math.sqrt(v * v + 2 * BRAKE * Math.max(0, far - 0.3)));
    }
    return most;
  }

  step(dt = STEP) {
    this.move(dt);
    if (this.clock) for (const [from, name] of this.route.helps) if (from <= this.d) this.used.add(name);
  }

  move(dt        ) {
    if (this.mode === 'end' && this.now < this.route.legs.length) this.mode = 'ride'; // the way goes on
    if (this.mode === 'done' || this.mode === 'end') return;
    if (this.mode === 'spent') {
      this.v = Math.max(0, this.v - dt);
      return;
    }
    const { legs } = this.route;
    const leg = legs[this.now];
    if (!leg) {
      this.mode = 'end';
      return;
    }
    this.clock += dt;
    if (this.missed()) return;
    if (this.rest) return this.breathe(dt);
    if (leg.street.ferry) return this.sail(leg, dt);
    const { spec } = this;
    const flat = spec.flat && this.battery <= 0;
    this.surf = Math.max(0, this.surf - dt);
    const windy = this.surf > 0 || this.route.windy(this.d);
    const rough = this.route.rough(this.d, leg);
    const slope = (this.slope = this.route.slope(this.d, leg));
    const { rules } = this.city;
    const load = this.load;
    const up = (flat ? spec.flat : spec).up + (load && load * rules.heavy.up);
    const level = ((flat ? spec.flat.top : spec.top) + leg.street.extra) * (1 - (load && load * rules.heavy.flat));
    this.gale = rules.wind ? this.blow(leg) : 0;
    // A tired rider without a motor slows down bit by bit.
    const ease = (this.mass ? 1 : this.city.flow(leg.street, this.clock)) * (rules.tired && !spec.battery ? Math.min(1, 0.6 + (this.stamina / rules.tired) * 0.4) : 1);
    const top = Math.max(4, (slope > 0 ? level / (1 + up * slope) : level - spec.down * slope) * (rough ? STONES : 1) * ease + this.gale + (this.surf > 0 && spec.kick ? Math.max(0, spec.kick - Math.max(0, this.gale)) : windy ? GUST : 0)) * KMH;
    const push = (flat ? spec.flat.push : spec.push) * (this.surf > 0 && spec.kick ? 2 : windy ? 1.5 : 1);
    const cap = this.limit();
    if (this.late) {
      this.mode = 'spent';
      return;
    }
    const before = this.v;
    if (this.v > cap) this.v = Math.max(cap, this.v - BRAKE * 1.6 * dt);
    else if (this.v > top) this.v = Math.max(top, this.v - 1.2 * dt);
    else this.v = Math.min(cap, top, this.v + push * Math.max(0, 1 - this.v / (top * 1.04)) ** spec.fade * dt);
    if (this.red !== null) {
      this.v = 0;
      if (!this.waits.has(this.red)) this.news.push(['red']);
      this.streak = this.surf = 0;
      this.waits.set(this.red, (this.waits.get(this.red) ?? 0) + dt);
    }

    let went = this.v * dt;
    const end = leg.start + leg.length;
    this.d += went;
    this.travel += went;
    this.note();
    // Climbing costs strength, rolling down saves it.
    const effort = (slope > 0 ? 1 + spec.climb * slope : Math.max(0.2, 1 + 20 * slope)) * Math.max(LEAST_EFFORT, 1 - this.gale / CALM) * (1 + load / 4);
    if (!windy) this.tire(went * (rough ? JOLTS : 1) * effort + Math.max(0, this.v - before) * spec.start);
    if (this.d < end - 0.35) {
      if (this.legs <= 0) this.mode = 'spent';
      return;
    }
    if (this.red !== null) return;
    this.arrive(leg);
  }

  // At the end of a leg
  arrive(leg     ) {
    const { legs } = this.route;
    const end = leg.start + leg.length;
    this.pass(leg);
    if (leg.to === this.city.goal && this.seen.size >= this.city.stops.size - this.city.spare) {
      this.d = end;
      this.mode = 'done';
    } else if (legs[this.now + 1]) {
      this.now++;
      this.d = Math.max(this.d, end);
    } else {
      this.d = end;
      this.v = 0;
      this.now++;
      this.mode = 'end';
    }
  }

  // Where the bike is at each full second
  note() {
    while (this.trace.length <= this.clock) this.trace.push(Math.round(this.d * 10) / 10);
  }

  // Was there a time limit for a stop or for the goal?
  missed() {
    if (this.clock > this.city.until) {
      this.late = this.city.goalName;
      this.mode = 'spent';
      return true;
    }
    for (const [n, { name, until = Infinity }] of this.city.stops) {
      if (this.clock <= until || this.seen.has(n)) continue;
      this.late = name;
      this.mode = 'spent';
      return true;
    }
    return false;
  }

  join(n        ) {
    const before = this.mass;
    const { size, name } = this.city.groups.get(n);
    this.crew += size;
    this.joined.add(n);
    const seconds = size * this.city.thanks;
    this.got.set(n, [this.clock, seconds]);
    this.saved += seconds;
    this.news.push(['join', `${size} from ${name}, −${seconds} s`]);
    if (this.mass && !before) this.news.push(['mass', this.crew]);
  }

  // A break at a café gives strength back, or charge.
  breathe(dt        ) {
    const { rest, spec } = this;
    this.v = 0;
    const share = (rest.share * dt) / rest.seconds;
    if (spec.battery) this.battery = Math.min(spec.battery, Math.max(0, this.battery) + share * spec.battery);
    else this.legs = Math.min(spec.legs, this.legs + share * spec.legs);
    this.note();
    if ((rest.left -= dt) < 1e-6) this.rest = null;
  }

  // Wait for the ferry, then cross without using any strength.
  sail(leg     , dt        ) {
    const { first, every, crossing, treat } = leg.street.ferry;
    this.sails ??= first + Math.max(0, Math.ceil((this.clock - dt - first) / every)) * every;
    this.streak = this.surf = 0;
    this.v = 0;
    if (this.clock >= this.sails) {
      if (treat && !this.got.has('ferry')) this.eat('ferry', treat);
      this.v = leg.length / crossing;
      this.d += this.v * dt;
    }
    this.note();
    if (this.d < leg.start + leg.length - 1e-6) return;
    this.v = 0;
    this.sails = null;
    this.arrive(leg);
  }

  // The wind along the bike, in km/h, as far as this bike feels it. It is strongest in the open.
  blow(leg     ) {
    const { wind } = this.city.rules;
    const { kmh, calm, open } = wind;
    const { x, y } = blows(wind, this.clock);
    const { angle } = this.route.point(this.d);
    const along = (Math.cos(angle) * x + Math.sin(angle) * y) * kmh * (open.has(leg.street.i) ? 1 : calm);
    return along * this.spec.wind[along < 0 ? 0 : 1];
  }

  eat(what, seconds        ) {
    // A free ride has no time to save, so there a pastry gives strength for a push.
    if (this.city.roam) this.surf = Math.max(this.surf, seconds);
    this.got.set(what, [this.clock, seconds]);
    this.saved += seconds;
    this.news.push(['treat', seconds]);
  }

  // At a junction there may be a pastry, or one more green light in a row. The dots of a new bike lane go once it is ridden to its end.
  pass({ to, light, street }) {
    const dots = this.city.dots?.get(street.i);
    if (dots && !this.got.has(`dots ${street.i}`)) {
      this.got.set(`dots ${street.i}`, [this.clock, dots]);
      this.saved += dots;
      this.news.push(['dots', street]);
    }
    const treat = this.city.treats.get(to);
    if (treat && !this.got.has(to)) this.eat(to, worthOn(this.bike, treat));
    const stop = this.city.stops.get(to);
    if (stop && !this.seen.has(to) && (stop.after === undefined || this.seen.has(stop.after))) {
      this.seen.add(to);
      this.news.push(['stop', stop.parcel ? `${stop.parcel} parcel ${stop.after === undefined ? 'on board' : 'delivered'}` : stop.name]);
    }
    const group = this.city.groups.get(to);
    if (group && !this.joined.has(to)) {
      if (this.clock <= group.until) this.join(to);
      else this.news.push(['gone', group.name]);
    }
    const cafe = this.city.cafes.get(to);
    if (cafe && !this.got.has(to)) {
      this.got.set(to, [this.clock, 0]);
      this.rest = { ...cafe, left: cafe.seconds };
      this.news.push(['cafe', cafe.share]);
    }
    const { greens, docks, corners } = this.spec;
    if (docks && this.city.docks.has(to)) this.shove(docks, 'dock');
    if (corners && this.bends(to)) this.shove(corners, 'corner');
    if (!light || this.waits.has(to)) return;
    if (greens) this.shove(greens, 'push'); // a crossing held for a critical mass is as good as a green light
    if (this.mass || this.city.lights.get(to).wave) return; // a wave made by the city gives no push, or the bike would leave it
    this.streak++;
    const wave = this.streak % WAVE === 0;
    if (wave) this.surf = Math.max(this.surf, SURF);
    this.news.push([wave ? 'wave' : 'green', this.streak]);
  }

  // A push from the bike's own power
  shove(seconds        , what) {
    this.surf = Math.max(this.surf, seconds * (this.city.rules.shove ?? 1));
    this.news.push([what]);
  }

  // Whether the way turns off at the end of this leg, by more than some 50 degrees
  bends(to        ) {
    const [leg, next] = this.route.legs.slice(this.now, this.now + 2);
    return Boolean(next) && Math.cos(this.city.leaving(to, next.street) - this.city.leaving(to, leg.street)) > -0.64;
  }

  // The battery carries the Dance first. After that its rider doesn't last long.
  tire(cost) {
    if (this.city.roam) return;
    if (this.battery > 0) this.battery -= cost;
    else this.legs -= cost;
  }

  // Ways on from the end of a leg, from left to right: { to, street, angle, turn, chosen }
  ways(i        ) {
    const { legs } = this.route;
    const leg = legs[i];
    if (!leg || (leg.to === this.city.goal && this.route.complete)) return [];
    const ahead = this.city.leaving(leg.to, leg.street) + Math.PI;
    const list = this.city.links[leg.to].filter((l) => l.to !== leg.from && !l.street.ferry && this.city.link(leg.to, l.to) === l.street);
    return list.map(({ street, to }) => {
      const angle = this.city.leaving(leg.to, street);
      return { to, street, angle, turn: Math.atan2(Math.sin(angle - ahead), Math.cos(angle - ahead)), chosen: legs[i + 1]?.to === to };
    }).sort((a, b) => a.turn - b.turn);
  }

  // Without a plan, head for the goal, with few turns.
  drift(reach = 300) {
    const { route, city } = this;
    while (!route.complete && route.length < this.d + reach) {
      const last = route.legs.at(-1);
      const { missing } = route;
      const home = (n        ) => city.onward(n, missing.filter((m) => m !== n));
      if (!last) route.nodes.push(city.links[route.end].filter((l) => !l.street.ferry).reduce((a, b) => (home(b.to) < home(a.to) ? b : a)).to);
      else {
        const list = this.ways(route.legs.length - 1);
        // Who roams stays on big streets and goes straight on.
        const cost = (w) => (city.roam ? Math.abs(w.turn) - 0.4 * w.street.rank : w.street.length + home(w.to) + TURN * Math.abs(w.turn));
        const next = list.reduce((a, b) => (a && cost(a) <= cost(b) ? a : b), null);
        route.nodes.push(next?.to ?? last.from);
      }
      route.measure();
    }
  }

  // The next junction where there is still time to choose
  fork() {
    const { legs } = this.route;
    for (let i = this.now; i < legs.length; i++) {
      if (legs[i].start + legs[i].length - this.d > 8 && this.ways(i).length > 1) return i;
    }
    return -1;
  }

  // Take the next way to the left (-1) or right (1) at that junction.
  steer(way) {
    const list = this.ways(this.fork());
    return this.turnTo(list[list.findIndex((c) => c.chosen) + way]?.to);
  }

  turnTo(to        ) {
    const i = this.fork();
    if (to === undefined || i < 0) return false;
    this.route.nodes.length = i + 2;
    this.route.nodes.push(to);
    this.route.measure();
    return true;
  }

  // A light or cobbles just ahead that a booster would help with
  ahead(reach        ) {
    const { route, d } = this;
    for (const leg of route.legs.slice(this.now)) {
      const far = leg.start + leg.length - d;
      if (far > reach) break;
      if (leg.light && !this.mass && !route.greens.has(leg.to)) return { kind: 'light', node: leg.to };
    }
    for (const spot of [d, d + reach / 4, d + reach / 2]) if (spot < route.length && route.rough(spot)) return route.offer(spot, 0);
    return null;
  }

  // A tailwind from here on
  gust() {
    const offer = this.route.legs[this.now] && this.route.offer(this.d, 0);
    return offer ? { ...offer, kind: 'wind' } : null;
  }
}
