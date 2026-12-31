// The new bike lanes of Paris: dots to ride over, which go one by one, and what is left to fetch on each lane. Also the lanes
// that are only announced. The rules are in `lanes` in src/levels.ts, and in `pass` in src/ride.ts.
import { C } from './scenery.js';
import { plate } from './sights.js';
                                              
                                      
                                        
                                      
                                        

const APART = 13; // pixels between two dots
const SOON = '#565b70';

function trace(c     , view         , { pts }) {
  pts.forEach(([x, y], i) => (i ? c.lineTo : c.moveTo).call(c, view.px(x), view.py(y)));
}
const seen = (view         , { box }) => view.px(box[2]) > -20 && view.py(box[3]) > -20 && view.px(box[0]) < view.w + 20 && view.py(box[1]) < view.h + 20;

// A spot `s` metres from the first end of a street
function spot({ pts, at }, s) {
  let k = 1;
  while (k < at.length - 1 && at[k] < s) k++;
  const t = (s - at[k - 1]) / (at[k] - at[k - 1] || 1);
  return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * t, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * t];
}

// Below the way: the new lanes as dark tracks, and dashes where one is announced
export function drawLanes(c, view         , city      ) {
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  for (const { streets } of city.soon) for (const s of streets) if (seen(view, s)) trace(c, view, s);
  c.setLineDash([2, 9]);
  c.strokeStyle = SOON;
  c.lineWidth = 4;
  c.stroke();
  c.setLineDash([]);
  c.beginPath();
  for (const { streets } of city.fresh) for (const s of streets) if (seen(view, s)) trace(c, view, s);
  for (const [colour, width] of [[C.line, 14], [C.ink, 11]]) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.stroke();
  }
}

// Above the way: the dots that are left. The bike eats those of the street it is on one after another.
export function drawDots(c, view         , city      , route       , ride      ) {
  const leg = ride.mode === 'ride' ? route.legs[ride.now] : null;
  const apart = 2 ** Math.round(Math.log2(APART / view.s)); // metres, in steps, so that they stay while the map moves
  const dots        = []; // [x, y, how big]
  for (const { streets, big } of city.fresh) for (const s of streets) {
    if (ride.got.has(`dots ${s.i}`) || !seen(view, s)) continue;
    const count = Math.max(1, Math.round(s.length / apart));
    const here = leg?.street === s ? ride.d - leg.start : 0;
    for (let i = 0; i < count; i++) {
      const at = ((i + 0.5) * s.length) / count;
      if (here > 0 && (leg.forward ? at : s.length - at) < here) continue;
      const [x, y] = spot(s, at).map((v, k) => (k ? view.py(v) : view.px(v)));
      dots.push([x, y, big ? 1.45 : 1]);
    }
  }
  for (const [colour, wide] of [[C.ink, 4.4], [C.glow, 2.8]]) { // the rim shows them on top of the way
    c.beginPath();
    for (const [x, y, size] of dots) {
      const r = (wide          ) * size;
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, 7);
    }
    c.fillStyle = colour;
    c.fill();
  }
}

// What is left on each lane, and when the announced ones come
export function drawLaneSigns(c     , view         , city      , ride      ) {
  for (const { streets } of city.fresh) {
    const left = streets.filter((s) => !ride.got.has(`dots ${s.i}`));
    const seconds = left.reduce((sum, s) => sum + city.dots.get(s.i), 0);
    if (!seconds) continue;
    const [x, y] = apartFrom(left, city.fresh.filter((f) => f.streets !== streets));
    if (inside(view, x, y)) plate(c, view, `−${seconds} s`, view.px(x), view.py(y) + 20, C.ink, C.glow, true);
  }
  for (const { streets } of city.soon) {
    const [x, y] = centre(streets);
    if (inside(view, x, y)) plate(c, view, 'From 2027', view.px(x), view.py(y), SOON, C.line, true);
  }
}
const inside = (view         , x        , y        ) => view.px(x) > 0 && view.py(y) > 60 && view.px(x) < view.w && view.py(y) < view.h - 40;

// The street in the middle of a list
function centre(streets          ) {
  const [x, y] = [0, 1].map((k) => streets.reduce((sum, s) => sum + s.middle[k], 0) / streets.length);
  return streets.reduce((a, b) => (Math.hypot(b.middle[0] - x, b.middle[1] - y) < Math.hypot(a.middle[0] - x, a.middle[1] - y) ? b : a)).middle;
}

// The street of a lane that lies furthest from the other lanes, so that everybody sees which one a sign means
function apartFrom(streets          , others) {
  const off = ({ middle: [x, y] }     ) => Math.min(700, ...others.flatMap((o) => o.streets).map(({ middle: [u, v] }) => Math.hypot(u - x, v - y)));
  const far = Math.max(...streets.map(off));
  return centre(streets.filter((s) => off(s) > far * 0.8));
}

// The seconds fetched so far on the lane of a street
export function eatenOn(city      , ride      , street        ) {
  const { streets } = city.fresh.find((f) => f.streets.includes(street));
  return streets.reduce((sum, s) => sum + (ride.got.get(`dots ${s.i}`)?.[1] ?? 0), 0);
}
