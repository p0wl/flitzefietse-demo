// A city as a network: junctions, streets between them, traffic lights, and the shortest ways through.
// Units are metres, x points east and y points south, as on a map.
import { FILES } from './maps.js';
                                                                                                                         

export { cityOf } from './calendar.js';

// What the start screen says about a city before its map is there
const BRIEFS = {
  hamburg: { name: 'Hamburg', goal: 1303, startName: 'U Feldstraße', goalName: 'Mühlenkamp' },
  berlin: { name: 'Berlin', goal: 1215, startName: 'Oberbaumbrücke', goalName: 'Brandenburger Tor' },
  paris: { name: 'Paris', goal: 2606, startName: 'Bassin de la Villette', goalName: 'Place de la Concorde' },
  amsterdam: { name: 'Amsterdam', goal: 6729, startName: 'Haarlemmerplein', goalName: 'Frankendael' },
};
export const CITIES = Object.keys(BRIEFS);
export const MAPS = Object.keys(FILES);
const PART_OF = { harbour: 'hamburg' };

// The maps are large, so each is loaded when somebody is about to ride there: `await load(id)` comes before `new City(id)`.
const maps      = {}; // those that are loaded
const loading = {};
export function load(...ids) {
  return Promise.all(ids.map((id) => (loading[id] ??= FILES[id]().then(lay).then((map) => { maps[id] = map; }).catch((error) => {
    delete loading[id]; // so that it can be tried again
    throw error;
  }))));
}

// For a server, which has little memory: loads a map only for `use`. That has to finish at once, without waiting for anything,
// so that several can work at the same time.
export async function borrow(id        , use) {
  const map = await FILES[id]().then(lay);
  const before = maps[id];
  maps[id] = map;
  try { return use(); } finally {
    if (before) maps[id] = before;
    else delete maps[id];
  }
}

// The number of a day, see src/calendar.ts for what it brings
export const today = (now = new Date()) => Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
// Its name and the junction of its goal, without building it
export const brief = (id        ) => BRIEFS[id];

const GREEN = 34; // seconds the bigger street has green
const CLEAR = 4; // both ways red in between
const SIDE = 24; // seconds the smaller street has green
const YELLOW = 5; // the last seconds of green, as a warning; bikes may still pass
const CYCLE = GREEN + SIDE + 2 * CLEAR;
const TREATS = { hamburg: 'Franzbrötchen', berlin: 'Pfannkuchen', paris: 'Croissant', amsterdam: 'Stroopwafel' };
const CELL = 110; // metres, for finding what is close by
export const NEAR = 600; // metres a challenge of one's own takes at least
export const FAR = 9000; // and at most, so that every bike gets there
const CREW = 60; // lights this close to each other switch together

// What a street offers to bikes, and the km/h more it gives. The best of them counts, they don't add up.
export const LANES = { lane: 1, path: 1, street: 2 }; // painted on the street, a path beside it, or a street that belongs to bikes
export const ROUTES = [0, 2, 3]; // a numbered main route, also on ordinary streets, and a bike highway
const lure = (extra) => 1 / (1 + extra / 27); // how much shorter such a street feels at 27 km/h

const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
// Is a stretch of the march's way, in metres from its beginning, full of people at this second?
export const inMarch = ({ head, speed, length }, [from, to], clock        ) => head + speed * clock > from && head + speed * clock - length < to;
// Is it raining on a spot at this second? The showers drift over the city, each with a radius `r`, and `x`, `y` at the start of the ride.
export const wet = (showers, [x, y]       , clock        ) => showers.some((c) => Math.hypot(c.x + c.vx * clock - x, c.y + c.vy * clock - y) < c.r);
// Where the wind blows to at this second: { x, y }. With `turn` it changes from one direction to another on the way: { from, to, at, over }, in degrees and seconds.
export function blows(wind, clock        ) {
  if (!wind.turn) return wind;
  const { from, to, at, over } = wind.turn;
  const a = ((from + (to - from) * Math.max(0, Math.min(1, (clock - at) / over))) * Math.PI) / 180;
  return { x: Math.cos(a), y: Math.sin(a) };
}
export const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

export function hash(text        ) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
}

// The part of a city that is the same every day. All City objects of a map share it, so nothing may change it.
// It pauses every few milliseconds, so that the page stays alive on slow phones.
async function lay(d) {
  let since = performance.now();
  const breathe = () => performance.now() - since > 8 && new Promise      ((go) => { setTimeout(() => { since = performance.now(); go(); }); });
  const nodes = pairs(d.nodes);
  const ground = { cell: d.rise, columns: d.columns, rows: d.heights.length / d.columns, dm: d.heights };
  const routes = (d.routes ?? []).map(([name, fast]) => ({ name, fast: Boolean(fast) })); // highways first
  const none = [];
  const streets = [];
  for (const [i, [a, b, rank, kind, name, mid, on]] of d.streets.entries()) {
    if (i % 200 === 0) await breathe();
    const pts = [nodes[a], ...pairs(mid), nodes[b]];
    const at = [0];
    for (let k = 1; k < pts.length; k++) at.push(at[k - 1] + gap(pts[k - 1], pts[k]));
    const s      = { i, a, b, rank, stones: Boolean(kind & 1), lane: kind & 2 ? 'street' : kind & 4 ? 'path' : kind & 8 ? 'lane' : '', routes: on ? on.map((r) => routes[r]) : none, name: d.names[name], pts, at, length: at.at(-1) };
    s.route = s.routes.length ? 1 + s.routes[0].fast : 0;
    s.extra = Math.max(LANES[s.lane] ?? 0, ROUTES[s.route]);
    survey(s, ground);
    const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
    s.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const k = Math.max(1, at.findIndex((v) => v >= s.length / 2));
    const t = (s.length / 2 - at[k - 1]) / (at[k] - at[k - 1] || 1);
    s.middle = [0, 1].map((m) => pts[k - 1][m] + (pts[k][m] - pts[k - 1][m]) * t);
    streets.push(s);
  }
  const cells = new Map          ();
  for (const s of streets) {
    if (s.i % 200 === 0) await breathe();
    const seen = new Set     ();
    for (let i = 1; i < s.pts.length; i++) {
      const [p, q] = [s.pts[i - 1], s.pts[i]];
      const n = Math.ceil(gap(p, q) / 40) || 1;
      for (let m = 0; m <= n; m++) seen.add(cellAt(p[0] + ((q[0] - p[0]) * m) / n, p[1] + ((q[1] - p[1]) * m) / n));
    }
    for (const c of seen) {
      if (!cells.has(c)) cells.set(c, []);
      cells.get(c).push(s);
    }
  }
  const links = nodes.map(() => []);
  for (const s of streets) {
    links[s.a].push({ street: s, to: s.b });
    if (s.a !== s.b) links[s.b].push({ street: s, to: s.a });
  }
  const shapes = (list) => list.map((rings) => rings.map(pairs));
  const passes = new Set        (); // ways through a junction on which no light is for bikes: junction, street in, street out
  const ways = d.pass ?? [];
  for (let i = 0; i < ways.length; i += 3) passes.add(`${ways[i]} ${ways[i + 1]} ${ways[i + 2]}`);
  return { d, nodes, streets, cells, links, ground, passes, water: shapes(d.water), parks: shapes(d.parks) };
}

// Does a spot lie inside an outline?
function within(outline, [x, y]       ) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [[a, b], [c, d]] = [outline[i], outline[j]];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
  }
  return inside;
}

const cellAt = (x        , y        ) => Math.floor(x / CELL) + 1000 * Math.floor(y / CELL);

// Height of the ground in metres
function heightAt({ cell, columns, rows, dm }, x        , y        ) {
  const [u, v] = [Math.max(0, Math.min(columns - 1.001, x / cell)), Math.max(0, Math.min(rows - 1.001, y / cell))];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [a, b, k] = [u - i, v - j, j * columns + i];
  return ((dm[k] * (1 - a) + dm[k + 1] * a) * (1 - b) + (dm[k + columns] * (1 - a) + dm[k + columns + 1] * a) * b) / 10;
}

// Slopes along a street, one for each stretch of about 40 metres, rising from its first end
function survey(s, ground) {
  const n = Math.max(1, Math.round(s.length / 40));
  s.slopes = [];
  let [k, before] = [1, heightAt(ground, ...(s.pts[0]                    ))];
  for (let i = 1; i <= n; i++) {
    const to = (s.length * i) / n;
    while (k < s.at.length - 1 && s.at[k] < to) k++;
    const t = (to - s.at[k - 1]) / (s.at[k] - s.at[k - 1] || 1);
    const [p, q] = [s.pts[k - 1], s.pts[k]];
    const h = heightAt(ground, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t);
    s.slopes.push(Math.max(-0.1, Math.min(0.1, ((h - before) * n) / (s.length || 1))));
    before = h;
  }
}

const DOCK = 450; // metres between two docks at least
const DOCKS = new Map          (); // of each map

export class City {
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         
                                                                                                                                                                       
                                                                                                                                              
                                                                                                                                                
                                                                                                                                                                                 
                                                                                                                                                             
                                                                                                                               
                                                                                                                                                                  
                                                                                                                                                                     
                                                            

  // A course is another start and goal than usual: { start, goal }, each [name, junction], and what is `closed`, see `fence`. To roam means no goal, pastries that give a push,
  // lights and a start of its own, so that it gives nothing away about the day's challenge. `secret` is for tomorrow's city.
  // Lights and pastries are drawn from `day`: any number or text will do.
  constructor(id        , day                  = 0, course = null, roam = false, secret = roam) {
    if (!maps[id]) throw new Error(`the map of ${id} isn't loaded`);
    const { d } = maps[id];
    this.id = id;
    this.of = PART_OF[id] ?? id; // the city this map belongs to
    this.level = 1;
    this.look = 'day'; // or 'jam', with the busy streets coloured, 'calm', without boats on the water, or 'night'
    this.rules = {}; // what is different about riding here, see src/levels.ts
    this.stops = new Map          (); // places to pass before the goal: junction -> { name, until }, in seconds of the ride. `until` may be missing
    this.spare = 0; // how many of them may be left out
    this.until = Infinity; // the second by which the goal has to be reached
    this.cafes = new Map          (); // junction -> { share, seconds }
    this.groups = new Map          (); // riders to join: junction -> { name, size, until }, the second at which they leave
    this.crew = 1; // riders at the start, the player's bike included
    this.mass = Infinity; // riders together that no light stops any more
    this.day = roam ? `${day} roam` : day;
    this.roam = roam;
    this.secret = secret;
    this.name = d.name;
    this.size = d.size;
    this.frame = d.frame;
    for (const part of ['nodes', 'streets', 'cells', 'links', 'passes', 'ground', 'water', 'parks']) this[part] = maps[id][part];
    this.fenced = []; // streets nobody gets into all day
    this.extra = 0; // streets that a level adds (src/levels.ts)
    this.ferries = []; // those among them that are ferries. Each has its timetable in `ferry`
    this.sails = false; // true where only ferries lead to the goal, so that every search for a way may take them
    [this.startName, this.start] = course?.start ?? d.start;
    [this.goalName, this.goal] = course?.goal ?? d.goals[0];
    this.ends = { start: d.start, goal: d.goals[0] }; // the city's usual ones, on every day and also while roaming: [name, junction]
    this.places = d.places; // [name, x, y, 1 if it lies outside the middle of the city]
    this.lights = new Map          ();
    this.dark = null; // like `lights`, those that are off, if some are
    this.switchboard(d.lights);
    if (course?.closed) this.fence(course.closed);
    if (roam && this.id === 'amsterdam') sail(this);
    if (roam) return this.wander(d.goals)       ;
    this.home = this.distances(this.goal); // metres to the goal from every junction
    this.shortest = this.home[this.start];
    this.best = [this.start, ...this.way(this.start, this.goal)]; // the shortest way
    this.treatName = TREATS[this.of];
    this.treats = this.bake();
  }

  // Closes streets for the whole day: a list of { area, streets, open }. `area` is an outline of [longitude, latitude] and means
  // the streets with their middle in it, `streets` are names, and with both only those of that name in there. What `open` names
  // stays open. For riding and drawing a way, a closed street isn't there at all.
  fence(list) {
    const zones = list.map(({ area, streets, open = [] }) => ({ outline: area?.map((spot) => this.spot(...(spot                    ))), streets, open }));
    const shut = new Set(this.streets.filter((s) => zones.some(({ outline, streets, open }) => (outline || streets)
      && (!outline || within(outline, s.middle)) && (!streets || streets.includes(s.name)) && !open.includes(s.name))));
    this.close(shut);
  }

  // The same for a set of streets
  close(shut) {
    this.fenced = [...this.fenced, ...shut];
    // Other days share links and cells, so this city gets its own.
    this.links = this.links.map((list) => (list.some((l) => shut.has(l.street)) ? list.filter((l) => !shut.has(l.street)) : list));
    this.cells = new Map([...this.cells].map(([k, list]) => [k, list.some((s) => shut.has(s)) ? list.filter((s) => !shut.has(s)) : list]));
  }

  // Start somewhere in the middle of town, away from the challenge.
  wander(goals) {
    const secret = [this.start, ...goals.map((g) => g[1])].map((n) => this.nodes[n]);
    const spots = this.places.filter(([, x, y, out]) => !out && secret.every((p) => gap(p, [x, y]) > 700));
    const [name, x, y] = spots[Math.floor(hash(`${this.id} ${this.day}`) * spots.length)];
    const { street } = this.under(x, y, 700, this.around(x, y, 700).filter((s) => s.rank > 1));
    [this.startName, this.start] = [name, street.a];
    [this.goalName, this.goal] = ['', -1];
    this.home = this.nodes.map(() => 0);
    this.shortest = 1;
    this.best = [this.start];
    this.treatName = TREATS[this.of];
    // Seconds of push here, see `eat` in ride.ts
    this.treats = new Map(this.strew(900, `treat ${this.id} ${this.day}`).filter((n) => n !== this.start).map((n) => [n, 10 + 5 * Math.floor(5 * hash(`${this.day} ${n} push`))]));
  }

  // The same city with a start and an end of the player's own, or null if they lie too close together or too far apart
  challenge(start, goal) {
    const own = Object.assign(Object.create(City.prototype), this, { roam: false, own: true, start, goal });
    own.home = own.distances(goal);
    own.shortest = own.home[start];
    if (own.shortest < NEAR || own.shortest > FAR) return null;
    own.best = [start, ...own.way(start, goal)];
    [own.startName, own.goalName] = [own.called(start), own.called(goal)];
    own.treats = own.bake();
    return own;
  }

  // Junctions with something to fetch. A line that passes one closely takes it along.
  get sights() {
    return [...this.stops.keys(), ...this.groups.keys(), ...this.treats.keys(), ...this.cafes.keys()];
  }

  // Share of the usual speed that traffic or water on the street leaves at this second of the ride
  flow({ i, rank, lane, route, ferry, middle }     , clock        ) {
    const { traffic, flood, march, calm, crowd, party, ice, snow, rain, waves } = this.rules;
    if (rain && !ferry && wet(rain.showers, middle, clock)) return rain.pace;
    if (waves?.streets.has(i)) return 1;
    if (party && clock > party.full.get(i)) return party.pace;
    if (crowd?.streets.has(i)) return crowd.pace;
    if (march?.spans.has(i) && inMarch(march, march.spans.get(i), clock)) return march.pace;
    if (calm?.streets.has(i)) return calm.pace;
    if (ice?.has(i)) return ice.get(i);
    if (snow && rank === 1 && !lane && !route) return snow; // only the bigger streets and those for bikes are salted
    // Cars don't get onto a bike path, but all the others on bikes do. A painted lane helps by half, and bike streets
    // and highways stay free.
    const jam = !traffic || ferry || lane === 'street' || route > 1 ? 1 : traffic[rank] ?? 1;
    const free = lane === 'path' ? Math.max(jam, traffic?.path ?? 1) : lane === 'lane' ? (1 + jam) / 2 : jam;
    return flood?.has(i) && clock > flood.get(i).until ? Math.min(free, flood.get(i).wade) : free;
  }

  // Seconds until someone may ride into a street from a junction: 0 when it is open, Infinity when it stays closed
  // Somebody who came to a gate by the street `came` inside a field can't get out of it either.
  shut({ i }, node        , clock        , came = null) {
    const { closed, exits } = this.rules;
    const now = closed?.get(i)?.find(([from, until, side = node]) => clock >= from && clock < until && side === node);
    if (now) return now[1] - clock;
    return came && clock >= exits?.get(node) && closed.has(came.i) && !closed.has(i) ? Infinity : 0;
  }

  // Seconds until someone may cross the march at a junction. Stewards let people through now and then.
  held(node        , street        , next, clock        ) {
    const { march, locks } = this.rules;
    const lock = locks?.get(node);
    if (lock) return this.waits(lock, clock);
    if (!this.crowded(node, clock) || march.spans.has(street.i) || (next && march.spans.has(next.i))) return 0;
    const s = (clock + march.nodes.get(node)) % march.every;
    return s < march.open ? 0 : march.every - s;
  }

  // Seconds until a lock in a race opens again. There are gaps between the runners every now and then.
  waits({ first, every, open }, clock        ) {
    const s = (((clock - first) % every) + every) % every;
    return s < open ? 0 : every - s;
  }

  // Is the march passing this junction?
  crowded(node        , clock        ) {
    const { march } = this.rules;
    const at = march?.nodes.get(node);
    return at !== undefined && inMarch(march, [at - 12, at + 12], clock);
  }

  // Metres to the goal from a junction, past the stops in `todo` in the best order
  onward(n        , todo) {
    if (todo.length <= this.spare) return this.home[n];
    return Math.min(...todo.filter((s) => !todo.includes(this.stops.get(s).after)).map((s) => this.stops.get(s).home[n] + this.onward(s, todo.filter((t) => t !== s))));
  }

  // The junction closest to a spot, but no dead end
  junction(x        , y        ) {
    const off = (n        ) => gap(this.nodes[n], [x, y]);
    const ends = this.around(x, y, 250).flatMap((s) => [s.a, s.b]).filter((n) => this.links[n].length > 1);
    return ends.length ? ends.reduce((a, b) => (off(b) < off(a) ? b : a)) : null;
  }

  // What to call a junction: a place close by, or its biggest street
  called(n        ) {
    const place = this.places.find(([, x, y]) => gap(this.nodes[n], [x, y]) < 150);
    if (place) return place[0];
    const named = this.links[n].map((l) => l.street).filter((s) => s.name);
    return named.length ? named.reduce((a, b) => (b.rank > a.rank ? b : a)).name : 'your goal';
  }

  // The day's pastries: junction -> seconds each takes off the time. Two lie close to the shortest way, and many on bike routes.
  // The others need a detour, and not every one is worth it.
  bake() {
    const from = this.distances(this.start);
    const luck = (n        , what) => hash(`${this.id} ${this.day} ${this.goal} ${n} ${what}`);
    const detour = (n        ) => from[n] + this.home[n] - this.shortest;
    const pull = (n        ) => luck(n, 'spot') * (this.links[n].some((l) => l.street.route) ? 0.3 : 1); // often on a main bike route
    const spots = this.nodes.map((_, n) => n)
      .filter((n) => from[n] > 500 && this.home[n] > 400 && this.links[n].length > 2 && detour(n) < 400)
      .sort((a, b) => pull(a) - pull(b));
    const treats = new Map          ();
    for (const [count, least, most] of [[2, 0, 90], [6, 90, 400]]) {
      for (const n of spots) {
        if (treats.size >= count) break;
        if (detour(n) < least || detour(n) > most) continue;
        if ([...treats.keys()].some((t) => gap(this.nodes[t], this.nodes[n]) < 550)) continue;
        const worth = 8 + (detour(n) / 7) * (0.7 + 0.9 * luck(n, 'worth'));
        treats.set(n, Math.min(60, Math.max(10, Math.round(worth / 5) * 5)));
      }
    }
    return treats;
  }

  // Where the Paris bike finds a dock: spread over every map, the same each day and level, also where streets are closed. Invented, no real hire stations.
  get docks() {
    const key = `${this.id} ${this.nodes.length}`;
    if (!DOCKS.has(key)) DOCKS.set(key, new Set(this.strew(DOCK, `dock ${this.id}`, maps[this.id].links)));
    return DOCKS.get(key);
  }

  // Junctions all over the map, at least so many metres apart
  strew(least        , seed, links = this.links) {
    const out = new Map          (); // by square of the map, so that only near ones are compared
    const square = (x        , y        ) => `${Math.floor(x / least)} ${Math.floor(y / least)}`;
    const found = [];
    const order = this.nodes.map((_, n) => n).filter((n) => links[n]?.length > 2).map((n) => [hash(`${seed} ${n}`), n]).sort(([a], [b]) => a - b);
    for (const [, n] of order) {
      const [x, y] = this.nodes[n];
      const near = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => out.get(square(x + i * least, y + j * least)) ?? []));
      if (near.some((m) => gap(this.nodes[m], [x, y]) < least)) continue;
      out.set(square(x, y), [...(out.get(square(x, y)) ?? []), n]);
      found.push(n);
    }
    return found;
  }

  // Metres on the map, from degrees
  spot(lon        , lat        ) {
    const [west, north, kx, ky] = this.frame;
    return [(lon - west) * kx, (north - lat) * ky];
  }

  height(x        , y        ) { return heightAt(this.ground, x, y); }

  // The quickest link between two neighbouring junctions
  link(a, b) {
    let best = null;
    for (const l of this.links[a]) if (l.to === b && (!best || l.street.length < best.length)) best = l.street;
    return best;
  }

  // Compass direction in which a street leaves a junction
  leaving(node, street        ) {
    const end = street.a === node ? 'out' : 'back';
    return (street[end] ??= this.heading(street, end)); // a ride asks this at every step
  }

  heading(street        , end) {
    const pts = end === 'out' ? street.pts : [...street.pts].reverse();
    const from = pts[0];
    let to = pts.at(-1);
    for (const p of pts) {
      if (gap(p, from) > 14) {
        to = p;
        break;
      }
    }
    return Math.atan2(to[1] - from[1], to[0] - from[0]);
  }

  // Every group of lights gets its own rhythm for the day. The bigger street and the one crossing it take turns.
  switchboard(list) {
    const left = new Set(list);
    const squares = new Map          (); // of the size of a crew, so that only neighbours get compared
    const square = (n        , i = 0, j = 0) => Math.floor(this.nodes[n][0] / CREW) + i + 10000 * (Math.floor(this.nodes[n][1] / CREW) + j);
    for (const n of list) squares.set(square(n), [...(squares.get(square(n)) ?? []), n]);
    for (const first of list) {
      if (!left.has(first)) continue;
      const crew = [];
      for (const j of [-1, 0, 1]) for (const i of [-1, 0, 1]) crew.push(...(squares.get(square(first, i, j)) ?? []).filter((n) => n !== first && left.has(n) && gap(this.nodes[first], this.nodes[n]) <= CREW));
      crew.sort((a, b) => a - b).unshift(first);
      for (const n of crew) left.delete(n);
      let main = null;
      for (const n of crew) for (const { street } of this.links[n]) if (!main || street.rank > main.rank) main = Object.assign({ n }, { rank: street.rank, street });
      const axis = this.leaving(main.n, main.street);
      const offset = hash(`${this.id} ${this.day} ${crew[0]}`) * CYCLE;
      for (const n of crew) this.lights.set(n, { axis, offset });
    }
  }

  // Do these two junctions share their lights? Then they are one big crossing.
  sameLights(a, b) {
    return this.lights.has(a) && this.lights.get(a)?.offset === this.lights.get(b)?.offset;
  }

  // Does a bike that turns from one street into the other meet no light here, as its path leads around it? See tools/lights.py
  passing(node        , from        , to        ) {
    return this.passes.has(`${node} ${from.i} ${to.i}`);
  }

  // What the light at a junction shows at this second to someone coming along this street
  signal(node        , street        , clock        ) {
    const light = this.lights.get(node);
    if (!light) return 'green';
    if (this.crowded(node, clock)) return this.held(node, street, null, clock) ? 'red' : 'green'; // the stewards are in charge
    if (light.wave) {
      const { green, left } = this.wave(light, street, clock);
      return !green ? 'red' : left <= YELLOW ? 'yellow' : 'green';
    }
    const along = Math.abs(Math.cos(this.leaving(node, street) - light.axis)) > 0.707;
    const s = (clock + light.offset) % CYCLE;
    const left = along ? GREEN - s : s < GREEN + CLEAR ? 0 : GREEN + CLEAR + SIDE - s; // seconds until red
    return left <= 0 ? 'red' : left <= YELLOW ? 'yellow' : 'green';
  }

  // A light in a green wave: it lets those along the wave pass while the wave is there, and everybody else in between.
  // { green, left, of }: whether it is green for someone coming along this street, and for how many seconds of how many it stays so
  wave({ wave: { at, on, first, speed, every, band } }     , { i }, clock        ) {
    const [from, green] = on.has(i) ? [0, band] : [band + CLEAR, every - band - 2 * CLEAR];
    const s = (((clock - first - at / speed - from) % every) + every) % every;
    return s < green ? { green: true, left: green - s, of: green } : { green: false, left: every - s, of: every - green };
  }

  // Does someone coming along this street have to give way, as the light at the junction is off and the other street is the bigger one?
  yields(node, street        ) {
    const light = this.dark?.get(node);
    return Boolean(light) && Math.abs(Math.cos(this.leaving(node, street) - light.axis)) <= 0.707;
  }

  // How long the light at a junction stays as it is for someone coming along this street: { left, of } in seconds
  phase(node        , street        , clock        ) {
    const light = this.lights.get(node);
    if (!light || this.crowded(node, clock)) return null;
    if (light.wave) return this.wave(light, street, clock);
    const along = Math.abs(Math.cos(this.leaving(node, street) - light.axis)) > 0.707;
    const [from, green] = along ? [0, GREEN] : [GREEN + CLEAR, SIDE];
    const s = (clock + light.offset - from + CYCLE) % CYCLE; // seconds since it turned green
    return s < green ? { left: green - s, of: green } : { left: CYCLE - s, of: CYCLE - green };
  }

  // May a bike pass?
  green(node        , street        , clock        ) {
    return this.signal(node, street, clock) !== 'red';
  }

  distances(from        ) {
    const best = this.nodes.map(() => Infinity);
    best[from] = 0;
    this.spread([[0, from]], best);
    return best;
  }

  // Dijkstra
  spread(heap            , best) {
    while (heap.length) {
      const [d, n] = pop(heap);
      if (d > best[n]) continue;
      for (const { street, to } of this.links[n]) {
        if (street.ferry && !this.sails) continue; // only taken on purpose
        const e = d + street.length;
        if (e >= best[to]) continue;
        best[to] = e;
        push(heap, [e, to]);
      }
    }
  }

  // Junctions on the shortest way, without the first one. It keeps out of the junctions in `shut`. A `green` way counts
  // streets that are faster for bikes as shorter.
  way(from        , to        , shut = [], green = false) {
    const best = new Float64Array(this.nodes.length).fill(Infinity);
    for (const n of shut) if (n !== to) best[n] = -1;
    const came = [];
    const goal = this.nodes[to];
    best[from] = 0;
    // A star: junctions towards the goal come first.
    const heap = [[0, from, 0]];
    const least = green ? lure(ROUTES[2]) : 1; // no street counts for less
    while (heap.length) {
      const [, n, d] = pop(heap);
      if (n === to) break;
      if (d > best[n]) continue;
      for (const { street, to: next } of this.links[n]) {
        if (street.ferry && !this.sails) continue;
        const e = d + street.length * (green ? lure(street.extra) : 1);
        if (e >= best[next]) continue;
        best[next] = e;
        came[next] = n;
        push(heap, [e + gap(this.nodes[next], goal) * least, next, e]);
      }
    }
    const out = [];
    for (let n = to; n !== from; n = came[n]) {
      if (n === undefined) return [];
      out.unshift(n);
    }
    return out;
  }

  // The junctions within `limit` metres of one, along streets that keep out of the junctions in `shut` and
  // don't cross the goal: { far, came }, metres to each and the junction before it
  nearby(from        , limit, shut ) {
    const far = new Map([[from, 0]]);
    const came = new Map          ();
    const heap = [[0, from]];
    while (heap.length) {
      const [d, n] = pop(heap);
      if (d > far.get(n) || n === this.goal) continue;
      for (const { street, to } of this.links[n]) {
        const e = d + street.length;
        if (street.ferry || e > limit || e >= (far.get(to) ?? Infinity) || shut?.has(to)) continue;
        far.set(to, e);
        came.set(to, n);
        push(heap, [e, to]);
      }
    }
    return { far, came };
  }

  // Metres along a list of neighbouring junctions
  along(nodes          ) {
    let sum = 0;
    for (let i = 1; i < nodes.length; i++) sum += this.link(nodes[i - 1], nodes[i]).length;
    return sum;
  }

  cell(x        , y        ) { return cellAt(x, y); }

  // Streets within about `reach` metres
  around(x        , y        , reach        ) {
    const found = new Set     ();
    for (let i = Math.floor((x - reach) / CELL); i <= (x + reach) / CELL; i++) {
      for (let j = Math.floor((y - reach) / CELL); j <= (y + reach) / CELL; j++) for (const s of this.cells.get(i + 1000 * j) ?? []) found.add(s);
    }
    return [...found];
  }

  // Is a closed street under this spot, and no open one closer?
  barred(x        , y        , within) {
    const shut = this.fenced.length ? this.under(x, y, within, this.fenced) : null;
    return Boolean(shut) && !this.under(x, y, shut.off);
  }

  // The street under a fingertip: { street, off, s }, s in metres from its first end
  under(x        , y        , within, streets = this.around(x, y, within)) {
    let best = null;
    let least = within;
    for (const street of streets) {
      const { pts, at } = street;
      for (let k = 1; k < pts.length; k++) {
        const [p, q] = [pts[k - 1], pts[k]];
        const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
        const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1)));
        const off = Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y);
        if (off < least) [least, best] = [off, { street, off, s: at[k - 1] + (at[k] - at[k - 1]) * t }];
      }
    }
    return best;
  }
}

export function push(heap, item) {
  let i = heap.push(item) - 1;
  while (i) {
    const up = (i - 1) >> 1;
    if (heap[up][0] <= item[0]) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = item;
}

export function pop(heap) {
  const top = heap[0];
  const item = heap.pop();
  if (!heap.length) return top;
  let i = 0;
  for (;;) {
    let k = 2 * i + 1;
    if (k >= heap.length) break;
    if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
    if (heap[k][0] >= item[0]) break;
    heap[i] = heap[k];
    i = k;
  }
  heap[i] = item;
  return top;
}

// A street of its own between two junctions. With a timetable it is a ferry, which a search for a way only uses if `city.sails`.
export function join(city, a, b, mid, name, ferry = null) {
  const pts = [city.nodes[a], ...mid, city.nodes[b]];
  const along = [0];
  for (let k = 1; k < pts.length; k++) along.push(along[k - 1] + gap(pts[k - 1], pts[k]));
  const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
  const street      = { i: city.streets.length + city.extra++, a, b, rank: ferry ? 0 : 1, stones: false, lane: '', routes: [], route: 0, extra: 0, ferry, name, pts, at: along, length: along.at(-1), slopes: [0], middle: mid.length ? pts[pts.length >> 1] : [0, 1].map((i) => (pts[0][i] + pts[1][i]) / 2), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  // The list of streets stays as it is, the worker and the houses count on it. Other days share links and cells, so
  // this city gets its own.
  city.links = [...city.links];
  city.links[a] = [...city.links[a], { street, to: b }];
  city.links[b] = [...city.links[b], { street, to: a }];
  city.cells = new Map(city.cells);
  for (let k = 1; k < pts.length; k++) {
    const n = Math.ceil((along[k] - along[k - 1]) / 40);
    for (let m = 0; m <= n; m++) {
      const key = city.cell(pts[k - 1][0] + ((pts[k][0] - pts[k - 1][0]) * m) / n, pts[k - 1][1] + ((pts[k][1] - pts[k - 1][1]) * m) / n);
      const there = city.cells.get(key) ?? [];
      if (!there.includes(street)) city.cells.set(key, [...there, street]);
    }
  }
  return street;
}

// The ferries over the IJ in Amsterdam, where no bridge leads. Lines, frequencies and crossings are those of GVB by day (F3, F4,
// F6, F7). When each boat leaves differs from day to day, as nobody knows at which minute the ride begins.
export function sail(city      ) {
  const near = (spot) => city.junction(...(city.spot(...(spot                    ))                    ));
  const [central, west] = [[4.9002, 52.3801], [4.8863, 52.3912]].map(near); // the piers on the south side
  const line = (tag, from        , to, water, sign, every, crossing) => join(city, from, near(to), water.map((spot) => city.spot(...(spot                    ))), `Ferry ${tag}`, {
    tag, sign: city.spot(...(sign                    )), every, crossing, first: Math.max(20, Math.round((hash(`${city.day} ${tag}`) * every) / 10) * 10), colours: ['#2c5f9e', '#ffffff', '#cfdcec', '#12111c'],
  });
  city.ferries = [
    line('F3', central, [4.9032, 52.3823], [[4.8996, 52.3807], [4.903, 52.3823]], [4.9035, 52.3822], 360, 300),
    line('F4', central, [4.8912, 52.4011], [[4.8992, 52.3809], [4.8997, 52.3818], [4.8896, 52.3989], [4.8897, 52.3996], [4.8911, 52.4009]], [4.8952, 52.3895], 900, 840),
    line('F6', west, [4.8966, 52.3957], [[4.8861, 52.3922], [4.8924, 52.3946], [4.8963, 52.3956]], [4.8962, 52.3955], 900, 420),
    line('F7', west, [4.8912, 52.4011], [[4.886, 52.3922], [4.8898, 52.3945], [4.89, 52.3953], [4.8891, 52.3994], [4.891, 52.4011]], [4.8885, 52.3975], 600, 360),
  ];
  city.sails = true;
}
