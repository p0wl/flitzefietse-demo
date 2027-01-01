// What moves through the city in the later levels of Berlin and Paris: a demo, a boat and the bridges that open for it,
// the gates of a field, and the Eiffel Tower. The rules are in src/levels.ts.
import { foresee, minute, you } from './foresee.js';
import { canvas } from './props.js';
import { C, rand } from './scenery.js';
import { boat, launch, plate } from './sights.js';
                                              
                                      
                                        
                                      
                                        

const COATS = ['#ff4326', '#ffe019', '#2b3bff', '#00c78b', '#ffffff', '#8f5bff', '#ff8a1f'];
const STEP = 7; // metres between two rows of people
const MOST = 420; // people drawn at once
const [FAR, SOON] = [20 * 60, 5 * 60]; // a bridge that opens later than this gets its sign that long before

const disc = (c     , x        , y        , r, colour        ) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const minutes = (seconds        ) => `${Math.max(1, Math.ceil(seconds / 60))} min`;

// A spot `d` metres along a line: { x, y, a }
function along({ pts, at }     , d) {
  let k = 1;
  while (k < at.length - 1 && at[k] < d) k++;
  const [p, q] = [pts[k - 1], pts[k]];
  const t = (d - at[k - 1]) / (at[k] - at[k - 1] || 1);
  return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, a: Math.atan2(q[1] - p[1], q[0] - p[0]) };
}

function stretch(c     , view         , line, from        , to        ) {
  const end = line.at.at(-1);
  [from, to] = [Math.max(0, from), Math.min(end, to)];
  c.beginPath();
  if (to <= from) return;
  const spots = [along(line, from), ...line.pts.filter((_, k) => line.at[k] > from && line.at[k] < to).map(([x, y]) => ({ x, y })), along(line, to)];
  spots.forEach(({ x, y }, i) => (i ? c.lineTo : c.moveTo).call(c, view.px(x), view.py(y)));
}

// Under the way of the bike
export function drawEvents(c     , view         , city      , clock        , time        ) {
  if (city.roam) return;
  if (city.meadow) {
    c.beginPath();
    for (const [x, y] of city.meadow) c.lineTo(view.px(x), view.py(y));
    c.closePath();
    c.fillStyle = 'rgba(74,166,132,.2)';
    c.fill();
  }
  if (city.asleep) sleepers(c, view, city, time);
  if (city.fenced.length) fences(c, view, city.fenced);
  if (city.quays) stands(c, view, city.quays, city.river);
  if (city.river) patrols(c, view, city.river, time);
  const { march } = city.rules;
  if (march) crowd(c, view, march, clock, time);
  for (const lap of city.race ?? []) crowd(c, view, lap, clock, time);
  for (const bridge of city.bridges ?? []) if (bridge.name) tube(c, view, bridge, clock); else if (!bridge.spot) crossing(c, view, bridge, clock);
}

// A tunnel below the water: its walls, dashed, and the road between them
function tube(c     , view         , { street: { pts }, until }, clock        ) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo : c.moveTo).call(c, view.px(x), view.py(y)));
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  const wide = Math.max(7, 24 * view.s);
  c.setLineDash([Math.max(5, 12 * view.s), Math.max(3, 6 * view.s)]);
  c.lineWidth = wide + 4;
  c.strokeStyle = C.ink;
  c.stroke();
  c.setLineDash([]);
  c.lineWidth = wide;
  c.strokeStyle = clock < until ? '#c9c5d6' : '#ffffff';
  c.stroke();
  for (const [x, y] of [pts[0], pts.at(-1)]) disc(c, view.px(x), view.py(y), wide / 2 + 2, C.ink);
}

// Streets whose lights are off tonight, and those lights, blinking yellow
function sleepers(c     , view         , city      , time        ) {
  c.beginPath();
  for (const { box, pts } of city.asleep) {
    if (view.px(box[2]) < 0 || view.py(box[3]) < 0 || view.px(box[0]) > view.w || view.py(box[1]) > view.h) continue;
    pts.forEach(([x, y], i) => (i ? c.lineTo : c.moveTo).call(c, view.px(x), view.py(y)));
  }
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = Math.max(7, 26 * view.s);
  c.strokeStyle = 'rgba(255,79,163,.3)';
  c.stroke();
  c.lineWidth = Math.max(2.5, 9 * view.s);
  c.strokeStyle = '#ff6db5';
  c.stroke();
  if (view.s < 0.16) return;
  const on = time % 1.2 < 0.6;
  for (const n of city.dark.keys()) {
    const [x, y] = [view.px(city.nodes[n][0]), view.py(city.nodes[n][1])];
    if (x < -9 || y < -9 || x > view.w + 9 || y > view.h + 9) continue;
    disc(c, x, y, 5, C.ink);
    disc(c, x, y, 3, on ? C.yellow : '#5b5230');
  }
}

// Where the way comes from a side street to a light that is off: a sign to give way
function yielding(c     , view         , city      , route       ) {
  for (const [i, { to, street, pass }] of route.legs.entries()) {
    if (!route.legs[i + 1] || pass || !city.yields(to, street)) continue;
    const [x, y] = [view.px(city.nodes[to][0]), view.py(city.nodes[to][1])];
    if (x < -9 || y < -9 || x > view.w + 9 || y > view.h + 9) continue;
    c.beginPath();
    c.moveTo(x - 7, y - 5);
    c.lineTo(x + 7, y - 5);
    c.lineTo(x, y + 7);
    c.closePath();
    c.fillStyle = C.line;
    c.fill();
    c.lineWidth = 2.5;
    c.lineJoin = 'round';
    c.strokeStyle = C.red;
    c.stroke();
  }
}

// Streets closed for the day, behind red and white barriers
function fences(c     , view         , streets          ) {
  c.beginPath();
  for (const { box, pts } of streets) {
    if (view.px(box[2]) < 0 || view.py(box[3]) < 0 || view.px(box[0]) > view.w || view.py(box[1]) > view.h) continue;
    pts.forEach(([x, y], i) => (i ? c.lineTo : c.moveTo).call(c, view.px(x), view.py(y)));
  }
  const wide = Math.max(2, 8 * view.s);
  const stripe = Math.max(3, 7 * view.s);
  c.lineCap = 'butt';
  c.lineWidth = wide + 1.5;
  c.strokeStyle = 'rgba(18,17,28,.45)';
  c.stroke();
  c.lineWidth = wide;
  c.strokeStyle = C.line;
  c.stroke();
  c.setLineDash([stripe, stripe]);
  c.strokeStyle = '#ff4326';
  c.stroke();
  c.setLineDash([]);
}

// Stands for a crowd that isn't there yet, along the quays
const rows = new WeakMap(); // the quays -> where they are: [x, y, angle]
let bench = null;
const stand = () => (bench ??= canvas(120, 72, (g) => {
  g.scale(3, 3);
  g.fillStyle = 'rgba(18,17,28,.25)';
  g.fillRect(3, 4, 36, 19);
  for (const [i, tone] of ['#8f5bff', '#a47bff', '#cdbbff', '#ffffff'].entries()) {
    g.fillStyle = tone;
    g.fillRect(1, 1 + i * 5, 36, 5);
  }
  g.fillStyle = 'rgba(18,17,28,.5)';
  for (let x = 4; x < 36; x += 4) for (let y = 2.5; y < 20; y += 5) g.fillRect(x, y, 1.6, 1.6);
}));
function stands(c     , view         , quays, river) {
  if (view.s < 0.3) return;
  if (!rows.has(quays)) rows.set(quays, quays.filter((s) => s.length > 60).flatMap((s) => Array.from({ length: Math.floor(s.length / 60) }, (_, i) => {
    const { x, y, a } = along(s, (i + 0.5) * 60);
    // The lowest row looks at the water.
    const [u, v] = river.pts.reduce((p, q) => (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(p[0] - x, p[1] - y) ? q : p));
    return [x, y, Math.cos(a) * (v - y) - Math.sin(a) * (u - x) > 0 ? a : a + Math.PI];
  })));
  for (const [x, y, a] of rows.get(quays)) {
    const [px, py] = [view.px(x), view.py(y)];
    if (px < -40 || py < -40 || px > view.w + 40 || py > view.h + 40) continue;
    c.save();
    c.translate(px, py);
    c.rotate(a);
    c.scale(view.s, view.s);
    c.drawImage(stand(), -20, -12, 40, 24);
    c.restore();
  }
}

// People on the open bridges, on their way over or just looking at the empty river
function visitors(c     , view         , bridges, time        ) {
  const size = Math.max(1.8, Math.min(4.4, 5 * view.s));
  const groups = COATS.map(() => new Path2D());
  for (const { streets } of bridges) for (const s of streets) {
    if (view.px(s.box[2]) < 0 || view.py(s.box[3]) < 0 || view.px(s.box[0]) > view.w || view.py(s.box[1]) > view.h) continue;
    const step = Math.max(5, 5 / view.s);
    for (let i = 0; i * step < s.length; i++) for (const side of [-1.6, -0.7, 0.7, 1.6]) {
      const n = s.i + i * 2.3 + side;
      const walk = rand(n) < 0.4 ? 0 : time * (rand(n + 1) < 0.5 ? 5 : -5);
      const { x, y, a } = along(s, (((i * step + walk) % s.length) + s.length) % s.length);
      const off = side * (5.5 + rand(n + 2) * 2) * Math.max(view.s, 0.7);
      const [u, v] = [view.px(x) - Math.sin(a) * off, view.py(y) + Math.cos(a) * off];
      const group = groups[Math.floor(rand(n * 3.7) * COATS.length)];
      group.moveTo(u + size, v);
      group.arc(u, v, size, 0, 7);
    }
  }
  groups.forEach((group, k) => { c.fillStyle = COATS[k]; c.fill(group); });
}

// Only the police are out on the water, up and down with a blue light.
const PATROL = ['#12111c', '#ffffff', '#c6d0db', '#2b3bff'];
function patrols(c     , view         , river, time        ) {
  const long = river.at.at(-1);
  for (const [i, share] of [0.1, 0.42, 0.72].entries()) {
    const d = (long * share * 2 + time * 14) % (2 * long);
    const there = d < long;
    const { x, y, a } = along(river, there ? d : 2 * long - d);
    const [px, py] = [view.px(x), view.py(y)];
    if (px < -40 || py < -40 || px > view.w + 40 || py > view.h + 40) continue;
    launch(c, view, px, py, there ? a : a + Math.PI, PATROL);
    if (Math.sin(time * 9 + i * 2) > 0) {
      disc(c, px, py, 7, 'rgba(70,130,255,.35)');
      disc(c, px, py, 2.6, '#4682ff');
    }
  }
}

function crowd(c     , view         , march, clock        , time        ) {
  const head = march.head + march.speed * clock;
  const tail = head - march.length;
  c.lineCap = c.lineJoin = 'round';
  // Where it is going
  stretch(c, view, march, head, Infinity);
  if (march.line) { // the painted line of a race
    c.lineWidth = Math.max(6, 16 * view.s);
    c.strokeStyle = 'rgba(43,107,255,.34)';
    c.stroke();
    c.lineWidth = Math.max(2.5, 2 * view.s);
    c.strokeStyle = march.line;
  } else {
    c.setLineDash([1, 10]);
    c.lineWidth = 4;
    c.strokeStyle = '#ff4326';
  }
  c.stroke();
  c.setLineDash([]);
  stretch(c, view, march, tail, head);
  c.lineWidth = Math.max(7, 22 * view.s);
  c.strokeStyle = 'rgba(217,105,90,.38)';
  c.stroke();
  if (!march.marks) people(c, view, march, clock, time);
}

// Everybody in it, three in a row, or racers with more room around them
function people(c     , view         , march, clock        , time        , room = 1) {
  const head = march.head + march.speed * clock;
  const tail = head - march.length;
  const size = Math.max(1.5, Math.min(4.2, 3.4 * view.s));
  const step = Math.max(STEP, 5 / view.s) * room;
  let drawn = 0;
  const groups = COATS.map(() => new Path2D()); // one shape for each colour is quicker to paint
  for (let i = Math.ceil(Math.max(0, tail) / step); i * step < head && drawn < MOST; i++) {
    const d = i * step;
    if (d > march.at.at(-1)) break;
    const { x, y, a } = along(march, d);
    const [px, py] = [view.px(x), view.py(y)];
    if (px < -20 || py < -20 || px > view.w + 20 || py > view.h + 20) continue;
    for (const side of [-1, 0, 1]) {
      const n = Math.round((d - head + march.speed * clock) / step) * 3 + side; // people keep their coats while they walk
      const off = (side + rand(n) * 0.7 - 0.35) * Math.max(size * 1.7, 5.5 * view.s);
      const bob = Math.sin(time * 5 + n) * size * 0.15;
      const [u, v] = [px - Math.sin(a) * off, py + Math.cos(a) * off + bob];
      const group = groups[Math.floor(rand(n * 3.7) * COATS.length)];
      group.moveTo(u + size, v);
      group.arc(u, v, size, 0, 7);
      drawn++;
    }
  }
  groups.forEach((group, k) => { c.fillStyle = COATS[k]; c.fill(group); });
}

// Two of the bridges in Paris are only open to bikes. They aren't part of the painted map, so they are drawn here.
function crossing(c     , view         , { street }, clock        ) {
  c.lineCap = 'butt';
  c.beginPath();
  street.pts.forEach(([x, y], i) => (i ? c.lineTo : c.moveTo).call(c, view.px(x), view.py(y)));
  c.lineWidth = Math.max(4, 9 * view.s);
  c.strokeStyle = '#12111c';
  c.stroke();
  c.lineWidth = Math.max(2.4, 6.4 * view.s);
  c.strokeStyle = C.line;
  c.stroke();
}

// Over it: signs, the boat, and the tower
export function drawNews(c     , view         , city      , clock        , time        , route       , ride      ) {
  if (city.roam) return;
  const drawing = !clock && route.legs.length > 0;
  const times = drawing && (city.bridges || city.gates || city.rules.march?.marks || city.rules.locks) ? foresee(route, ride.bike).times : new Map          (); // when the way as it is drawn gets there
  if (city.open && view.s > 0.2) visitors(c, view, city.open, time); // also in the way of the bike
  if (city.dark) yielding(c, view, city, route);
  const { march } = city.rules;
  if (march?.marks) people(c, view, march, clock, time, 2.5); // over the way, as they ride there
  if (march) {
    const { x, y } = along(march, Math.min(march.at.at(-1), march.head + march.speed * clock));
    banner(c, view.px(x), view.py(y), time);
    // From afar the name stands where the demo is heading, out of the way.
    const [u, v] = view.s > 0.15 || march.marks ? [x, y] : march.pts.at(-1);
    if (!march.marks || march.head + march.speed * clock > 0) plate(c, view, march.name ?? 'Demo', view.px(u), view.py(v) + 18, '#ff4326', '#ffffff', true);
    for (const { name, node, until } of march.marks ?? []) {
      const [px, py] = [view.px(city.nodes[node][0]), view.py(city.nodes[node][1])];
      if (px < -60 || py < -30 || px > view.w + 60 || py > view.h + 30 || clock > until) continue;
      disc(c, px, py, 7, C.line);
      disc(c, px, py, 5, march.line);
      const mine = drawing && route.legs.some((l) => l.to === node && march.spans.has(l.street.i)) ? times.get(node) : undefined;
      const words = clock ? `Racers in ${minutes(until - clock)}` : `${name}: racers ${minute(until)}${mine === undefined ? ' min' : ` min, ${you(mine, until)}`}`;
      plate(c, view, words, px, py + 21, mine > until ? C.red : mine === undefined ? C.ink : C.route, mine === undefined || mine > until ? C.line : C.onRoute, mine === undefined);
    }
  }
  if (city.boat) {
    const { pts, at, times, fleet = 1, behind = 0 } = city.boat;
    let k = 1;
    while (k < times.length - 1 && times[k] < clock) k++;
    const t = Math.max(0, Math.min(1, (clock - times[k - 1]) / (times[k] - times[k - 1])));
    const first = at[k - 1] + (at[k] - at[k - 1]) * t;
    for (let i = 0; i < fleet; i++) if (first - i * behind > 0 && first < at.at(-1)) boat(c, view, { pts, at }, first - i * behind, undefined, fleet > 1);
  }
  // The bridges on the way get their signs first. What is far ahead in time has none yet.
  const over = (street        ) => (drawing ? route.legs.find((l) => l.street === street) : null);
  const seen = [...city.bridges ?? []].sort((a, b) => (Boolean(over(b.street))       ) - (Boolean(over(a.street))       )).map((bridge) => {
    const [x, y] = bridge.spot ?? bridge.street.middle;
    return { ...bridge, px: view.px(x), py: view.py(y) };
  }).filter(({ street, from, px, py }) => (from <= FAR || from - clock <= SOON || over(street)) && px > -60 && py > -30 && px < view.w + 60 && py < view.h + 30);
  for (const { from, until, px, py } of seen) {
    const shut = clock >= from && clock < until;
    disc(c, px, py, 9, C.line);
    disc(c, px, py, 7, shut ? C.red : clock < from ? C.yellow : C.green);
    if (shut) {
      c.fillStyle = C.line;
      c.fillRect(px - 4, py - 1.5, 8, 3);
    }
  }
  for (const { street, from, until, px, py, name } of seen) { // over all dots
    const mine = times.get(over(street)?.from);
    if (name) {
      const opens = `${name} opens ${Math.ceil(until / 60)} min`;
      if (mine !== undefined) plate(c, view, `${opens}, ${you(mine)}`, px, py + 22, mine < until ? C.red : C.route, mine < until ? C.line : C.onRoute);
      else plate(c, view, clock >= until ? `${name} is open` : clock ? `${name} opens in ${minutes(until - clock)}` : opens, px, py + 22, clock >= until ? C.green : C.ink, C.line, Boolean(clock));
      continue;
    }
    if (mine !== undefined) {
      const wait = mine >= from && mine < until;
      plate(c, view, `Shut ${minute(from)} to ${Math.ceil(until / 60)} min, ${you(mine)}`, px, py + 22, wait ? C.red : C.route, wait ? C.line : C.onRoute);
    } else if (clock < until) plate(c, view, clock >= from ? `Shut, ${minutes(until - clock)}` : `Boat in ${minutes(from - clock)}`, px, py + 22, clock >= from ? C.red : C.ink, C.line, true);
  }
  for (const { name, spot: [x, y] } of city.open ?? []) {
    const [px, py] = [view.px(x), view.py(y)];
    if (px < -60 || py < -30 || px > view.w + 60 || py > view.h + 30) continue;
    if (view.s < 0.3) disc(c, px, py, 8, C.line);
    if (view.s < 0.3) disc(c, px, py, 6, C.green);
    plate(c, view, name, px, py + (view.s < 0.3 ? 21 : 44), C.green, C.line); // from close by, below the people
  }
  // Where a race lets bikes over it: how long the way as it is drawn has to wait there, and on the ride, when it opens
  const locks = [...city.rules.locks ?? []].map(([n, lock]) => ({ n, lock, px: view.px(city.nodes[n][0]), py: view.py(city.nodes[n][1]) })).filter(({ px, py }) => px > -60 && py > -30 && px < view.w + 60 && py < view.h + 30);
  const span = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  for (const { lock, px, py } of locks) {
    const open = clock && !city.waits(lock, clock);
    disc(c, px, py, 9, C.line);
    disc(c, px, py, 7, open ? C.green : clock ? C.red : C.yellow);
  }
  for (const { n, lock, px, py } of locks.sort((a, b) => times.has(b.n) - times.has(a.n))) {
    const mine = times.get(n);
    if (mine !== undefined) {
      const wait = city.waits(lock, mine);
      plate(c, view, wait ? `You wait ${span(wait)} min` : 'Open for you', px, py + 21, wait > 45 ? C.red : C.route, wait > 45 ? C.line : C.onRoute);
    } else if (clock && ride.mode !== 'done') plate(c, view, city.waits(lock, clock) ? `Opens in ${span(city.waits(lock, clock))}` : 'Open', px, py + 21, city.waits(lock, clock) ? C.ink : C.green, C.line, true);
  }
  if (city.gates) {
    const { exits, closed } = city.rules;
    const out = drawing ? route.legs.find((l, i) => exits.has(l.to) && closed.has(l.street.i) && route.legs[i + 1] && !closed.has(route.legs[i + 1].street.i))?.to : undefined; // the gate the way leaves by
    const signs = city.gates.some(({ node }) => node === out) || out === undefined ? city.gates : [...city.gates, { name: 'Gate', node: out }];
    for (const [n, until] of city.rules.exits) {
      const [x, y] = [view.px(city.nodes[n][0]), view.py(city.nodes[n][1])];
      disc(c, x, y, 6.5, C.line);
      disc(c, x, y, 4.5, clock < until ? C.green : C.red);
    }
    // The two on the far side say how long they stay open, on the field beside them.
    for (const [i, { name, node }] of signs.entries()) {
      const left = city.rules.exits.get(node) - clock;
      let [x, y] = [view.px(city.nodes[node][0]), view.py(city.nodes[node][1])];
      const off = x < -20 || y < 165 || x > view.w + 20 || y > view.h + 20;
      if (off && (view.s < 0.2 || left < -60)) continue;
      if (off) [x, y] = [Math.max(x < -20 ? 36 : 70, Math.min(view.w - 160, x)), Math.max(185 + 24 * i, Math.min(view.h - 265, y))]; // while riding, at the rim on its side
      const mine = node === out ? times.get(node) : undefined;
      if (mine !== undefined) {
        const late = mine > left;
        const words = `${name} open ${minute(left)} min, ${you(mine, left)}`;
        plate(c, view, words, x + 6 + words.length * 3.9, y, late ? C.red : C.route, late ? C.line : C.onRoute);
        continue;
      }
      plate(c, view, left > 120 ? `${name} open ${Math.floor(left / 60)} min` : left > 0 ? `${name} open ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} min` : `${name} closed`, x + 62, y, left > 120 ? C.ink : C.red, C.line);
    }
  }
  if (city.sparkle) tower(c, view, city, clock, time);
}

function banner(c     , x        , y        , time        ) {
  const sway = Math.sin(time * 2) * 1.5;
  c.strokeStyle = C.ink;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x - 13, y);
  c.lineTo(x - 13, y - 22);
  c.moveTo(x + 13, y);
  c.lineTo(x + 13, y - 22);
  c.stroke();
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(x - 14, y - 24);
  c.quadraticCurveTo(x, y - 24 + sway, x + 14, y - 24);
  c.lineTo(x + 14, y - 11);
  c.quadraticCurveTo(x, y - 11 + sway, x - 14, y - 11);
  c.fill();
  // A bike instead of words
  c.strokeStyle = '#ff4326';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(x - 5, y - 16, 2.8, 0, 7);
  c.moveTo(x + 7.8, y - 16);
  c.arc(x + 5, y - 16, 2.8, 0, 7);
  c.moveTo(x - 5, y - 16);
  c.lineTo(x - 1.5, y - 20);
  c.lineTo(x + 3.5, y - 20);
  c.lineTo(x + 5, y - 16);
  c.stroke();
}

function tower(c     , view         , city      , clock        , time        ) {
  const [x, y] = [view.px(city.tower[0]), view.py(city.tower[1])];
  const left = city.until - clock;
  const on = left > 0 && left <= city.sparkle;
  const size = Math.max(16, 60 * view.s);
  if (on) for (let i = 0; i < 26; i++) {
    const beat = Math.floor(time * 7 + i * 0.37);
    const up = rand(i * 3.1 + beat);
    const wide = (1 - up) ** 1.6 * 0.42 + 0.03;
    const glow = 0.5 + rand(beat + i) * 0.5;
    c.globalAlpha = glow;
    disc(c, x + (rand(i * 7.7 + beat) * 2 - 1) * wide * size, y - up * size * 1.7, 1.1 + glow, '#ffffff');
  }
  c.globalAlpha = 1;
  plate(c, view, on ? `Dark in ${minutes(left)}` : left > 0 ? `Sparkles in ${minutes(left - city.sparkle)}` : 'Dark', x, y + 16, on && left < 120 ? C.red : C.goal, '#12111c');
}
