// The Sternfahrt: groups on their way into the city, the riders behind the bike, and what the signs at the corners say.
// The rules are in `star` in src/levels.ts, and in `pass` and `join` in src/ride.ts.
import { BODY } from './draw.js';
import { foresee, minute, you } from './foresee.js';
import { canvas } from './props.js';
import { C, rand } from './scenery.js';
import { plate } from './sights.js';
                                      
                                      
                                        
                                      
                                        

const COATS = ['#ff4326', '#ffe019', '#2b3bff', '#00c78b', '#ffffff', '#ff6db3', '#ff8a1f', '#8ee3ff'];
const ABREAST = 3;
const CLOSER = 0.75; // seconds until riders who join are all in line

// One rider from above, looking to the right
const pictures = [];
const rider = (n        ) => (pictures[n] ??= canvas(66, 42, (g) => {
  g.scale(3, 3);
  g.translate(11, 7);
  g.lineCap = 'round';
  const line = (colour        , wide        , ...pts) => { g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); for (const p of pts) g.lineTo(...p); g.stroke(); };
  const oval = (colour        , x        , y        , a, b) => { g.fillStyle = colour; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  line('#ffffff', 3.6, [-8, 0], [8, 0]);
  oval('#ffffff', -0.5, 0, 5, 5.4);
  line(C.ink, 1.7, [-8, 0], [8, 0]);
  line(C.ink, 1.3, [4, -3.6], [4.6, 0], [4, 3.6]);
  oval(C.ink, -0.8, 0, 4.4, 4.6);
  oval(COATS[n], -0.8, 0, 3.5, 3.8);
  oval('#ffffff', 1, 0, 2.1, 1.9);
  oval(C.ink, 1, 0, 1, 0.8);
}));

// Riders in rows behind a head. `at` gives the spot some metres behind it: { x, y, angle }, or null where nobody rides.
function pack(c     , view         , count, seed        , at) {
  const size = Math.max(7, Math.min(21, 40 * view.s)); // of one rider on the screen
  const row = (size * 0.95) / view.s;
  for (let i = 0; i < count; i++) {
    const n = seed + i * 1.7;
    const spot = at((Math.floor(i / ABREAST) + 1.25 + 0.35 * rand(n)) * row);
    if (!spot) continue;
    const off = ((i % ABREAST) - (ABREAST - 1) / 2) * size * 0.62 + (rand(n + 3) - 0.5) * size * 0.2;
    const [x, y] = [view.px(spot.x) - Math.sin(spot.angle) * off, view.py(spot.y) + Math.cos(spot.angle) * off];
    if (x < -20 || y < -20 || x > view.w + 20 || y > view.h + 20) continue;
    c.save();
    c.translate(x, y);
    c.rotate(spot.angle);
    c.drawImage(rider(Math.floor(rand(n + 7) * COATS.length)), -size * 0.6, -size * 0.38, size * 1.2, size * 0.76);
    c.restore();
  }
}

// A line through junctions: { x, y, angle } at `d` metres
function track(city      , nodes          ) {
  const pts = [];
  for (let i = 1; i < nodes.length; i++) {
    const street = city.link(nodes[i - 1], nodes[i]);
    pts.push(...(street.a === nodes[i - 1] ? street.pts : [...street.pts].reverse()).slice(i > 1 ? 1 : 0));
  }
  const at = [0];
  for (let k = 1; k < pts.length; k++) at.push(at[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  return { length: at.at(-1), spot(d) {
    if (d < 0 || d > at.at(-1)) return null;
    let [a, b] = [1, at.length - 1];
    while (a < b) { const m = (a + b) >> 1; if (at[m] < d) a = m + 1; else b = m; }
    const [p, q] = [pts[a - 1], pts[a]];
    const t = (d - at[a - 1]) / (at[a] - at[a - 1] || 1);
    return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, angle: Math.atan2(q[1] - p[1], q[0] - p[0]) };
  } };
}

// The way of each group: to its corner, and on to the goal. Found once, one group in a picture, as each takes a moment.
const tracks = new WeakMap(); // the city's groups -> junction -> { track, corner }, `corner` in metres along it
function tracksOf(city      ) {
  if (!tracks.has(city.groups)) tracks.set(city.groups, new Map          ());
  const known = tracks.get(city.groups);
  const [n, group] = [...city.groups].find(([m]) => !known.has(m)) ?? [];
  if (group) {
    const from = city.junction(...(city.spot(...(group.origin                    ))                    ));
    const there = [from, ...city.way(from, n)];
    known.set(n, { track: track(city, [...there, ...city.way(n, city.goal)]), corner: city.along(there) });
  }
  return known;
}

// The groups that ride on their own. They come, wait at their corner and roll on.
export function drawGroups(c     , view         , city      , ride      ) {
  const { clock } = ride;
  let seed = 0;
  for (const [n, { track: line, corner }] of tracksOf(city)) {
    seed += 100;
    if (ride.joined.has(n)) continue;
    const { size, until, speed } = city.groups.get(n);
    // Its sign is on the corner, so the group stands a little behind it, and from far away there is only the sign.
    if (clock <= until && view.s < 0.1) continue;
    const head = clock <= until ? Math.max(0, corner - 24 / view.s) : corner + (clock - until) * speed;
    if (head > line.length + 200) continue;
    pack(c, view, size, seed, (back) => line.spot(head < corner && head - back < 0 ? -1 : head - back));
  }
}

// Everyone who rides with the player, behind the bike
export function drawCrew(c     , view         , city      , ride      , route       , spot, time        ) {
  const count = ride.crew - 1;
  if (!(view.crew <= count)) view.crew = count; // a new ride
  view.crew = Math.min(count, view.crew + ((time - (view.crewAt ?? time)) * 30) / CLOSER);
  view.crewAt = time;
  const { d } = spot;
  const first = route.legs.length ? route.point(0) : null;
  const [p, q] = city.best.map((n) => city.nodes[n]);
  const angle = first ? first.angle : Math.atan2(q[1] - p[1], q[0] - p[0]);
  pack(c, view, Math.floor(view.crew), 7, (back) => {
    if (first && d - back >= 0) return route.point(d - back);
    const off = back - (first ? d : 0); // behind the start
    return { x: p[0] - Math.cos(angle) * off, y: p[1] - Math.sin(angle) * off, angle };
  });
}

// What a sign says (from far away, on small screens, without the name), and whether it is bad news
function words({ name, until }, clock        , moving, mine, short) {
  if (moving) return clock <= until ? [`${name} leaves in ${Math.ceil((until - clock) / 60)} min`] : [`${name} has left`, true];
  const span = `${short ? '' : `${name} `}till ${minute(until)}`;
  if (mine === undefined) return [short ? `${minute(until)} min` : `${span} min`];
  return [`${span}, ${you(mine, until)}`, mine > until];
}

// A big group has a big sign.
const around = ({ size }) => (size > 5 ? 19 : 14);

// The corners where groups wait, with how many they are. Adds to `view.sights` what can be tapped.
export function drawCorners(c     , view         , city      , route       , ride      ) {
  const started = ride.clock > 0;
  const { times, free } = !started && route.legs.length ? foresee(route, ride.bike) : { times: new Map          () };
  const enough = free > 0 ? route.legs[free - 1]?.to : undefined; // where the way that is drawn reaches a critical mass
  const list = [...city.groups].map(([n, group]) => ({ n, group, on: route.nodes.includes(n), x: view.px(city.nodes[n][0]), y: view.py(city.nodes[n][1]) }));
  list.sort((a, b) => (b.on       ) - (a.on       )); // those on the way get their label first
  const seen = list.filter(({ x, y }) => x > -90 && y > -50 && x < view.w + 90 && y < view.h + 50);
  for (const { group, x, y } of seen) { const r = around(group); view.taken.push([x - r, y - r, x + r, y + r]); }
  const labels = []; // over all signs
  for (const { n, group, on, x, y } of seen) {
    const there = ride.joined.has(n);
    const r = around(group);
    if (ride.mode === 'done' && !there) continue;
    const [label, bad] = there ? [group.name] : words(group, ride.clock, started, times.get(n), view.s < 0.042);
    const colour = there || n === enough ? '#008f64' : bad && (on || started) ? C.red : on ? C.route : C.ink;
    const ink = there || bad || n === enough ? '#ffffff' : on ? C.onRoute : '#ffffff';
    view.sights.push({ what: n, x, y });
    c.save();
    if (bad && started) c.globalAlpha = 0.55;
    c.fillStyle = C.line;
    c.beginPath(); c.arc(x, y, r + 2.5, 0, 7); c.fill();
    c.fillStyle = colour;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = ink;
    c.font = `700 ${r > 16 ? 18 : 14}px ${BODY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`+${group.size}`, x - 1, y + 1);
    c.restore();
    labels.push([label, x, y + r + 13, colour, ink, !on && view.s < 0.042]); // on a small screen only where there is room, the others show when zoomed in
  }
  for (const label of labels) plate(c, view, ...(label                                  ));
}
