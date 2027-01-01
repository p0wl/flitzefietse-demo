// The way the player chose: a list of junctions, with boosters placed on it.
                                                       
                                      

export const BOOSTERS = 3;
export const WIND = 300; // metres a tailwind lasts
export const SMOOTH = 500; // most metres of cobbles one booster smooths
export const SIGHT = 45; // metres ahead in which a bike minds bends, lights and closed streets
// The stops along these junctions, in order. A parcel can only be delivered after it was picked up.
export function passed({ stops }, nodes          ) {
  const out = [];
  for (const n of stops.size ? nodes : []) {
    const stop = stops.get(n);
    if (stop && !out.includes(n) && (stop.after === undefined || out.includes(stop.after))) out.push(n);
  }
  return out;
}
export const nameOf = (b) => (b.kind === 'light' ? `light ${b.node}` : `${b.kind} ${b.from} ${b.to} ${b.at}`);

export class Route {
                                                                                                                                             
                                                                                                                                           

  constructor(city      , nodes = [city.start], boosts = []) {
    this.city = city;
    this.nodes = nodes;
    this.boosts = boosts; // { kind: 'light', node } | { kind: 'smooth' | 'wind', from, to, at }
    this.measure();
  }

  // The same way once more, for a ride that only tries it out
  static from({ city, nodes, boosts }) {
    return new Route(city, [...nodes], [...boosts]);
  }

  get end() {
    return this.nodes.at(-1);
  }

  get complete() {
    return this.end === this.city.goal && this.missing.length === 0;
  }

  // Stops that this way doesn't pass, as long as it needs more of them
  get missing() {
    const past = passed(this.city, this.nodes);
    const left = [...this.city.stops.keys()].filter((n) => !past.includes(n));
    return left.length > this.city.spare ? left : [];
  }

  // Work out the legs: { street, from, to, start, length, forward, light, pass }, start in metres from the
  // beginning. `light` says whether a traffic light ends the leg. A big crossing stops the bike only once.
  // `pass` says that there is one which isn't for bikes that go this way.
  measure() {
    this.state = {}; // another one after each change
    let start = 0;
    let held = false; // has the crossing that the bike is on had its light?
    this.legs = [];
    for (let i = 1; i < this.nodes.length; i++) {
      const [from, to] = [this.nodes[i - 1], this.nodes[i]];
      const street = this.city.link(from, to);
      held &&= this.city.sameLights(from, to);
      const next = this.nodes[i + 1];
      const pass = !held && next !== undefined && (this.city.lights.has(to) || Boolean(this.city.dark?.has(to))) && this.city.passing(to, street, this.city.link(to, next));
      const light = this.city.lights.has(to) && to !== this.city.goal && !held && !pass;
      held ||= light;
      this.legs.push({ street, from, to, start, length: street.length, forward: street.a === from, light, pass });
      start += street.length;
    }
    this.length = start;
    // A booster whose street is no longer on the way goes back in the pocket.
    this.boosts = this.boosts.filter((b) => (b.kind === 'light' ? this.legs.some((l) => l.light && l.to === b.node) : this.leg(b.from, b.to)));
    this.winds = [];
    this.smooths = [];
    this.greens = new Set     ();
    this.helps = []; // from which metre on each booster helps: [metres, name]
    for (const b of this.boosts) {
      if (b.kind === 'light') {
        this.greens.add(b.node);
        const leg = this.legs.find((l) => l.light && l.to === b.node);
        this.helps.push([leg.start + leg.length - SIGHT, nameOf(b)]);
        continue;
      }
      const d = this.leg(b.from, b.to).start + b.at;
      const part                   = b.kind === 'wind' ? [d, d + WIND] : this.cobbles(d);
      (b.kind === 'wind' ? this.winds : this.smooths).push(part);
      this.helps.push([Math.min(d, part[0]), nameOf(b)]);
    }
  }

  leg(from        , to        ) {
    return this.legs.find((l) => l.from === from && l.to === to);
  }

  legAt(d) {
    return this.legs.find((l) => d < l.start + l.length) ?? this.legs.at(-1);
  }

  // The stretch of cobbles around a spot
  cobbles(d        )                   {
    let i = this.legs.indexOf(this.legAt(d));
    while (i > 0 && this.legs[i - 1].street.stones) i--;
    const from = this.legs[i].start;
    let to = from;
    for (; this.legs[i]?.street.stones; i++) to = this.legs[i].start + this.legs[i].length;
    return d < from + SMOOTH ? [from, Math.min(to, from + SMOOTH)] : [d - SMOOTH / 2, Math.min(to, d + SMOOTH / 2)];
  }

  windy(d) {
    return this.winds.some(([a, b]) => d >= a && d < b);
  }

  rough(d, leg = this.legAt(d)) {
    return Boolean(leg?.street.stones) && !this.smooths.some(([a, b]) => d >= a && d < b);
  }

  // Lead the way on along these junctions. Coming back to one takes what lay between away again,
  // but never the first `locked` junctions.
  follow(base, path, locked = 1) {
    const { goal, stops } = this.city;
    const nodes = [...base];
    for (const n of path) {
      // The way back from a stop often leads along the same streets.
      const last = stops.size ? nodes.findLastIndex((m) => stops.has(m)) : -1;
      const k = nodes.lastIndexOf(n);
      if (k >= Math.max(locked - 1, last)) nodes.length = k + 1;
      else nodes.push(n);
      if (n === goal && stops.size - passed(this.city, nodes).length <= this.city.spare) break;
    }
    if (nodes.length === this.nodes.length && nodes.every((n, i) => n === this.nodes[i])) return;
    this.nodes = nodes;
    this.measure();
  }

  // The same by the shortest way
  extend(to        , locked = 1) {
    this.follow(this.nodes, this.city.way(this.end, to), locked);
  }

  // Pull the way, grabbed at `d` metres, over to x, y. It takes the street under the finger, also when the way
  // already touches both ends of it. `hand` is how many metres a fingertip covers, `rough` prefers bigger streets.
  pull(base, boosts         , d, x        , y        , hand        , rough, locked = 1) {
    const { city } = this;
    const old = new Route(city, base, boosts);
    const from = old.point(d);
    const far = Math.hypot(x - from.x, y - from.y);
    const off = (n        ) => Math.hypot(city.nodes[n][0] - x, city.nodes[n][1] - y);
    const use = (nodes          ) => {
      this.nodes = [...nodes];
      this.boosts = boosts;
      this.measure();
      return true;
    };
    const { off: beside, d: there } = old.closest(x, y);
    if (beside < hand * 0.5) return use(Math.abs(there - d) > Math.max(hand * 3, far * 2) ? old.shortcut(d, there, far, locked) : base);
    const treat = [...city.sights, ...city.cafes.keys()].find((n) => off(n) < hand && !base.includes(n));
    const fetched = treat !== undefined && (old.join(d, treat, treat, far, locked)?.nodes ?? old.via(d, treat, far, locked));
    if (fetched) return use(fetched);
    const tried = new Set(old.legs.map((l) => l.street));
    let best = null;
    for (const reach of [hand * 1.8, Math.max(250, hand * 3), 700]) {
      const near = city.around(x, y, reach);
      const main = near.filter((s) => s.rank > 1);
      for (const streets of rough && main.length ? [main, near] : [near]) {
        const hits = [];
        for (const s of streets) {
          if (tried.has(s) || s.ferry) continue;
          const hit = city.under(x, y, reach, [s]);
          if (hit) hits.push([hit.off, s]);
        }
        hits.sort((p, q) => p[0] - q[0]);
        // The street under the finger, or one right beside it that is less of a detour
        for (const [beside, s] of hits.slice(0, 6)) {
          if (best && beside > hits[0][0] + hand * 0.5) break;
          tried.add(s);
          const found = old.join(d, s.a, s.b, far, locked);
          if (!found) continue;
          const cost = found.extra + beside * 12;
          if (!best || cost < best.cost) best = { ...found, cost };
        }
        if (best && best.extra < far * 3 + 300) return use(best.nodes);
      }
      // Something far off beats nothing, but a good way a little further on beats a bad one here.
      if (best && best.cost < far * 6 + 600) break;
    }
    if (best) return use(best.nodes);
    // Nothing leads through here. Ride in and turn round.
    const ends = city.around(x, y, 700).flatMap((s) => [s.a, s.b]);
    for (const n of [...new Set(ends)].filter((n) => !base.includes(n)).sort((a, b) => off(a) - off(b)).slice(0, 12)) {
      const nodes = old.via(d, n, far, locked, true);
      if (nodes) return use(nodes);
    }
    return false;
  }

  // This way through the street between junctions `a` and `b`, or null: { nodes, extra }, extra in metres.
  // It leaves the old way before the spot at `d` and comes back to it after, wherever that is shortest,
  // so a detour in between goes away. Places to pass and the `locked` junctions stay.
  join(d, a, b, pull, locked = 1) {
    const { city, legs, nodes: base } = this;
    if (!legs.length) return null;
    const held = Math.max(locked - 1, legs.indexOf(this.legAt(d)));
    if (held >= legs.length) return null;
    const window = Math.max(500, pull * 4);
    const limit = pull * 2 + 600;
    const at = (i        ) => (i ? legs[i - 1].start + legs[i - 1].length : 0);
    // What a metre of the old way is worth: a little less than a new one, so that it doesn't change far away
    const worth = 0.7;
    const lost = (n        ) => (city.treats.has(n) || city.cafes.has(n) || city.groups.has(n) ? 60 : 0);
    // The best junction to leave the old way (step -1) or to come back to it (step 1)
    const meet = ({ far }, step) => {
      let [best, cost, gone] = [-1, Infinity, 0];
      for (let i = step < 0 ? held : held + 1; i >= locked - 1 && i < base.length && Math.abs(at(i) - d) <= window + legs[held].length; i += step) {
        const c = (far.get(base[i]) ?? Infinity) + gone - step * worth * (at(i) - d);
        if (c < cost) [best, cost] = [i, c];
        if (city.stops.has(base[i])) break;
        gone += lost(base[i]);
      }
      return { i: best, cost };
    };
    const path = ({ came }, n        ) => {
      const out = [n];
      while (came.has(out.at(-1))) out.push(came.get(out.at(-1)));
      return out;
    };
    const build = (first, last, from, to) => {
      if (from.i < 0 || to.i < 0) return null;
      const way = [...base.slice(0, from.i), ...path(first, base[from.i]), ...path(last, base[to.i]).reverse(), ...base.slice(to.i + 1)].filter((n, k, all) => n !== all[k - 1]);
      return this.trim(way, locked);
    };
    const through = (way) => (a === b ? way.includes(a) : way.some((n, k) => k && ((n === a && way[k - 1] === b) || (n === b && way[k - 1] === a))));
    const twice = (way) => way.length - new Set(way).size;
    const sides = new Map([[a, city.nearby(a, limit)], [b, city.nearby(b, limit)]]);
    let best = null;
    const weigh = (nodes          ) => {
      if (!nodes || !through(nodes)) return;
      const extra = city.along(nodes) - this.length;
      // Riding over the same junction twice is rarely what the finger meant.
      const cost = extra + Math.max(0, twice(nodes) - twice(base)) * 60;
      if (!best || cost < best.cost) best = { nodes, extra, cost };
    };
    for (const [p, q] of a === b ? [[a, a]] : [[a, b], [b, a]]) {
      const [first, last] = [sides.get(p), sides.get(q)];
      const [from, to] = [meet(first, -1), meet(last, 1)];
      const plain = build(first, last, from, to);
      weigh(plain);
      if (!plain || (through(plain) && twice(plain) <= twice(base))) continue;
      // There and back would share streets, so look for others one way or the other.
      const back = city.nearby(q, limit, new Set(path(first, base[from.i])));
      weigh(build(first, back, from, meet(back, 1)));
      const out = city.nearby(p, limit, new Set(path(last, base[to.i])));
      weigh(build(out, last, meet(out, -1), to));
    }
    return best;
  }

  // Leave out dead ends, unless there is something to fetch.
  trim(way, locked        , turn = -1) {
    const { city } = this;
    for (let i = 1; i < way.length - 1; i++) {
      if (way[i - 1] !== way[i + 1] || i < locked || city.treats.has(way[i]) || city.stops.has(way[i]) || city.cafes.has(way[i]) || city.groups.has(way[i]) || way[i] === turn) continue;
      way.splice(i, 2);
      i = Math.max(0, i - 2);
    }
    return way;
  }

  // The same way without the loop between two spots, when one was pulled onto the other
  shortcut(d, to        , pull, locked        ) {
    const at = (s) => this.legs.indexOf(this.legAt(s));
    const [a, b] = to > d ? [at(Math.max(0, d - pull)), at(to) + 1] : [at(to), at(Math.min(this.length, d + pull)) + 1];
    if (a < locked - 1) return this.nodes;
    if (this.nodes.slice(a + 1, b).some((n) => this.city.stops.has(n))) return this.nodes;
    return [...this.nodes.slice(0, a + 1), ...this.city.way(this.nodes[a], this.nodes[b]), ...this.nodes.slice(b + 1)];
  }

  // The junctions of this way when it also passes `via`, or null. It was grabbed at `d` metres and pulled
  // that far away. The further the pull, the more of the way moves along. `turn` lets it turn round there.
  via(d, via, pull, locked = 1, turn = false) {
    const { city, legs, nodes: base } = this;
    const span = Math.max(150, pull * 1.2);
    let a = 0;
    while (a < base.length - 1 && (a < locked - 1 || legs[a].start + legs[a].length <= d - span)) a++;
    let b = base.length - 1;
    while (b > a + 1 && legs[b - 1].start >= d + span) b--;
    if (b <= a) return null;
    const kept = [...base.slice(0, a), ...base.slice(b + 1)];
    // By streets that aren't on the way yet, if that is no big detour, like over the next bridge
    const pick = (from        , to        , shut) => {
      const plain = city.way(from, to, [city.goal]); // the goal would end the ride
      const least = plain.length ? city.along([from, ...plain]) : Infinity;
      const others = shut.map((s) => city.way(from, to, [...s, city.goal])).filter((w) => w.length && city.along([from, ...w]) < least * 1.5 + 200);
      return [...others, plain];
    };
    const [there] = pick(base[a], via, [kept]);
    if (!there.length) return null;
    for (const back of pick(via, base[b], [[...kept, base[a], ...there.slice(0, -1)], kept])) {
      const way = [...base.slice(0, a + 1), ...there, ...back, ...base.slice(b + 1)];
      // The goal ends the ride, so the way must not cross it earlier.
      const goal = city.stops.size ? way.lastIndexOf(city.goal) : way.indexOf(city.goal);
      if (goal >= 0) way.length = goal + 1;
      this.trim(way, locked, turn ? via : -1);
      if (way.includes(via)) return way;
    }
    return null;
  }

  // How steep the way is at a distance along it. 0.05 climbs 5 metres in 100, below zero it goes down.
  slope(d, leg = this.legAt(d)) {
    if (!leg) return 0;
    const { slopes } = leg.street;
    const s = leg.forward ? d - leg.start : leg.length - (d - leg.start);
    const v = slopes[Math.max(0, Math.min(slopes.length - 1, Math.floor((s / leg.length) * slopes.length)))];
    return leg.forward ? v : -v;
  }

  // Metres of climbing on the whole way
  get climb() {
    let up = 0;
    for (const { street, forward, length } of this.legs) for (const v of street.slopes) up += (Math.max(0, forward ? v : -v) * length) / street.slopes.length;
    return up;
  }

  // Metres still to go by the shortest way from a spot along this one
  left(d, leg = this.legAt(d)) {
    const { city } = this;
    // Stops not passed yet
    const todo = [...city.stops.keys()].filter((n) => n !== this.nodes[0] && !this.legs.some((l) => l.to === n && l.start + l.length <= d));
    if (!leg) return city.onward(this.nodes[0], todo);
    const s = d - leg.start;
    return Math.min(city.onward(leg.to, todo.filter((n) => n !== leg.to)) + leg.length - s, city.onward(leg.from, todo) + s);
  }

  // Seconds the pastries on this way take off
  get treats() {
    return [...new Set(this.nodes)].reduce((sum, n) => sum + (this.city.treats.get(n) ?? 0), 0);
  }

  cut(count) {
    this.nodes.length = Math.max(1, Math.min(this.nodes.length, count));
    this.measure();
  }

  // The point at a distance along the way, and the direction there
  point(d) {
    const leg = this.legAt(d);
    if (!leg) return { x: this.city.nodes[this.nodes[0]][0], y: this.city.nodes[this.nodes[0]][1], angle: null };
    const { pts, at, length } = leg.street;
    const s = Math.max(0, Math.min(length, leg.forward ? d - leg.start : length - (d - leg.start)));
    let k = 1;
    while (k < at.length - 1 && at[k] < s) k++;
    const [p, q] = [pts[k - 1], pts[k]];
    const t = (s - at[k - 1]) / (at[k] - at[k - 1] || 1);
    const way = leg.forward ? 1 : -1;
    return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, angle: Math.atan2((q[1] - p[1]) * way, (q[0] - p[0]) * way) };
  }

  // The spot on the way closest to x, y, not before `from` metres: { d, off }
  closest(x        , y        , from = 0) {
    let best = null;
    for (const leg of this.legs) {
      if (leg.start + leg.length < from) continue;
      const { pts, at, length } = leg.street;
      for (let k = 1; k < pts.length; k++) {
        const [p, q] = [pts[k - 1], pts[k]];
        const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
        const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1)));
        const off = Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y);
        if (best && off >= best.off) continue;
        const s = at[k - 1] + (at[k] - at[k - 1]) * t;
        const d = leg.start + (leg.forward ? s : length - s);
        if (d >= from) best = { off, d };
      }
    }
    return best;
  }

  // What a booster would do at a distance along the way
  offer(d, reach = 30) {
    let near = null;
    for (const l of this.legs) {
      const off = Math.abs(l.start + l.length - d);
      if (l.light && off < reach && (!near || off < near.off)) near = { off, node: l.to };
    }
    if (near) return { kind: 'light', node: near.node };
    const leg = this.legAt(d);
    if (!leg || leg.street.ferry) return null;
    return { kind: leg.street.stones ? 'smooth' : 'wind', from: leg.from, to: leg.to, at: Math.max(0, Math.min(leg.length, d - leg.start)) };
  }

  // The placed booster an offer would double, if any
  same(offer       ) {
    if (offer.kind === 'light') return this.boosts.find((b) => b.kind === 'light' && b.node === offer.node);
    const d = this.leg(offer.from, offer.to).start + offer.at;
    return this.boosts.find((b) => {
      if (b.kind === 'light') return false;
      const s = this.leg(b.from, b.to).start + b.at;
      const [from, to] = b.kind === 'wind' ? [s, s + WIND] : this.cobbles(s);
      return d >= from && d < to;
    });
  }

  place(offer) {
    if (!offer || this.boosts.length >= BOOSTERS || this.same(offer)) return false;
    this.boosts.push(offer);
    this.measure();
    return true;
  }

  remove(boost) {
    this.boosts = this.boosts.filter((b) => b !== boost);
    this.measure();
  }
}
