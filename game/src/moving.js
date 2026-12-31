// What moves or lies over the city in some of the special events: green waves, showers, a wind that turns, and parcels. The rules are in src/levels.ts. While a way is being drawn, all of it moves along to the minute at which the bike
// gets to the end of the line. Once the line is complete, a small dot rides along it to show the whole trip.
import { blows, wet } from './city.js';
import { foresee } from './foresee.js';
import { C } from './scenery.js';
import { plate } from './sights.js';
                                           
                                      
                                        
                                      
                                        

const [TRIP, PAUSE] = [9, 1.5]; // seconds the dot takes, and rests at the goal
const disc = (c     , x        , y        , r, colour        ) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const moves = ({ waves, rules }     ) => Boolean(waves || rules.rain || rules.wind?.turn);

// The second of the ride that the map shows
const since = new WeakMap(); // plan -> when its line was complete, in seconds of the page
let held = { city: null, at: 0 }; // what was shown last, so that nothing jumps while a new line is worked out
export function moment(city      , route       , ride      , clock        , time        ) {
  if (clock || city.roam || !moves(city) || !route.legs.length) return clock;
  const plan = foresee(route, ride.bike);
  if (held.city !== city) held = { city, at: 0 };
  if (plan.ride.mode === 'ride') return held.at;
  if (!route.complete) return (held.at += (plan.ride.clock - held.at) * 0.3);
  if (!since.has(plan)) since.set(plan, time);
  return (held.at = plan.ride.clock * Math.min(1, ((time - since.get(plan)) % (TRIP + PAUSE)) / TRIP));
}

// Under the way of the bike
export function drawGround(c     , view         , city      , at) {
  if (city.roam) return;
  for (const wave of city.waves ?? []) bands(c, view, wave, at);
}

// A stretch of a line { pts, at }, from metre to metre
function piece(c     , view         , { pts, at }, from        , to        ) {
  [from, to] = [Math.max(0, from), Math.min(at.at(-1), to)];
  if (to <= from) return;
  const spot = (d) => {
    let k = 1;
    while (k < at.length - 1 && at[k] < d) k++;
    const t = (d - at[k - 1]) / (at[k] - at[k - 1] || 1);
    return [0, 1].map((i) => pts[k - 1][i] + (pts[k][i] - pts[k - 1][i]) * t);
  };
  const all = [spot(from), ...pts.filter((_, k) => at[k] > from && at[k] < to), spot(to)];
  all.forEach(([x, y], i) => (i ? c.lineTo : c.moveTo).call(c, view.px(x), view.py(y)));
}

// Where the lights of a wave are green just now. Each stretch moves on with an arrow at its head.
function bands(c, view         , wave, clock        ) {
  const { speed, every, band, first } = wave;
  const end = wave.at.at(-1);
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  c.beginPath();
  piece(c, view, wave, 0, end);
  for (const [colour, wide] of [['#ffffff', Math.max(8, 26 * view.s)], ['#ff9c8f', Math.max(5, 19 * view.s)]]) {
    c.strokeStyle = colour;
    c.lineWidth = wide;
    c.stroke();
  }
  c.beginPath();
  const heads = [];
  const newest = (((clock - first) % every) + every) % every; // seconds since the last one set off
  for (let head = newest * speed; head - band * speed < end; head += every * speed) {
    piece(c, view, wave, head - band * speed, head);
    if (head < end) heads.push(head);
  }
  c.strokeStyle = C.green;
  c.lineWidth = Math.max(6, 22 * view.s);
  c.stroke();
  for (const head of heads) {
    let k = 1;
    while (k < wave.at.length - 1 && wave.at[k] < head) k++;
    const [p, q] = [wave.pts[k - 1], wave.pts[k]];
    const t = (head - wave.at[k - 1]) / (wave.at[k] - wave.at[k - 1] || 1);
    const size = Math.max(7, 20 * view.s);
    c.save();
    c.translate(view.px(p[0] + (q[0] - p[0]) * t), view.py(p[1] + (q[1] - p[1]) * t));
    c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
    c.beginPath();
    c.moveTo(size, 0);
    c.lineTo(-size * 0.4, size * 0.95);
    c.lineTo(-size * 0.4, -size * 0.95);
    c.closePath();
    c.fillStyle = C.green;
    c.fill();
    c.restore();
  }
}

// How the ride will be on a street of the way that is drawn: a colour for its middle, or null
function mood(city      , leg     , clock        ) {
  const { rain, wind } = city.rules;
  if (rain) return wet(rain.showers, leg.street.middle, clock) ? '#12111c' : null;
  if (!wind?.turn) return null;
  const { x, y } = blows(wind, clock);
  const [p, q] = [city.nodes[leg.from], city.nodes[leg.to]];
  const along = ((q[0] - p[0]) * x + (q[1] - p[1]) * y) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1);
  return along > 0.4 ? C.green : along < -0.4 ? C.red : null;
}

// Over the way
export function drawSky(c     , view         , city      , route       , ride      , clock        , at, time        ) {
  if (city.roam) return;
  const { rain, wind } = city.rules;
  const drawing = !clock && route.legs.length > 0;
  const plan = drawing && moves(city) ? foresee(route, ride.bike) : null;
  if (plan) {
    c.lineCap = 'butt';
    let [colour, from] = [null, 0];
    const flush = (to        ) => { if (colour) view.line(c, route, from, to, colour, 4); };
    let there = 0;
    for (const leg of route.legs) {
      const next = mood(city, leg, there);
      there = plan.times.get(leg.to) ?? there;
      if (next === colour) continue;
      flush(leg.start);
      [colour, from] = [next, leg.start];
    }
    flush(route.length);
  }
  if (rain) for (const shower of rain.showers) cloud(c, view, shower, at, time);
  if (plan && route.complete) scout(c, view, route, plan, at);
  if (city.waves) names(c, view, city, route, ride, plan);
  if (wind?.turn) vane(c, view, wind, at, time);
}

// Rain, falling slantwise, below a soft grey cloud
function cloud(c     , view         , { x, y, vx, vy, r }, clock        , time        ) {
  const [px, py, size] = [view.px(x + vx * clock), view.py(y + vy * clock), r * view.s];
  if (px < -size || py < -size || px > view.w + size || py > view.h + size) return;
  c.beginPath();
  c.arc(px, py, size, 0, 7);
  c.fillStyle = 'rgba(52,68,104,.42)';
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = 'rgba(30,42,74,.55)';
  c.stroke();
  // Drops at fixed places in the cloud, each falling a little again and again
  c.beginPath();
  const step = Math.max(17, size / 5);
  for (let i = -size; i < size; i += step) for (let j = -size; j < size; j += step) {
    const fall = ((time * 1.8 + i * 0.37 + j * 0.61) % 1 + 1) % 1;
    const [u, v] = [i + ((j / step) % 2) * step * 0.5 - fall * 5, j + fall * 14];
    if (u * u + v * v > size * size * 0.86) continue;
    c.moveTo(px + u, py + v);
    c.lineTo(px + u - 3, py + v + 8);
  }
  c.lineCap = 'round';
  c.lineWidth = 1.8;
  c.strokeStyle = 'rgba(226,238,255,.9)';
  c.stroke();
  if (clock) return;
  // Before the ride: an arrow for where it is heading
  const a = Math.atan2(vy, vx);
  c.save();
  c.translate(px, py);
  c.rotate(a);
  c.beginPath();
  c.moveTo(-14, 0);
  c.lineTo(12, 0);
  c.moveTo(3, -8);
  c.lineTo(12, 0);
  c.lineTo(3, 8);
  c.lineWidth = 7;
  c.strokeStyle = C.ink;
  c.stroke();
  c.lineWidth = 3.5;
  c.strokeStyle = C.line;
  c.stroke();
  c.restore();
}

// The dot that rides along the way as it is drawn, with the minute
function scout(c     , view         , route       , { ride: { trace } }, at) {
  const k = Math.min(trace.length - 1, Math.floor(at));
  const p = route.point(trace[k] + ((trace[k + 1] ?? trace[k]) - trace[k]) * (at - k));
  const [x, y] = [view.px(p.x), view.py(p.y)];
  disc(c, x, y, 10, C.ink);
  disc(c, x, y, 7.5, C.glow);
  plate(c, view, `${Math.floor(at / 60)} min`, x, y - 24, C.ink, C.line);
}

// The names of the waves, and where the way as it is drawn has to wait for one
function names(c     , view         , city      , route       , ride      , plan) {
  if (ride.clock) return;
  for (const n of route.nodes) {
    const wait = plan?.ride.waits.get(n);
    if (!(wait > 12) || !city.lights.get(n)?.wave) continue;
    const [x, y] = [view.px(city.nodes[n][0]), view.py(city.nodes[n][1])];
    disc(c, x, y, 7, C.line);
    disc(c, x, y, 5, C.red);
    plate(c, view, `You wait ${Math.round(wait)} s`, x, y + 20, wait > 30 ? C.red : C.route, wait > 30 ? C.line : C.onRoute, true);
  }
  for (const { name, pts } of city.waves) {
    const [x, y] = pts[Math.floor(pts.length * 0.45)];
    plate(c, view, name, view.px(x), view.py(y) - 20, '#008f64', C.line, true);
  }
}

// Which way the wind blows: streaks all over the map, and a sign that says when it turns
function vane(c     , view         , wind, clock        , time        ) {
  const { x, y } = blows(wind, clock);
  const long = 46;
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const t = (time * 0.45 + i * 0.31) % 1;
    const [u, v] = [((i * 137) % 100) / 100 * view.w, 170 + (((i * 61) % 100) / 100) * Math.max(100, view.h - 400)];
    const [a, b] = [u + x * (t - 0.5) * 170, v + y * (t - 0.5) * 170];
    const part = long * Math.sin(t * Math.PI);
    c.moveTo(a - x * part, b - y * part);
    c.lineTo(a, b);
  }
  c.lineCap = 'round';
  c.lineWidth = 5;
  c.strokeStyle = 'rgba(18,17,28,.35)';
  c.stroke();
  c.lineWidth = 2.6;
  c.strokeStyle = 'rgba(255,255,255,.95)';
  c.stroke();
  const [px, py] = [40, 196];
  disc(c, px, py, 25, C.ink);
  disc(c, px, py, 22.5, C.line);
  const arrow = ({ x: u, y: v }, colour        , wide        ) => {
    const turn = Math.atan2(v, u);
    c.save();
    c.translate(px, py);
    c.rotate(turn);
    c.beginPath();
    c.moveTo(-14, 0);
    c.lineTo(13, 0);
    c.moveTo(5, -7);
    c.lineTo(14, 0);
    c.lineTo(5, 7);
    c.lineWidth = wide;
    c.strokeStyle = colour;
    c.stroke();
    c.restore();
  };
  const { at, over } = wind.turn;
  if (clock < at + over) arrow(blows(wind, Infinity), '#b9bccb', 3);
  arrow({ x, y }, C.ink, 5);
  view.taken.push([px - 26, py - 26, px + 26, py + 26]);
  if (clock < at) plate(c, view, clock ? `Turns in ${Math.max(1, Math.ceil((at - clock) / 60))} min` : `Turns at ${Math.round(at / 60)} min`, px + 82, py, C.ink, C.line);
}

// What the way as it is drawn means, in a few words for the line below the map, or ''
export function forecast(city      , route       , bike        ) {
  const { rain, wind } = city.rules;
  if (!moves(city)) return '';
  const { ride } = foresee(route, bike);
  if (ride.mode === 'ride') return '';
  if (ride.mode !== 'done') return ride.late ? '' : 'your strength ends on the way';
  let [sum, there] = [0, 0];
  const { trace } = ride;
  if (rain || wind?.turn) {
    for (const [t, d] of trace.entries()) {
      while (route.legs[there + 1] && route.legs[there + 1].start <= d) there++;
      const leg = route.legs[there];
      if (rain ? wet(rain.showers, leg.street.middle, t) : mood(city, leg, t) === C.red) sum++;
    }
    const minutes = Math.round(sum / 60);
    return rain ? (minutes ? `${minutes} min in the rain` : 'and you stay dry') : minutes ? `${minutes} min into the wind` : 'never into the wind';
  }
  return `${Math.round(ride.waited)} s at red lights`;
}

// The sign of a parcel: a box where it waits, a door where it belongs
export function parcel(c     , x        , y        , colour        , door) {
  c.fillStyle = colour;
  if (door) {
    c.beginPath();
    c.moveTo(x - 9, y);
    c.lineTo(x, y - 9);
    c.lineTo(x + 9, y);
    c.lineTo(x + 6.5, y);
    c.lineTo(x + 6.5, y + 8);
    c.lineTo(x - 6.5, y + 8);
    c.lineTo(x - 6.5, y);
    c.fill();
    c.fillStyle = '#fff';
    c.fillRect(x - 2.2, y + 1, 4.4, 7);
    return;
  }
  c.fillRect(x - 8, y - 6.5, 16, 13);
  c.fillStyle = 'rgba(255,255,255,.95)';
  c.fillRect(x - 1.6, y - 6.5, 3.2, 13);
}
