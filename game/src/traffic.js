// A few cars near the middle of the picture. They are only there to look at: how much a jam slows the bike is in the
// rules of the level (src/levels.ts), and the coloured streets show it.
import { canvas } from './props.js';
import { rand } from './scenery.js';
                                      
                                      
                                        

const MOST = 60; // cars at once
const CLOSE = 0.28; // points per metre from which cars show
const PAINT = ['#ffffff', '#2b3bff', '#ff4326', '#ffe019', '#8ee3ff', '#c6d0db', '#00c78b'];
const FREE = { gap: 130, speed: 9 }; // metres between two cars, metres a second
const JAM = { 2: { gap: 60, speed: 4 }, 3: { gap: 30, speed: 1.8 } };
const SIDE = [0, 0, 3.2, 4.6]; // metres from the middle of the street, by its rank
const [W, H, K] = [96, 36, 3]; // of a picture, in points, and its sharpness

const pictures = new Map          ();
function picture(paint, night) {
  const key = `${paint}${night}`;
  if (!pictures.has(key)) pictures.set(key, canvas(W * K, H * K, (g) => {
    g.scale(K, K);
    g.translate(W / 2, H / 2);
    if (night) {
      const beam = g.createRadialGradient(4, 0, 0, 4, 0, 40);
      beam.addColorStop(0, 'rgba(255,244,205,.75)');
      beam.addColorStop(1, 'rgba(255,244,205,0)');
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(3, 0);
      g.arc(3, 0, 40, -0.3, 0.3);
      g.fill();
      const rear = g.createRadialGradient(-5, 0, 0, -5, 0, 9);
      rear.addColorStop(0, 'rgba(255,70,60,.75)');
      rear.addColorStop(1, 'rgba(255,70,60,0)');
      g.fillStyle = rear;
      g.fillRect(-14, -9, 14, 18);
    }
    const part = (fill        , ...box) => { g.fillStyle = fill; g.beginPath(); g.roundRect(...box); g.fill(); };
    part('rgba(18,17,28,.28)', -4.4, -1.6, 9.6, 5, 1.8);
    part(paint, -4.8, -2.4, 9.6, 4.8, 1.9);
    if (night) part('rgba(30,30,70,.4)', -4.8, -2.4, 9.6, 4.8, 1.9);
    const glass = night ? 'rgba(20,22,50,.8)' : 'rgba(46,52,84,.72)';
    part(glass, 0.6, -1.8, 1.9, 3.6, 0.7);
    part(glass, -3.4, -1.7, 1.2, 3.4, 0.5);
  }));
  return pictures.get(key);
}

export function drawCars(c     , view         , city      , time        ) {
  if (view.s < CLOSE || city.roam) return;
  const [x0, y0] = view.toWorld(-20, -20);
  const [x1, y1] = view.toWorld(view.w + 20, view.h + 20);
  const night = city.look === 'night';
  const cars = [];
  const empty = city.rules.calm?.streets;
  for (const s of busy(city, x0, y0, x1, y1)) {
    const { box, rank, length } = s;
    if (empty?.has(s.i) || box[2] < x0 || box[0] > x1 || box[3] < y0 || box[1] > y1) continue;
    const { gap, speed } = city.look === 'jam' && s.lane !== 'street' ? JAM[rank] : FREE;
    for (const way of [1, -1]) {
      const n = Math.floor(length / gap + rand(s.i * 1.7 + way));
      for (let i = 0; i < n; i++) {
        const d = ((i + 0.6 * rand(s.i + i * 3.1 + way)) * (length / n) + speed * time) % length;
        const at = spot(s, way > 0 ? d : length - d);
        const x = at.x - Math.sin(at.a) * SIDE[rank] * way;
        const y = at.y + Math.cos(at.a) * SIDE[rank] * way;
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        // It fades in and out at the ends of the street.
        cars.push({ x, y, a: way > 0 ? at.a : at.a + Math.PI, seen: Math.min(1, d / 10, (length - d) / 10), far: Math.hypot(x - view.cx, y - view.cy), paint: PAINT[Math.floor(rand(s.i * 5 + i * 3.3 + way) * PAINT.length)] });
      }
    }
  }
  cars.sort((a, b) => a.far - b.far);
  const edge = cars[MOST]?.far ?? Infinity;
  const k = Math.max(0.8, Math.min(1.4, view.s * 1.2));
  for (const { x, y, a, seen, far, paint } of cars.slice(0, MOST)) {
    c.save();
    c.globalAlpha = Math.max(0, seen * Math.min(1, (edge - far) / 40));
    c.translate(view.px(x), view.py(y));
    c.rotate(a);
    c.drawImage(picture(paint, night), (-W / 2) * k, (-H / 2) * k, W * k, H * k);
    c.restore();
  }
}

// The streets around that have cars. They are sorted into squares once for each map, by their middle.
const SQUARE = 800;
const found = new WeakMap();
function busy({ streets }, x0        , y0        , x1        , y1        ) {
  if (!found.has(streets)) {
    const squares = new Map          ();
    let long = 0; // half the length of the longest
    for (const s of streets) {
      if (s.rank < 2 || s.length < 30) continue;
      const key = Math.floor(s.middle[0] / SQUARE) + 1000 * Math.floor(s.middle[1] / SQUARE);
      squares.set(key, [...(squares.get(key) ?? []), s]);
      long = Math.max(long, s.length / 2);
    }
    found.set(streets, { squares, long });
  }
  const { squares, long } = found.get(streets);
  const out = [];
  for (let i = Math.floor((x0 - long) / SQUARE); i <= (x1 + long) / SQUARE; i++) {
    for (let j = Math.floor((y0 - long) / SQUARE); j <= (y1 + long) / SQUARE; j++) out.push(...(squares.get(i + 1000 * j) ?? []));
  }
  return out;
}

function spot({ pts, at }, d) {
  let k = 1;
  while (k < at.length - 1 && at[k] < d) k++;
  const [p, q] = [pts[k - 1], pts[k]];
  const t = (d - at[k - 1]) / (at[k] - at[k - 1] || 1);
  return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, a: Math.atan2(q[1] - p[1], q[0] - p[0]) };
}
