import { Real } from './buildings.js';
import { looks, rand } from './scenery.js';
                                      

export const OPEN = { berlin: [[11874, 12567]] }; // a spot in each park without trees: Tempelhofer Feld
const reals = new Map          (); // the houses of each map, loaded once

// The parks and the water of a city, its trees, and its real houses in `real`
export class Town {
                       
                                                                                                     

  constructor(city      ) {
    this.city = city;
    if (!reals.has(city.id)) reals.set(city.id, new Real(city));
    this.real = reals.get(city.id);
    this.colours = looks(city.look);
    this.water = city.water.map(boxed);
    this.parks = city.parks.map(boxed);
    for (const [x, y] of OPEN[city.id] ?? []) for (const p of this.parks) if (inside(p, x, y)) p.wood = [];
  }

  // Trees where the pavement has room for them
  avenue(s) {
    if (s.rows) return s.rows;
    s.rows = [];
    const [half, room] = [this.real.road(s), this.real.room(s)];
    if (room - half < 3 || s.length < 40) return s.rows;
    const step = this.city.id === 'paris' ? 11 : 15;
    for (let i = 1; i < s.pts.length; i++) {
      const [p, q] = [s.pts[i - 1], s.pts[i]];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [ux, uy] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
      for (let t = 6; t < len; t += step) {
        const d = s.at[i - 1] + t;
        if (d < 18 || d > s.length - 18) continue;
        for (const k of [-1, 1]) if (rand(s.i + d + k) > (s.rank > 1 ? 0.25 : 0.55)) { const off = (half + 1.5) * k; s.rows.push([p[0] + ux * t - uy * off, p[1] + uy * t + ux * off, 0.55 + rand(d) * 0.3]); }
      }
    }
    return s.rows;
  }
}

function inside({ rings: [ring], box }, x        , y        ) {
  if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return false;
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [p, q] = [ring[i], ring[j]]; if (p[1] > y !== q[1] > y && x < p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1])) odd = !odd; }
  return odd;
}

function boxed(rings) {
  const [xs, ys] = [rings[0].map((p) => p[0]), rings[0].map((p) => p[1])];
  return { rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
}
