// What happens in the city on King's Day: crowds in orange that grow around the parties, and boats full of people on the canals.
// The rules are in `king` in src/levels.ts, the flags are painted by src/orange.ts.
import { CANALS, SPOTS } from './ice.js';
import { canvas } from './props.js';
import { rand } from './scenery.js';
import { plate, starts } from './sights.js';
                                      
                                      
                                        

const COATS = ['#ff7a00', '#ff8f1f', '#f26a00', '#ffb052', '#ffffff', '#27509b', '#d8262f'];
const OFTEN = [0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 5, 6]; // most of them wear orange
const MOST = 900; // people drawn at once
const ORANGE = '#ff7a00';
const DEEP = '#c24e00'; // for signs with white writing

const across = (view         , { box: [x0, y0, x1, y1] }     ) => view.px(x1) > -20 && view.px(x0) < view.w + 20 && view.py(y1) > -20 && view.py(y0) < view.h + 20;

function along({ pts, at }, d) {
  let k = 1;
  while (k < at.length - 1 && at[k] < d) k++;
  const [p, q] = [pts[k - 1], pts[k]];
  const long = at[k] - at[k - 1] || 1;
  const t = (d - at[k - 1]) / long;
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (q[0] - p[0]) / long, (q[1] - p[1]) / long];
}

// How far a crowd reaches, in metres
export const reach = ({ from, big }, { small, grow }     , clock        ) => (clock < from ? 0 : Math.min(big, small + (clock - from) * grow));

const crowded = new WeakMap(); // the rules -> [street, second], for the streets a crowd will reach
// Under the way of the bike
export function drawParty(c     , view         , city      , clock        , time        ) {
  const { party } = city.rules;
  if (!crowded.has(party)) crowded.set(party, [...party.full].map(([i, from]) => [city.streets[i], from]));
  // The centre without cars
  c.beginPath();
  for (const [x, y] of city.centre) c.lineTo(view.px(x), view.py(y));
  c.closePath();
  c.fillStyle = `rgba(255,134,20,${Math.max(0, Math.min(0.24, 0.32 - view.s * 0.8))})`; // from close by the roofs are orange enough
  c.fill();
  fleet(c, view, time);
  for (const place of city.parties) {
    const [x, y] = [view.px(place.x), view.py(place.y)];
    const end = place.big * view.s;
    if (x < -end || y < -end || x > view.w + end || y > view.h + end) continue;
    const now = reach(place, party, clock) * view.s;
    c.fillStyle = 'rgba(255,122,0,.2)';
    c.beginPath();
    c.arc(x, y, now, 0, 7);
    c.fill();
    if (now >= end) continue;
    c.setLineDash([3, 7]); // how far it will get
    c.lineWidth = 2;
    c.strokeStyle = ORANGE;
    c.beginPath();
    c.arc(x, y, end, 0, 7);
    c.stroke();
    c.setLineDash([]);
  }
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  const full = crowded.get(party).filter(([street, from]) => clock > from && across(view, street));
  for (const [{ pts }] of full) pts.forEach(([x, y], i) => (i ? c.lineTo : c.moveTo).call(c, view.px(x), view.py(y)));
  c.lineWidth = Math.max(3, 19 * view.s);
  c.strokeStyle = '#e65f00';
  c.stroke();
  c.lineWidth = Math.max(2, 16 * view.s);
  c.strokeStyle = '#ffb765';
  c.stroke();
  people(c, view, full, time);
}

function people(c     , view         , full, time        ) {
  if (view.s < 0.08) return;
  const size = Math.max(1.3, Math.min(5, 5.2 * view.s));
  const groups = COATS.map(() => new Path2D());
  const step = Math.max(4.5, 5 / view.s);
  const long = full.reduce((sum, [{ length }]) => sum + length, 0);
  const share = Math.min(1, MOST / ((long / step) * 3 || 1));
  for (const [street] of full) for (let k = 0; k * step < street.length; k++) for (const side of [-1, 0, 1]) {
    const n = street.i * 2.3 + k * 3.1 + side;
    if (rand(n + 5) > share) continue;
    const [x, y, u, v] = along(street, Math.min(street.length, (k + rand(n)) * step));
    const [px, py] = [view.px(x), view.py(y)];
    if (px < -10 || py < -10 || px > view.w + 10 || py > view.h + 10) continue;
    const off = (side + rand(n + 1) - 0.5) * Math.max(size * 1.7, 5.4 * view.s);
    const hop = Math.abs(Math.sin(time * 5 + n)) * size * 0.7; // they dance
    const group = groups[OFTEN[Math.floor(rand(n + 2) * OFTEN.length)]];
    group.moveTo(px - v * off + size, py + u * off - hop);
    group.arc(px - v * off, py + u * off - hop, size, 0, 7);
  }
  groups.forEach((group, k) => { c.fillStyle = COATS[k]; c.fill(group); });
}

// Open boats, as full as they may be, close behind each other
const LINES = CANALS.map(([, a, b, flat]) => {
  const pts = [SPOTS[a], ...Array.from({ length: flat.length / 2 }, (_, i) => flat.slice(2 * i, 2 * i + 2)), SPOTS[b]];
  const at = [0];
  for (let k = 1; k < pts.length; k++) at.push(at[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  return { pts, at, length: at.at(-1), box: [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))] };
});
const HULLS = ['#7a3f1d', '#27509b', '#12111c'];
const boats = [];
const boat = (kind) => (boats[kind] ??= canvas(132, 60, (g) => {
  g.scale(3, 3);
  g.translate(22, 10);
  const hull = (fill        , k        ) => {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(20 * k, 0);
    g.quadraticCurveTo(12 * k, -8 * k, -18 * k, -6.5 * k);
    g.lineTo(-18 * k, 6.5 * k);
    g.quadraticCurveTo(12 * k, 8 * k, 20 * k, 0);
    g.fill();
  };
  hull(HULLS[kind], 1);
  hull('#e9c79b', 0.84);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = COATS[OFTEN[(i * 5 + kind * 3) % OFTEN.length]];
    g.beginPath();
    g.arc(-13 + Math.floor(i / 2) * 4.4, i % 2 ? 2.4 : -2.4, 1.9, 0, 7);
    g.fill();
  }
}));

function fleet(c     , view         , time        ) {
  if (view.s < 0.12) return;
  const gap = Math.max(52, 34 / view.s);
  const size = Math.max(0.45, Math.min(1.1, view.s * 0.95));
  for (const [n, line] of LINES.entries()) {
    if (line.length < 60 || !across(view, line)) continue;
    for (let d = (time * 5) % gap; d < line.length; d += gap) {
      const [x, y, u, v] = along(line, d);
      const [px, py] = [view.px(x), view.py(y)];
      if (px < -30 || py < -30 || px > view.w + 30 || py > view.h + 30) continue;
      c.save();
      // It fades where one canal ends, as the next line starts there.
      c.globalAlpha = Math.max(0, Math.min(1, d / 14, (line.length - d) / 14));
      c.translate(px, py);
      c.rotate(Math.atan2(v, u) + Math.sin(time * 1.5 + n + d / gap) * 0.04);
      c.scale(size, size);
      c.drawImage(boat((n + Math.floor((time * 5) / gap) - Math.floor(d / gap) + 300000) % 3), -22, -10, 44, 20);
      c.restore();
    }
  }
}

// When each crowd starts, over the way. The parties to pass have that on their own signs, see `drawSights`.
export function drawParties(c     , view         , city      , clock        ) {
  for (const place of city.parties) {
    if (place.pass) continue;
    const [x, y] = [view.px(place.x), view.py(place.y)];
    if (x < -40 || y < -20 || x > view.w + 40 || y > view.h + 20) continue;
    plate(c, view, `${place.name} · ${starts(place, clock)}`, x, y, clock < place.from ? DEEP : '#e0301e', '#ffffff', true);
  }
}
