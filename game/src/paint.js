// Paints the ground of the map: streets, houses, water, parks and landmarks, a square tile at a time.
// It runs in a worker (src/painter.js), so it must not touch the page.
import { modelSprite } from './buildings.js';
import { blank } from './props.js';
import { DAY, mix, rand } from './scenery.js';
                                        
                                      
                                      

// Roofs are pale, or the streets between them would be hard to see. The tints are those of each city from above: plaster in
// Berlin, bricks and copper in Hamburg, zinc in Paris, clay in Amsterdam.
const TINT = {
  berlin: ['#e9e5dc', '#e3ded3', '#efe9dc', '#e6e4e0', '#ecdccb'],
  hamburg: ['#e8e3da', '#ecd8cd', '#e5e0d8', '#e8cfc3', '#dfe6e0'],
  paris: ['#e6e6e6', '#dfe3e8', '#eae6dd', '#dde2ea', '#ece7da'],
  amsterdam: ['#e9e3d9', '#ecd9ca', '#e6e0d6', '#e8cebd', '#e4e2df'],
};
const WIDTH = [0, 9, 13, 18];
const LEAST = [0, 1.2, 2.2, 3.2];

// Points a street is wide on the map
export const streetWidth = (rank        , s) => Math.max(LEAST[rank] * Math.max(0.5, Math.min(1, s / 0.18)), WIDTH[rank] * s);

// The landmarks that show at a scale: from far out, only one of those that stand close together
export function landmarks(marks, s) {
  const shown = [];
  for (const m of marks) if (s >= 0.28 || !shown.some((o) => Math.abs(o.x - m.x) * s < 52 && Math.abs(o.y - m.y) * s < 44)) shown.push(m);
  return shown.filter((m) => m.kind !== 'obelisk');
}
// From where to look at one for `modelSprite`, and how tall
landmarks.look = (m, s) => [-Math.PI / 2 + 0.35, 0.42, Math.max(Math.min(66, 34 + m.tall * 0.11), Math.min(170, m.tall * s * 1.15))];
// The size its picture gets on the map
export const standing = (pic, s) => Math.min(1, Math.max(92, s * 260) / pic.w);

export class Painter {
                                                                                                                     

  // `busy` colours the streets full of cars.
  constructor(town      , busy = false, look = DAY) {
    this.look = look;
    this.busy = busy;
    this.town = town;
    this.city = town.city;
  }

  // Paint a square of `size` points whose corner lies at `x0`, `y0`, with `s` points per metre. Pauses now and then.
  // Returns whether houses are missing that are still being loaded. With `land` it stops before the streets.
  *paint(g, s, x0        , y0        , size        , ratio        , land = false) {
    this.s = s;
    const { city, look } = this;
    const at = (p) => [(p[0] - x0) * s, (p[1] - y0) * s];
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = look.ground;
    g.fillRect(0, 0, size, size);
    this.relief(g, city, at);
    const [x1, y1] = [x0 + size / s, y0 + size / s];
    const rim = 30 / s; // what lies a little outside still shows, with its line and shadow
    const near = ({ box }) => box[2] > x0 - rim && box[0] < x1 + rim && box[3] > y0 - rim && box[1] < y1 + rim;
    const trace = (pts         ) => pts.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, ...at(p)));
    const shape = (list) => { g.beginPath(); for (const { rings } of list) for (const r of rings) { trace(r); g.closePath(); } };
    g.lineCap = g.lineJoin = 'round';

    yield;
    const parks = this.town.parks.filter(near);
    shape(parks);
    g.fillStyle = look.park;
    g.fill('evenodd');
    g.strokeStyle = look.rim;
    g.lineWidth = 1;
    g.stroke();

    yield;
    const water = this.town.water.filter(near);
    shape(water);
    g.fillStyle = look.water;
    g.fill('evenodd');
    g.strokeStyle = look.quay;
    g.lineWidth = 1.2;
    g.stroke();

    yield;
    yield* this.waves(g, at, x0 - rim, y0 - rim, x1 + rim, y1 + rim, water);
    if (land) return false;
    yield;

    const seen = city.streets.filter(near);
    const wide = (rank        ) => streetWidth(rank, s);
    const layer = (test, colour        , width) => {
      for (const rank of [1, 2, 3]) {
        g.strokeStyle = typeof colour === 'string' ? colour : colour[rank];
        g.lineWidth = width(rank);
        g.beginPath();
        for (const st of seen) if (st.rank === rank && test(st)) trace(st.pts);
        g.stroke();
      }
    };
    // Every street has an edge, below all of the streets, so that crossings are open. Small ones from far away are just a line.
    const line = wide(1) < 2.4;
    const edge = Math.min(1.2, 0.7 + s);
    if (line) layer((st) => st.rank === 1, look.thin, wide);
    layer((st) => st.rank > 1 || !line, look.case, (r) => wide(r) + 2 * edge);
    layer((st) => st.rank > 1 || !line, look.street, wide);
    if (look.salted) layer((st) => st.rank > 1 || st.lane || st.route, look.salted, wide);
    // Bike streets as a whole
    layer((st) => st.lane === 'street', look.bikes.street, (r) => Math.max(1.6, wide(r)));
    // Cobbles: the street is the colour of stones, and from close by one sees them.
    layer((st) => st.stones && (st.rank > 1 || s >= 0.1), look.stones[0], (r) => Math.max(1.3, wide(r)));
    if (s >= 0.3) {
      g.lineCap = 'butt';
      g.setLineDash([Math.max(0.8, 1.1 * s), Math.max(2.2, 3 * s)]);
      layer((st) => st.stones, look.stones[1], (r) => wide(r) * 0.86);
      g.setLineDash([]);
      g.lineCap = 'round';
    }
    if (this.busy) for (const rank of [2, 3]) layer((st) => st.rank === rank && st.lane !== 'street', look.busy[rank], (r) => wide(r) * 0.78);
    yield;
    // A line for bike paths, a broken one for lanes, both from close by only
    if (s > (this.busy ? 0.1 : 0.2)) {
      const thin = Math.max(1.2, Math.min(2.6, 3 * s));
      layer((st) => st.lane === 'path' && !st.route, look.bikes.path, () => thin);
      if (s > 0.28) {
        g.lineCap = 'butt';
        g.setLineDash([Math.max(3, 8 * s), Math.max(3, 7 * s)]);
        layer((st) => st.lane === 'lane' && !st.route, look.bikes.lane, () => thin);
        g.setLineDash([]);
        g.lineCap = 'round';
      }
    }
    yield;
    // The main routes on top, highways with a light line in the middle
    const main = Math.max(1.5, Math.min(4.4, 1.3 + 4.5 * s));
    layer((st) => st.route === 1, look.bikes.route, () => main);
    layer((st) => st.route === 2, look.bikes.highway, () => main * 1.45);
    if (s > 0.12) layer((st) => st.route === 2, look.bikes.middle, () => main * 0.35);
    yield;
    // Trees, flat and pale. Those along streets only from close by, as from afar a row of them looks like a bike route.
    if (s > 0.12) {
      yield* this.plant(parks);
      const spots = parks.flatMap((p) => p.wood).filter(([x, y, , k]) => x > x0 - rim && x < x1 + rim && y > y0 - rim && y < y1 + rim && (s > 0.2 || k < 0.3)).map(([x, y, n]) => [...at([x, y]), Math.max(2, (6 + n * 5) * Math.min(s, 0.75))]);
      if (s > 0.6) for (const st of seen) for (const [x, y, n] of this.town.avenue(st)) if (x > x0 - rim && x < x1 + rim && y > y0 - rim && y < y1 + rim) spots.push([...at([x, y]), 5 * n * s]);
      for (const [d, k, tone] of [[0, 1, look.tree[0]], [-0.18, 0.62, look.tree[1]]]) {
        g.fillStyle = tone;
        g.beginPath();
        for (const [x, y, r] of spots) { g.moveTo(x + d * r + r * k, y + d * r); g.arc(x + d * r, y + d * r, r * k, 0, 7); }
        g.fill();
      }
    }
    yield;
    const close = s > 0.28;
    const all = close ? this.town.real.have(x0 - rim - 150, y0 - rim - 150, x1 + rim + 150, y1 + 2 * rim + 150) : this.town.real.rooms;
    if (close) yield* this.houses(g, at, x0 - rim, y0 - rim, x1 + rim, y1 + 2 * rim);
    yield* (this       ).landmarks(g, at, size, ratio);
    return !all;
  }

  *plant(parks) {
    for (const park of parks) {
      if (park.wood) continue;
      yield;
      const { rings: [ring], box } = park;
      const wood = [];
      for (let x = box[0]; x < box[2]; x += 24) {
        // Where this line runs through the park
        const cuts = [];
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [p, q] = [ring[i], ring[j]]; if (p[0] > x !== q[0] > x) cuts.push(p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])); }
        cuts.sort((m, n) => m - n);
        for (let c = 0; c + 1 < cuts.length; c += 2) for (let y = Math.ceil(cuts[c] / 24) * 24; y < cuts[c + 1] - 3; y += 24) {
          const n = x * 0.37 + y * 0.71;
          if (rand(n) < 0.42) wood.push([x, Math.min(cuts[c + 1] - 3, y + rand(n + 2) * 18), rand(n + 3), rand(n + 4)]);
        }
      }
      park.wood = wood;
    }
  }

  // Little waves, and sailing boats where there is room
  *waves(g, at, x0        , y0        , x1        , y1        , water) {
    const px = 34 / this.s;
    const inside = (x        , y        ) => water.some((w) => {
      if (x < w.box[0] || x > w.box[2] || y < w.box[1] || y > w.box[3]) return false;
      let odd = false;
      for (const ring of w.rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [p, q] = [ring[i], ring[j]]; if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) odd = !odd; }
      return odd;
    });
    g.strokeStyle = this.look.wave;
    g.lineWidth = 1.2;
    g.beginPath();
    const boats = [];
    for (let i = Math.floor(x0 / px); i < x1 / px; i++) { if (i % 4 === 0) yield; for (let j = Math.floor(y0 / px); j < y1 / px; j++) {
      const n = i * 3.7 + j * 11.3;
      if (rand(n) > 0.3) continue;
      const [x, y] = [(i + rand(n + 0.2)) * px, (j + rand(n + 0.6)) * px];
      const r = 9 / this.s;
      if (!inside(x, y) || !inside(x - r, y) || !inside(x + r, y)) continue;
      const [a, b] = at([x, y]);
      if (rand(n + 0.8) < 0.12 && [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([u, v]) => inside(x + u * r, y + v * r))) { boats.push([a, b]); continue; }
      g.moveTo(a - 6, b); g.quadraticCurveTo(a - 3, b - 3, a, b); g.quadraticCurveTo(a + 3, b + 3, a + 6, b);
    } }
    g.stroke();
    const { boat } = this.look;
    if (boat) for (const [a, b] of boats) {
      g.fillStyle = boat[0]; g.beginPath(); g.ellipse(a + 2, b + 2.5, 8, 2.4, 0, 0, 7); g.fill();
      g.fillStyle = boat[1]; g.beginPath(); g.moveTo(a + 1, b - 14); g.lineTo(a + 8, b - 1); g.lineTo(a + 1, b - 1); g.fill();
      g.fillStyle = boat[2]; g.beginPath(); g.moveTo(a - 1, b - 11); g.lineTo(a - 6, b - 1); g.lineTo(a - 1, b - 1); g.fill();
      g.fillStyle = boat[3]; g.beginPath(); g.moveTo(a - 8, b); g.lineTo(a + 9, b); g.lineTo(a + 5, b + 3.6); g.lineTo(a - 5, b + 3.6); g.fill();
    }
  }

  // The real houses, a little raised, with their shadow. Only from close by, further out they would be crumbs.
  *houses(g, at, x0        , y0        , x1        , y1        ) {
    const s = this.s;
    const { wall, shadow, houses: roofs = TINT[this.city.of] } = this.look;
    const side = 150;
    const cells = [];
    for (let j = Math.floor(y0 / side) - 1; j <= y1 / side + 1; j++) for (let i = Math.floor(x0 / side) - 1; i <= x1 / side + 1; i++) {
      const cell = this.town.real.cell(i, j);
      if (cell.length) cells.push(cell);
    }
    const add = (path, { pts, tall }, dx        , dy        ) => {
      const t = tall * s;
      for (let k = 0; k < pts.length; k++) { const [x, y] = at(pts[k]); if (k) path.lineTo(x + dx * t, y + dy * t); else path.moveTo(x + dx * t, y + dy * t); }
      path.closePath();
    };
    // First all shadows, then the houses from north to south, a block at a time
    g.fillStyle = shadow;
    for (const [n, cell] of cells.entries()) {
      if (n % 8 === 7) yield;
      g.beginPath();
      for (const b of cell) add(g, b, 0.32, 0.42);
      g.fill();
    }
    for (const [n, cell] of cells.entries()) {
      if (n % 4 === 3) yield;
      g.fillStyle = wall;
      g.beginPath();
      for (const b of cell) add(g, b, 0, 0);
      g.fill();
      const paths = roofs.map(() => null);
      for (const b of cell) add((paths[Math.floor(rand(b.pts[0][0] * 0.31 + b.pts[0][1] * 0.17) * roofs.length)] ??= new Path2D()), b, 0, -0.22);
      paths.forEach((path, k) => { if (!path) return; g.fillStyle = roofs[k]; g.fill(path); });
    }
  }

  // Landmarks in their real shape, larger than life
  *landmarks(g, at, size        ) {
    for (const m of landmarks(this.town.real.marks, this.s).sort((a, b) => a.y - b.y)) {
      const [x, y] = at([m.x, m.y]);
      if (x < -170 || y < -60 || x > size + 170 || y > size + 240) continue;
      yield;
      const v = modelSprite(m, ...(landmarks.look(m, this.s)                            ));
      const k = standing(v, this.s);
      g.fillStyle = this.look.foot;
      g.beginPath();
      g.ellipse(x + 2, y, v.w * k * 0.36, v.w * k * 0.12, 0, 0, 7);
      g.fill();
      g.drawImage(v.canvas, x - (v.w * k) / 2, y - v.foot * k, v.w * k, v.h * k);
    }
  }

  // Higher ground is darker, and slopes facing away from the light in the north-west are in shade.
  relief(g, city      , at) {
    this.shade(city);
    const { cell, columns, rows } = city.ground;
    const [x, y] = at([-cell / 2, -cell / 2]);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(this.hills.canvas, x, y, columns * cell * this.s, rows * cell * this.s);
  }

  shade(city      ) {
    const { columns, rows, dm } = city.ground;
    if (this.hills?.city !== city) {
      const canvas = blank(columns, rows);
      const c = canvas.getContext('2d');
      const low = dm.reduce((a, b) => Math.min(a, b));
      const span = Math.max(700, dm.reduce((a, b) => Math.max(a, b)) - low);
      const tones = Array.from({ length: 65 }, (_, i) => mix(...(this.look.hills                    ), i / 64));
      for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
        const h = dm[j * columns + i];
        const away = h - dm[Math.max(0, j - 1) * columns + Math.max(0, i - 1)]; // dm it lies above its neighbour towards the light
        c.fillStyle = tones[Math.max(0, Math.min(64, Math.round(((h - low) / span) * 58 + 4 - away * 0.22)))];
        c.fillRect(i, j, 1, 1);
      }
      this.hills = { city, canvas };
    }
  }
}
