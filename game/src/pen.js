// Turns the line a finger draws into a way through the streets. It looks for the way that stays closest
// to the whole line, so the line can be rough, and going back along it takes the way back too.
import { pop, push } from './city.js';
                                        

const CLOSE = 4; // how strongly the way keeps to the line
const BIG = 1.4; // from far out, small streets count this much longer

export class Pen {
                                                                                                                                                      
                                                

  // Draws on from the end of the route. The first `locked` junctions stay.
  constructor(route       , locked        , reach        , rough) {
    this.route = route;
    this.city = route.city;
    this.base = [...route.nodes];
    this.locked = locked;
    this.reach = reach; // metres a street may lie beside the line
    this.rough = rough; // drawn from far out
    this.off = new Map          (); // metres from the line to each junction, and to the middle of each street
    this.mid = new Map          ();
    this.last = this.city.nodes[route.end];
    this.touch(...(this.last                    ));
  }

  to(x        , y        ) {
    const [px, py] = this.last;
    const n = Math.floor(Math.hypot(x - px, y - py) / (this.reach / 4));
    if (n < 1) return;
    for (let i = 1; i <= n; i++) this.touch(px + ((x - px) * i) / n, py + ((y - py) * i) / n);
    this.last = [x, y];
    if (this.fetch(x, y)) return;
    this.lead(x, y);
  }

  // A line that passes a pastry takes it along, and goes on from there.
  fetch(x        , y        ) {
    const { city, route, reach, locked } = this;
    for (const n of city.sights) {
      const [tx, ty] = city.nodes[n];
      if (route.nodes.includes(n) || Math.hypot(tx - x, ty - y) > reach * 0.4) continue;
      route.extend(n, locked);
      this.base = [...route.nodes];
      this.off.clear();
      this.mid.clear();
      this.touch(tx, ty);
      this.last = [tx, ty];
      return true;
    }
    return false;
  }

  touch(x        , y        ) {
    const { nodes } = this.city;
    const near = (map, key        , px        , py        ) => {
      const d = Math.hypot(px - x, py - y);
      if (d < this.reach && d < (map.get(key) ?? Infinity)) map.set(key, d);
    };
    for (const s of this.city.around(x, y, this.reach)) {
      near(this.off, s.a, ...(nodes[s.a]                    ));
      near(this.off, s.b, ...(nodes[s.b]                    ));
      near(this.mid, s.i, ...(s.middle                    ));
    }
  }

  far(n        , x        , y        ) {
    const [px, py] = this.city.nodes[n];
    return Math.hypot(px - x, py - y) > this.reach * 1.5;
  }

  // The streets under the line don't lead on, for example across water. Take the shortest way over there.
  jump(x        , y        , end) {
    const { city, base, reach } = this;
    const from = base.at(-1);
    const off = (n        ) => Math.hypot(city.nodes[n][0] - x, city.nodes[n][1] - y);
    let to = end < 0 ? from : end;
    const far = Math.max(off(to), 1);
    for (const s of city.around(x, y, Math.max(300, reach * 2))) for (const n of [s.a, s.b]) if (off(n) < off(to) && city.links[n].length > 1) to = n;
    const path = to !== from && off(to) < far * 0.8 ? city.way(from, to) : [];
    if (path.length && city.along([from, ...path]) < Math.hypot(x - city.nodes[from][0], y - city.nodes[from][1]) * 4 + 600) this.route.follow(base, path, this.locked);
    else if (end >= 0) this.route.follow(base, city.way(from, end), this.locked);
  }

  lead(x        , y        ) {
    const { city, reach, off, mid } = this;
    const from = this.base.at(-1);
    const cost = new Map([[from, 0]]);
    const came = new Map          ();
    const heap = [[0, from]];
    while (heap.length) {
      const [d, n] = pop(heap);
      if (d > cost.get(n)) continue;
      for (const { street, to } of city.links[n]) {
        if (!off.has(to)) continue;
        const beside = (off.get(n) + off.get(to) + (mid.get(street.i) ?? reach)) / 3 / reach;
        const e = d + street.length * (1 + CLOSE * beside) * (this.rough && street.rank < 2 ? BIG : 1);
        if (e >= (cost.get(to) ?? Infinity)) continue;
        cost.set(to, e);
        came.set(to, n);
        push(heap, [e, to]);
      }
    }
    const goal = city.nodes[city.goal]; // none when roaming
    let end = goal && Math.hypot(goal[0] - x, goal[1] - y) < reach * 0.6 && cost.has(city.goal) ? city.goal : -1;
    if (end < 0) {
      // The junction ahead on the street under the finger, once the finger is past its middle
      const streets = city.around(x, y, reach).filter((s) => cost.has(s.a) && cost.has(s.b) && (!this.rough || s.rank > 1));
      const hit = city.under(x, y, reach, streets);
      if (hit) {
        const { a, b, length } = hit.street;
        // Leaving the end of the way, a short stroke is enough for the whole street.
        const turn = Math.min(length / 2, reach * 0.5);
        end = hit.s > (a === from ? turn : b === from ? length - turn : length / 2) ? b : a;
      }
      if (!hit || this.far(end, x, y)) return this.jump(x, y, end);
    }
    const path = [];
    for (let n = end; n !== from; n = came.get(n)) path.unshift(n);
    this.route.follow(this.base, path, this.locked);
  }
}
