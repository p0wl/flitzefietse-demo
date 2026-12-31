// What happens on the frozen canals: people skate, the ice cracks and melts, and signs say how long it holds.
// The rules are in `freeze` in src/levels.ts, the ice itself is painted by src/winter.ts.
import { BODY, slant } from './draw.js';
import { C, WINTER, rand } from './scenery.js';
                                      
                                      
                                        
                                      
                                        

const SIGN = `700 13px ${BODY}`;
const LAST = 90; // seconds before the thaw in which the ice cracks
const COATS = ['#ef7d32', '#ef7d32', '#ff4326', '#2b3bff', '#2f7d6d', '#8f5bff', '#33313c'];
const FAR = 0.16; // points per metre below which the ice is a line, or nobody would find it
const MOST = 90; // skaters drawn at once

// A spot `d` metres along a street: [x, y, direction x, direction y]
function along({ pts, at }, d) {
  let k = 1;
  while (k < at.length - 1 && at[k] < d) k++;
  const [p, q] = [pts[k - 1], pts[k]];
  const long = at[k] - at[k - 1] || 1;
  const t = (d - at[k - 1]) / long;
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (q[0] - p[0]) / long, (q[1] - p[1]) / long];
}

const inView = (view         , { box: [x0, y0, x1, y1] }) => view.px(x1) > -20 && view.px(x0) < view.w + 20 && view.py(y1) > -20 && view.py(y0) < view.h + 20;

// Under the way: cracks, open water once a canal has thawed, and people skating
export function drawIce(c     , view         , city      , clock        , time        ) {
  let people = 0;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const [open, cracks, far, dots] = [new Path2D(), new Path2D(), new Path2D(), COATS.map(() => new Path2D())];
  const size = Math.max(1.5, Math.min(3.6, 3 * view.s));
  for (const { until, streets } of city.canals) {
    const left = until - clock;
    for (const street of streets) {
      if (!inView(view, street)) continue;
      // The bridges at both ends stay dry.
      const [from, to] = [Math.min(9, street.length / 4), street.length - Math.min(9, street.length / 4)];
      if (left <= 0) {
        for (let d = from; ; d = Math.min(to, d + 12)) {
          const [x, y] = along(street, d);
          (d === from ? open.moveTo : open.lineTo).call(open, view.px(x), view.py(y));
          if (d >= to) break;
        }
        continue;
      }
      if (view.s < FAR) street.pts.forEach(([x, y], i) => (i ? far.lineTo : far.moveTo).call(far, view.px(x), view.py(y)));
      if (left < LAST && view.s > 0.1) for (let d = from; d < to; d += 13) {
        const n = street.i * 3 + Math.round(d);
        if (rand(n) > 1.2 - left / LAST) continue;
        const [x, y, u, v] = along(street, d);
        const spot = (a, b) => [view.px(x + u * a - v * b), view.py(y + v * a + u * b)];
        cracks.moveTo(...(spot(-3, -8 + rand(n + 1) * 3)                    ));
        for (const b of [-3, 1, 5, 9]) cracks.lineTo(...(spot(rand(n + b) * 8 - 4, b)                    ));
      }
      if (left < LAST || view.s < 0.16) continue;
      for (let i = 0; i < street.length / 24 && people < MOST; i++) {
        const n = street.i * 7 + i * 1.9;
        const back = rand(n) < 0.5;
        const gone = (rand(n + 1) * street.length + time * (2.5 + rand(n + 2) * 2.5)) % street.length;
        const [x, y, u, v] = along(street, back ? street.length - gone : gone);
        const off = (back ? -1 : 1) * (2 + rand(n + 3) * 5) + Math.sin(time * 2.4 + n) * 0.9; // they swing from side to side
        const [px, py] = [view.px(x - v * off), view.py(y + u * off)];
        const group = dots[Math.floor(rand(n + 4) * COATS.length)];
        group.moveTo(px + size, py);
        group.arc(px, py, size, 0, 7);
        people++;
      }
    }
  }
  c.strokeStyle = '#ffffff';
  c.lineWidth = 7;
  c.stroke(far);
  c.strokeStyle = '#3cc6ee';
  c.lineWidth = 4;
  c.stroke(far);
  c.strokeStyle = WINTER.water;
  c.lineWidth = Math.max(3.5, 17 * view.s);
  c.lineCap = 'butt';
  c.stroke(open);
  c.strokeStyle = '#2b3bff';
  c.lineWidth = Math.max(0.9, 1.1 * view.s);
  c.stroke(cracks);
  dots.forEach((group, k) => { c.fillStyle = COATS[k]; c.fill(group); });
}

// How long each canal still holds: a sign beside it, on the side where it doesn't hide the next canal, with a line to the ice
const SIDES = { Prinsengracht: -1, Keizersgracht: 1, Boerenwetering: 1, Lijnbaansgracht: -1, Leidsegracht: -1, Reguliersgracht: 1, Brouwersgracht: 1 };
const ORDER = Object.keys(SIDES);
const place = ({ name }) => (ORDER.indexOf(name) + 99) % 99; // the small ones come last
// While the bike rides, only the canals still ahead on its way have one.
export function drawThaw(c     , view         , city      , clock        , route       , ride      , moving) {
  const ahead = moving && new Set(route.legs.slice(ride.now + 1).map((l) => l.street));
  for (const { name, until, streets, small } of [...city.canals].sort((a, b) => place(a) - place(b))) {
    if (!ahead && (small || name === 'Spiegelgracht') && view.s < 0.3) continue;
    if (ahead && !streets.some((s) => ahead.has(s))) continue;
    const spots = (ahead ? streets.filter((s) => ahead.has(s)) : streets).map(({ middle: [x, y] }) => [view.px(x), view.py(y)]).filter(([x, y]) => x > 10 && x < view.w - 10 && y > 110 && y < view.h - 60);
    const minutes = Math.ceil((until - clock) / 60);
    const text = minutes > 0 ? `${name} ${minutes} min` : `${name} melted`;
    c.font = SIGN;
    const wide = c.measureText(text).width + 16;
    const middle = (spots.length - 1) / 2;
    const hidden = ([x, y]) => !view.room([x - 4, y - 4, x + 4, y + 4]);
    const free = spots.map((spot, i) => [Math.abs(i - middle), spot]).sort((a, b) => (hidden(a[1])       ) - (hidden(b[1])       ) || a[0] - b[0]).flatMap(([, [x, y]]) => [1, -1].map((k) => {
      const side = k * (SIDES[name] ?? 1);
      const from = side > 0 ? x + 16 : x - 16 - wide;
      return { x, y, side, from };
    })).find(({ y, from }) => from > 4 && from + wide < view.w - 4 && view.room([from, y - 10, from + wide, y + 10]));
    if (!free) continue;
    const { x, y, side, from } = free;
    view.taken.push([from, y - 10, from + wide, y + 10]);
    const colour = minutes > 2 ? '#1b27c9' : C.red;
    c.strokeStyle = c.fillStyle = colour;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + side * 18, y);
    c.stroke();
    c.beginPath();
    c.arc(x, y, 4, 0, 7);
    c.fill();
    slant(c, from + 2, y - 10, wide - 4, 20);
    c.fill();
    c.fillStyle = C.line;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, from + wide / 2, y + 1);
  }
}
