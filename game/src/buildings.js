// The real buildings of a city, from open map data: houses along the streets, and landmarks made of their parts.
import { blank } from './props.js';
import { mix } from './scenery.js';
                                        
                                      

const SUN = [-0.62, 0.785]; // towards the sun, in the south-west
const CELL = 150;
const BLOCK = 20; // cells in a file, each way
const OPEN = 1500; // cells to keep unpacked, or a long ride fills the memory
const D = Math.PI / 180;

function light(colour        , nx, ny) { // colour of a wall that faces nx, ny
  const l = nx * SUN[0] + ny * SUN[1];
  return l > 0 ? mix(colour, '#ffffff', l * 0.22) : mix(colour, '#12111c', 0.2 - l * 0.22);
}

// Houses and landmarks. `data/` has them, made by tools/houses.py. The houses come in blocks of 3 km, and only those get
// loaded that are looked at from close by.
export class Real {
                       
                                                                                                                                                   
                                                         

  constructor(city      ) {
    this.city = city;
    this.rooms = null;
    this.blocks = new Map          (); // key -> its cells, or null while they are on their way
    this.open = new Map          ();
    this.marks = [];
    this.version = 0;
    this.ready = this.load();
  }

  // The game starts right away. The houses come in as soon as they are loaded, and after a failure it tries again.
  async load(tries = 5) {
    try {
      const [{ rooms, blocks }, marks] = await Promise.all(['houses', 'landmarks'].map((what) => this.file(`${this.city.id}-${what}`)));
      this.rooms = rooms;
      this.listed = new Set(blocks);
      this.marks = [...Object.entries(marks).map(([kind, m]) => solid(kind, m)), ...MADE[this.city.of](this.city)];
      for (const m of this.marks) m.ground = this.city.height(m.x, m.y);
      this.arrived();
    } catch {
      if (tries) setTimeout(() => this.load(tries - 1), 4000);
    }
  }

  async file(name        ) {
    const answer = await fetch(new URL(`../data/${name}.json`, import.meta.url));
    if (!answer.ok) throw new Error(`${answer.status}`);
    return answer.json();
  }

  arrived() {
    this.version++;
    this.changed?.(this.version);
  }

  // Whether the houses of a part of the map are there. If not, they get loaded.
  have(x0        , y0        , x1        , y1        ) {
    if (!this.rooms) return false;
    let all = true;
    const side = CELL * BLOCK;
    for (let i = Math.floor(x0 / side); i <= x1 / side; i++) for (let j = Math.floor(y0 / side); j <= y1 / side; j++) {
      const key = `${i}_${j}`;
      if (!this.listed.has(key) || this.blocks.get(key)) continue;
      all = false;
      if (!this.blocks.has(key)) this.fetch(key);
    }
    return all;
  }

  async fetch(key        ) {
    this.blocks.set(key, null);
    try {
      this.blocks.set(key, await this.file(`${this.city.id}/${key}`));
      this.arrived();
    } catch { // the tiles that wait for it ask again
      setTimeout(() => { this.blocks.delete(key); this.arrived(); }, 4000);
    }
  }

  // Metres from the middle of a street to the houses
  width(s) { return this.rooms?.[s.i] ?? [0, 7, 9, 12][s.rank]; }

  // Half the roadway, and how far the houses stand from the middle of a street
  road(s) { return Math.max(2.3, Math.min([0, 4.4, 6.2, 9][s.rank], this.width(s) * 0.62, this.width(s) - 1.9)); }
  room(s) { return this.width(s) > 21 ? this.road(s) + 3.4 : Math.max(this.width(s), this.road(s) + 1.8); } // without houses, just a pavement

  // Houses around a spot. What is close gets unpacked, a part of the city at a time.
  around(x        , y        , reach        ) {
    const out = [];
    for (let i = Math.floor((x - reach) / CELL); i <= (x + reach) / CELL; i++) for (let j = Math.floor((y - reach) / CELL); j <= (y + reach) / CELL; j++) out.push(this.cell(i, j));
    return out;
  }

  cell(i        , j        ) {
    const key = `${i},${j}`;
    if (this.open.has(key)) return this.open.get(key);
    const block = this.blocks.get(`${Math.floor(i / BLOCK)}_${Math.floor(j / BLOCK)}`);
    if (!block) return [];
    if (this.open.size >= OPEN) this.open.delete(this.open.keys().next().value); // the oldest
    const list = this.unpack(block[key], i * CELL, j * CELL);
    this.open.set(key, list);
    return list;
  }

  unpack(text        , ox, oy) {
    const list = [];
    if (!text) return list;
    const raw = atob(text);
    const u8 = (k        ) => raw.charCodeAt(k);
    const i16 = (k        ) => ((u8(k) | (u8(k + 1) << 8)) << 16) >> 16;
    for (let k = 0; k < raw.length; ) {
      const n = u8(k);
      const [tall, roof] = [u8(k + 1) / 1.5, u8(k + 2)];
      k += 3;
      const pts = [];
      for (let m = 0; m < n; m++, k += 4) pts.push([ox + i16(k) / 10, oy + i16(k + 2) / 10]);
      list.push({ pts, tall, roof });
    }
    return list;
  }
}

// ---- Landmarks ----

const pale = (c) => mix(c, '#ffffff', 0.16);

function face(faces, fill        , pts         , over = 0) { // `over`: metres it stands out from the face it lies on
  // Newell's normal
  let [a, b, c] = [0, 0, 0];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += (p[1] - q[1]) * (p[2] + q[2]); b += (p[2] - q[2]) * (p[0] + q[0]); c += (p[0] - q[0]) * (p[1] + q[1]); });
  const l = Math.hypot(a, b, c);
  if (l < 0.02) return;
  const n = [a / l, b / l, c / l];
  const flat = Math.hypot(n[0], n[1]);
  const tone = flat > 0.05 ? light(fill, n[0] / flat, n[1] / flat) : fill;
  faces.push({ pts, n, fill: n[2] > 0.3 ? mix(tone, '#ffffff', 0.22 * n[2]) : tone, over, mid: pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length, s[2] + p[2] / pts.length], [0, 0, 0]) });
}

// Rings go clockwise as seen on the map (y points south), so that normals point outwards.
function wind(ring) {
  let a = 0;
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; });
  return a > 0 ? ring : [...ring].reverse();
}
function prism(faces, ring, z0        , z1        , wall, roof         ) {
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; face(faces, wall, [[...p, z0], [...q, z0], [...q, z1], [...p, z1]]); });
  if (roof) face(faces, roof, ring.map((p) => [...p, z1]));
}
const circle = (r, n = 12, x = 0, y = 0, turn = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 2 * Math.PI + turn) * r, y + Math.sin((i / n) * 2 * Math.PI + turn) * r]);
// Stacked rings: [height, radius, colour of the band above]
function lathe(faces, rows, n = 12, x = 0, y = 0, turn = 0) {
  for (let k = 1; k < rows.length; k++) {
    const [[z0, r0, fill], [z1, r1]] = [rows[k - 1], rows[k]];
    const [a, b] = [circle(r0, n, x, y, turn), circle(r1, n, x, y, turn)];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(faces, fill, [[...a[i], z0], [...a[j], z0], ...(r1 ? [[...b[j], z1], [...b[i], z1]] : [[x, y, z1]])]); }
  }
  const [z, r, fill] = rows.at(-1);
  if (r) face(faces, fill ?? rows.at(-2)[2], circle(r, n, x, y, turn).map((p) => [...p, z]));
}

// Walls and roof
const [WALL, BRICK, GOLD, COPPER, SLATE] = ['#ffffff', '#ff4326', '#ffe019', '#00c78b', '#2b3bff'];
const COAT = {
  michel: [BRICK, COPPER], townhall: ['#f2f4f8', COPPER], sacre: [WALL, '#eef1f6'], notredame: ['#f2f4f8', SLATE], arc: [GOLD, '#ffc400'], dome: ['#f2f4f8', GOLD],
  pantheon: ['#f2f4f8', SLATE], opera: [GOLD, COPPER], madeleine: ['#f2f4f8', SLATE], vincent: ['#f2f4f8', SLATE], montparnasse: ['#4a4d74', '#33355a'],
  gate: [GOLD, '#ffc400'], victory: ['#ff8a1f', GOLD], cathedral: ['#e3e8f0', COPPER], reichstag: ['#e3e8f0', '#8ee3ff'], redhall: [BRICK, '#d6331a'], palace: [GOLD, COPPER],
  central: [BRICK, SLATE], rijks: [BRICK, SLATE], westertoren: ['#ff6a52', SLATE], royal: ['#f2f4f8', COPPER], oudekerk: ['#ff8a1f', SLATE],
  zuiderkerk: ['#ff8a1f', SLATE], munttoren: ['#ff6db3', SLATE], montelbaan: [BRICK, SLATE],
};

// A landmark from its mapped parts
function solid(kind, { x, y, tall, parts }     ) {
  const faces = [];
  const [wallTone, roofTone] = COAT[kind];
  for (const [flat, z0, z1, shape, rise, wall, roof] of parts) {
    const ring = wind(Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]));
    if (ring.length < 3) continue;
    const [cx, cy] = [0, 1].map((k) => ring.reduce((s, p) => s + p[k], 0) / ring.length);
    const r = Math.max(...ring.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
    const w = wall ? mix(pale(wall), wallTone, 0.86) : wallTone;
    const t = roof ? mix(pale(roof), roofTone, 0.88) : roofTone;
    if (shape === 'dome' || shape === 'onion') {
      const up = Math.min(z1 - z0, rise ?? Math.min(r * 1.1, z1 - z0));
      const eave = z1 - up;
      if (eave > z0 + 0.1) prism(faces, ring, z0, eave, w);
      let last = ring;
      let z = eave;
      for (const a of [26, 50, 72, 90]) {
        const [k, h] = [shape === 'onion' && a === 26 ? 1.08 : Math.cos(a * D), eave + Math.sin(a * D) * up];
        const next = ring.map(([u, v]) => [cx + (u - cx) * k, cy + (v - cy) * k]);
        last.forEach((p, i) => { const j = (i + 1) % last.length; face(faces, t, a === 90 ? [[...p, z], [...last[j], z], [cx, cy, h]] : [[...p, z], [...last[j], z], [...next[j], h], [...next[i], h]]); });
        [last, z] = [next, h];
      }
    } else if (shape === 'pyramidal') {
      const eave = Math.max(z0, z1 - (rise ?? Math.min(z1 - z0, r * 1.4)));
      if (eave > z0 + 0.1) prism(faces, ring, z0, eave, w);
      ring.forEach((p, i) => face(faces, t, [[...p, eave], [...ring[(i + 1) % ring.length], eave], [cx, cy, z1]]));
    } else if (['gabled', 'hipped', 'round', 'mansard', 'gambrel', 'saltbox'].includes(shape)) {
      // The roof stands on the narrowest box around the walls.
      const box = around(ring);
      const wide = Math.hypot(box[1][0] - box[2][0], box[1][1] - box[2][1]);
      const eave = Math.max(z0, z1 - (rise ?? Math.min((z1 - z0) * 0.4, wide * 0.5)));
      prism(faces, ring, z0, eave, w);
      const half = (p, q, k = 0.5) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      let [m, n] = [half(box[0], box[3]), half(box[1], box[2])];
      if (shape !== 'gabled') { const long = Math.hypot(m[0] - n[0], m[1] - n[1]); const k = Math.min(0.48, wide / 2 / long); [m, n] = [half(m, n, k), half(n, m, k)]; }
      const e = box.map((p) => [...p, eave]);
      face(faces, t, [e[0], e[1], [...n, z1], [...m, z1]]);
      face(faces, t, [e[2], e[3], [...m, z1], [...n, z1]]);
      const end = shape === 'gabled' ? w : t;
      face(faces, end, [e[1], e[2], [...n, z1]]);
      face(faces, end, [e[3], e[0], [...m, z1]]);
    } else prism(faces, ring, z0, z1, w, t);
  }
  return { kind, x, y, tall, faces };
}

function around(ring) { // the smallest box, with its long side first
  let best = null;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 0.5) return;
    const [u, v] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const [a, b] = [ring.map((r) => r[0] * u + r[1] * v), ring.map((r) => -r[0] * v + r[1] * u)];
    const [a0, a1, b0, b1] = [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)];
    const size = (a1 - a0) * (b1 - b0);
    if (best && size >= best.size) return;
    const at = (s, t) => [s * u - t * v, s * v + t * u];
    best = { size, box: a1 - a0 > b1 - b0 ? [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)] : [at(a1, b0), at(a1, b1), at(a0, b1), at(a0, b0)] };
  });
  return wind(best.box);
}

// Those whose shape the map data doesn't have, built by hand to their real sizes
const place = (city      , lon        , lat        ) => { const [x, y] = city.spot(lon, lat); return { x, y }; };
const [GREY, DARK, WHITE, RED] = ['#e3e8f0', '#4a4d74', '#ffffff', '#ff4326'];
const mast = (z        , top, r) => { const rows = []; const n = 6; for (let i = 0; i <= n; i++) rows.push([z + ((top - z) * i) / n, r * (1 - (i / n) * 0.6), i % 2 ? WHITE : RED]); return rows; };

const MADE = {
  hamburg: (city) => [tower(city), philharmonic(city)],
  paris: (city) => [eiffel(city), obelisk(city)],
  berlin: (city) => [alex(city)],
  amsterdam: (city) => [mill(city)],
};
function mill(city      ) { // De Gooyer, 27 m to the cap, sails of 26 m across
  const faces = [];
  lathe(faces, [[0, 6.5, '#ff4326'], [8, 6.2, '#ff4326'], [8.4, 9, '#ffffff'], [9.2, 9, '#00a875'], [9.3, 5.6, '#00a875'], [23, 3.2, '#ffffff'], [25, 3.4, '#2b3bff'], [27.5, 0, '#2b3bff']], 8, 0, 0, Math.PI / 8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 2 * Math.PI + 0.5;
    const at = (out, side        ) => [Math.cos(a) * out - Math.sin(a) * side, 5.2, 24 + Math.sin(a) * out + Math.cos(a) * side];
    face(faces, '#12111c', [at(0, -0.4), at(13, -0.4), at(13, 0.4), at(0, 0.4)], 0.2);
    face(faces, '#ffe019', [at(3, 0.4), at(13, 0.4), at(13, 2.6), at(3, 2.6)], 0.2);
  }
  return { kind: 'mill', ...place(city, 4.92636, 52.36668), tall: 37, faces };
}
function tower(city      ) { // Heinrich-Hertz-Turm, 279 m
  const faces = [];
  lathe(faces, [[0, 8.2, GREY], [30, 6.4, GREY], [90, 5, GREY], [124, 4.4, GREY], [125, 12, GREY], [128, 20.5, DARK], [131.5, 20.5, GREY], [133, 19, GREY], [135, 6, GREY], [147, 5, GREY], [148, 14, DARK], [150, 14, GREY], [151, 5, GREY], [160, 4.6, GREY], [161, 10.5, DARK], [162.5, 10.5, GREY], [163.5, 4.4, GREY], [174, 4, GREY], [175, 8.5, DARK], [176.5, 8.5, GREY], [177.5, 3.8, GREY], [204, 3.2, GREY]], 14);
  lathe(faces, mast(204, 279.2, 2), 6);
  return { kind: 'tvhamburg', ...place(city, 9.97585, 53.56305), tall: 279, faces };
}
function alex(city      ) { // Berliner Fernsehturm, 368 m
  const faces = [];
  lathe(faces, [[0, 16, GREY], [14, 10, GREY], [40, 7.6, GREY], [120, 6, GREY], [199, 4.6, GREY]], 14);
  const ball = [];
  for (let a = -80; a <= 90; a += 17) ball.push([216 + Math.sin(a * D) * 16, Math.cos(a * D) * 16, a > -14 && a < 12 ? '#12111c' : a > 0 ? '#8ee3ff' : '#6fc4e6']);
  lathe(faces, ball, 16);
  lathe(faces, [[231, 5, GREY], [250, 4, GREY]], 8);
  lathe(faces, mast(250, 368, 2.6), 6);
  return { kind: 'tvberlin', ...place(city, 13.4094, 52.5208), tall: 368, faces };
}
function philharmonic(city      ) { // Elbphilharmonie: a glass wave, up to 110 m, on a brick warehouse
  const faces = [];
  const outline = wind([[3295, 10946.7], [3187.7, 10954.9], [3189.1, 10975.9], [3301.6, 11029.5]]);
  const [x, y] = [0, 1].map((k) => outline.reduce((s, p) => s + p[k], 0) / 4);
  const ring = outline.map((p) => [p[0] - x, p[1] - y]);
  prism(faces, ring, 0, 37, '#ff4326');
  const [west, east] = [Math.min(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[0]))];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 4];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.ceil(len / 5);
    const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const crest = (t) => { const [u] = at(t); const k = (u - west) / (east - west); return 79 + 19 * (1 - k) ** 1.7 + 11 * Math.abs(Math.cos((t * len) / 34 * Math.PI)) ** 1.6 * (1.15 - k * 0.6); };
    for (let k = 0; k < n; k++) {
      const [a, b] = [k / n, (k + 1) / n];
      for (let z = 7; z < 34; z += 9) if (k % 2 === 0) { const [s, e] = [at(a + 0.2 / n), at(b - 0.1 / n)]; face(faces, '#8f1d10', [[...s, z], [...e, z], [...e, z + 3.4], [...s, z + 3.4]], 0.15); }
      face(faces, k % 2 ? '#8ee3ff' : '#c4f1ff', [[...at(a), 40.5], [...at(b), 40.5], [...at(b), crest(b)], [...at(a), crest(a)]]);
    }
    face(faces, '#12111c', [[...p, 37], [...q, 37], [...q, 40.5], [...p, 40.5]]); // the plaza, a gap all around
  });
  return { kind: 'elphi', ...place(city, 9.98409, 53.54135), tall: 110, faces, sort: 'made' };
}
function eiffel(city      ) { // 330 m, its sides face north-west, north-east, south-east and south-west
  const faces = [];
  const [IRON, SHADE] = ['#2b3bff', '#ffe019'];
  const turn = ([x, y]) => [(x - y) * Math.SQRT1_2, (x + y) * Math.SQRT1_2];
  // height, half the width outside, width of a leg
  const rows = [[0, 62.5, 25], [28, 46.5, 21], [57, 35.5, 17], [86, 26.5, 13], [115, 20, 11]];
  for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (let k = 1; k < rows.length; k++) {
    const leg = ([, w, t]       ) => wind([[w, w], [w - t, w], [w - t, w - t], [w, w - t]].map(([a, b]) => [a * sx, b * sy])).map(turn);
    const [a, b] = [leg(rows[k - 1]), leg(rows[k])];
    const [z0, z1] = [rows[k - 1][0], rows[k][0]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face(faces, k % 2 ? IRON : '#2331e0', [[...a[i], z0], [...a[j], z0], [...b[j], z1], [...b[i], z1]]);
      // Open ironwork: light shows through between the bars.
      const p = (s, t) => { const lo = [0, 1].map((m) => a[i][m] + (a[j][m] - a[i][m]) * s); const hi = [0, 1].map((m) => b[i][m] + (b[j][m] - b[i][m]) * s); return [lo[0] + (hi[0] - lo[0]) * t, lo[1] + (hi[1] - lo[1]) * t, z0 + (z1 - z0) * t]; };
      for (const [t0, t1] of [[0.06, 0.46], [0.54, 0.94]]) for (const q of [[[0.16, t0], [0.84, t0], [0.5, (t0 + t1) / 2 - 0.02]], [[0.84, t1], [0.16, t1], [0.5, (t0 + t1) / 2 + 0.02]]]) face(faces, '#aeb6ff', q.map(([s, t]) => p(s, t)), 0.3);
    }
  }
  const square = (w) => wind([[w, w], [-w, w], [-w, -w], [w, -w]]).map(turn);
  const body = [[115, 20], [150, 13], [200, 8.4], [276, 5]];
  for (let k = 1; k < body.length; k++) { const [a, b] = [square(body[k - 1][1]), square(body[k][1])]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(faces, IRON, [[...a[i], body[k - 1][0]], [...a[j], body[k - 1][0]], [...b[j], body[k][0]], [...b[i], body[k][0]]]); } }
  prism(faces, square(37.5), 55, 62, SHADE, IRON);
  prism(faces, square(22), 113, 118.5, SHADE, IRON);
  prism(faces, square(8.5), 274, 281, SHADE, IRON);
  lathe(faces, [[281, 5, IRON], [294, 3, IRON], [300, 1.6, IRON], [330, 0.6, IRON]], 6);
  // The arches under the first floor
  for (let i = 0; i < 4; i++) {
    const [p, q] = [square(44)[i], square(44)[(i + 1) % 4]];
    const at = (t, z        ) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z];
    for (let k = 0; k < 10; k++) { const f = (t) => 14 + 38 * Math.sin(t * Math.PI); const [a, b] = [0.13 + k * 0.074, 0.13 + (k + 1) * 0.074]; const g = (t) => f((t - 0.13) / 0.74); face(faces, SHADE, [at(a, g(a)), at(b, g(b)), at(b, g(b) + 4), at(a, g(a) + 4)]); }
  }
  return { kind: 'eiffel', ...place(city, 2.2945, 48.85826), tall: 330, faces, sort: 'made' };
}
function obelisk(city      ) { // Place de la Concorde, 23 m with its base
  const faces = [];
  lathe(faces, [[0, 2.6, '#e8d3b8'], [4, 2.2, '#e8d3b8'], [4.1, 1.5, '#e3b48f'], [21, 1.1, '#eebc4a'], [23, 0, '#eebc4a']], 4, 0, 0, Math.PI / 4);
  return { kind: 'obelisk', ...place(city, 2.32111, 48.86548), tall: 23, faces };
}

// ---- Drawing ----

// Paint a landmark. `put` turns metres (x, y, z around its foot) into [screen x, screen y, depth]; `eye` is where one looks from.
function paintModel(c, m, put, eye, tone, windows = 0) {
  const seen        = [];
  for (const f of m.faces) {
    const [p] = f.pts;
    if ((eye[0] - p[0]) * f.n[0] + (eye[1] - p[1]) * f.n[1] + (eye[2] - p[2]) * f.n[2] <= 0) continue;
    seen.push([f, Math.hypot(f.mid[0] - eye[0], f.mid[1] - eye[1], (f.mid[2] - eye[2]) * 0.6)]);
  }
  seen.sort((a, b) => b[1] - a[1]);
  for (const [f] of seen) {
    const q = f.pts.map(put);
    if (q.some((v) => v[2] < 0.5)) continue;
    c.beginPath();
    for (let i = 0; i < q.length; i++) (i ? c.lineTo : c.moveTo).call(c, q[i][0], q[i][1]);
    c.closePath();
    c.fillStyle = c.strokeStyle = tone(f.fill);
    c.fill();
    if (windows && f.pts.length === 4 && f.n[2] < 0.1 && f.wide === undefined) f.wide = Math.hypot(f.pts[1][0] - f.pts[0][0], f.pts[1][1] - f.pts[0][1]);
    if (windows && f.wide > 7 && m.sort !== 'made') rows(c, f, put, tone);
  }
}
// Tall arched-looking windows on the plain walls of a landmark
function rows(c, f, put, tone) {
  const [a, b, , d] = f.pts;
  const tall = d[2] - a[2];
  if (tall < 5) return;
  const n = Math.floor(f.wide / 5);
  const k = Math.max(1, Math.min(3, Math.floor(tall / 13)));
  c.beginPath();
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const at = (t, z        ) => put([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (tall / k) * (j + z)]);
    const [t, u] = [(i + 0.34) / n, (i + 0.66) / n];
    [at(t, 0.24), at(u, 0.24), at(u, 0.7), at((t + u) / 2, 0.79), at(t, 0.7)].forEach((p, s) => (s ? c.lineTo : c.moveTo).call(c, p[0], p[1]));
    c.closePath();
  }
  c.fillStyle = tone(mix(f.fill, '#5d5a8c', 0.42));
  c.fill();
}

// A landmark for the map, kept as a picture until it is needed in another size
export function modelSprite(m, angle        , tilt, tall        ) {
  const old = m.pic;
  if (old && tall < old.tall * 1.3 && tall > old.tall * 0.45) return old;
  const k = tall / m.tall; // pixels per metre
  const wide = Math.max(...m.faces.flatMap((f) => f.pts.map((p) => Math.hypot(p[0], p[1])))) + 2;
  const [w, h] = [Math.ceil(wide * k * 2) + 6, Math.ceil(tall + wide * tilt * k * 2) + 8];
  const canvas = old?.canvas ?? blank(1, 1);
  [canvas.width, canvas.height] = [w * 2, h * 2];
  const c = canvas.getContext('2d');
  c.setTransform(2, 0, 0, 2, 0, 0);
  const [s, o] = [Math.sin(angle), Math.cos(angle)]; // looking along `angle`
  const foot = h - 4 - wide * tilt * k;
  const put = ([x, y, z]) => [w / 2 + (-x * s + y * o) * k, foot - z * k - (x * o + y * s) * tilt * k, 1e3];
  paintModel(c, m, put, [-o * 1e5, -s * 1e5, tilt * 1e5], (f) => f, 1);
  // An ink edge, so that a pale one stands out from the pale map
  const shape = blank(w * 2, h * 2);
  const g = shape.getContext('2d');
  g.drawImage(canvas, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#12111c';
  g.fillRect(0, 0, w * 2, h * 2);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'destination-over';
  for (let i = 0; i < 8; i++) c.drawImage(shape, Math.cos((i * Math.PI) / 4) * 2.6, Math.sin((i * Math.PI) / 4) * 2.6);
  return (m.pic = { canvas, tall, w, h, foot });
}
