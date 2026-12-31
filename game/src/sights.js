// What the later levels add to the map: the ferry, cafés, places to pass in time, and the rising water.
import { BODY, slant } from './draw.js';
import { foresee, minute, you } from './foresee.js';
import { parcel } from './moving.js';
import { passed } from './route.js';
import { canvas } from './props.js';
import { C, looks } from './scenery.js';
                                                     
                                      
                                        
                                      
                                        

const FONT = BODY;
const TIDE = 300; // seconds in which the water covers a street
const SEA = '#2f7fe0';

const disc = (c     , x, y, r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

// When the crowd at a party starts
export const starts = ({ from }, clock        ) => (clock < from ? `${Math.ceil((from - clock) / 60)} min` : 'full');

// A label under a sign, or above or beside it where another one is in the way. An `idle` one stays away without room.
export function plate(c     , view         , text, x        , y        , colour        , ink, idle = false) {
  c.font = `700 13px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const wide = c.measureText(text).width + 16;
  const inside = (at) => Math.max(wide / 2 + 6, Math.min(view.w - wide / 2 - 6, at));
  const box = ([u, v]       ) => [u - wide / 2, v - 10, u + wide / 2, v + 10];
  const beside = wide / 2 + 21;
  const spots = [[inside(x), y], [inside(x), y - 54], [x + beside, y - 27], [x - beside, y - 27], [x + beside, y - 36], [x - beside, y - 36]];
  const free = spots.find((spot) => spot[0] === inside(spot[0]) && view.room(box(spot)));
  if (!free && idle) return;
  [x, y] = free ?? spots[0];
  view.taken.push(box([x, y]));
  c.fillStyle = colour;
  slant(c, x - wide / 2 + 2, y - 10, wide - 4, 20);
  c.fill();
  c.fillStyle = ink;
  c.fillText(text, x, y + 1);
}

function trace(c     , view         , pts         ) {
  pts.forEach((p, i) => (i ? c.lineTo : c.moveTo).call(c, view.px(p[0]), view.py(p[1])));
}

// Streets along the quays turn into water.
export function drawFlood(c     , view         , city      , clock        ) {
  const { flood } = city.rules;
  if (!flood) return;
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = SEA;
  for (const [i, { until }] of flood) {
    const high = Math.min(1, 1 - (until - clock) / TIDE);
    if (high <= 0) continue;
    c.globalAlpha = 0.8 * high;
    c.lineWidth = Math.max(5, 24 * high * view.s);
    c.beginPath();
    trace(c, view, city.streets[i].pts);
    c.stroke();
  }
  c.globalAlpha = 1;
}

// The lines of the ferries
export function drawFerry(c     , view         , city      , route       ) {
  for (const street of city.ferries) {
    if (route.legs.some((l) => l.street === street)) continue;
    c.lineCap = c.lineJoin = 'round';
    c.setLineDash([2, 9]);
    c.lineWidth = 4;
    c.strokeStyle = looks(city.look).ferry;
    c.beginPath();
    trace(c, view, street.pts);
    c.stroke();
    c.setLineDash([]);
  }
}

// Seconds until the next ferry leaves
export const leaves = ({ first, every }, clock        ) => first + Math.max(0, Math.ceil((clock - first) / every)) * every - clock;

// The first two boats a bike can reach, in minutes of the ride: "F4 at 8, 23 min"
function timetable({ tag, first, every }     ) {
  const early = Math.max(0, Math.ceil((300 - first) / every));
  return `${tag} at ${[0, 1].map((k) => Math.floor((first + (early + k) * every) / 60)).join(', ')} min`;
}

// Their boats, as the timetables have them
export function drawBoats(c     , view         , city      , ride      ) {
  for (const street of city.ferries) {
    const { first, every, crossing, colours } = street.ferry;
    for (let start = first + Math.max(0, Math.floor((ride.clock - crossing - first) / every)) * every; start < ride.clock + every; start += every) {
      const share = Math.max(0, (ride.clock - start) / crossing);
      if (share < 1) boat(c, view, street, share * street.length, colours);
    }
  }
}

export function boat(c     , view         , { pts, at }, d, colours, tall = false) {
  let k = 1;
  while (k < at.length - 1 && at[k] < d) k++;
  const [p, q] = [pts[k - 1], pts[k]];
  const t = (d - at[k - 1]) / (at[k] - at[k - 1] || 1);
  launch(c, view, view.px(p[0] + (q[0] - p[0]) * t), view.py(p[1] + (q[1] - p[1]) * t), Math.atan2(q[1] - p[1], q[0] - p[0]), colours, tall);
}

// One boat at a spot of the picture
export function launch(c     , view         , x        , y        , a, colours, tall = false) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const size = Math.max(0.6, Math.min(1.5, view.s * 2.6));
  c.drawImage(tall ? yacht() : hull(colours), -30 * size, -15 * size, 60 * size, 30 * size);
  c.restore();
}

// A harbour ferry from above, with a flat bow like an iron
const ships = new Map          (); // its colours -> the picture
const HULL = ['#ff4326', '#ffffff', '#c6d0db', '#2b3bff']; // side, deck, roof, bridge
const hull = (colours = HULL) => ships.get(colours[0]) ?? ships.set(colours[0], canvas(180, 90, (g) => {
  g.scale(3, 3);
  g.translate(30, 15);
  const part = (fill        , ...pts) => { g.fillStyle = fill; g.beginPath(); for (const p of pts) g.lineTo(...p); g.closePath(); g.fill(); };
  part('rgba(30,60,110,.25)', [-24, -7], [18, -7], [27, 2], [18, 12], [-24, 12]);
  part(colours[0], [-25, -9], [17, -9], [26, 0], [17, 9], [-25, 9]);
  part(colours[1], [-22, -7], [15, -7], [21, 0], [15, 7], [-22, 7]);
  part(colours[2], [-17, -5], [3, -5], [3, 5], [-17, 5]);
  part(colours[3], [6, -5], [10, -5], [13, 0], [10, 5], [6, 5]);
})).get(colours[0]);

// A sailing boat under motor, its sail furled on the boom and lamps lit
let sloop = null;
const yacht = () => (sloop ??= canvas(180, 90, (g) => {
  g.scale(3, 3);
  g.translate(30, 15);
  const body = (fill        , k        ) => {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(20 * k, 0);
    g.quadraticCurveTo(8 * k, -8 * k, -18 * k, -5.5 * k);
    g.lineTo(-18 * k, 5.5 * k);
    g.quadraticCurveTo(8 * k, 8 * k, 20 * k, 0);
    g.fill();
  };
  const glow = g.createRadialGradient(0, 0, 2, 0, 0, 15);
  glow.addColorStop(0, 'rgba(255,236,180,.55)');
  glow.addColorStop(1, 'rgba(255,236,180,0)');
  g.fillStyle = glow;
  g.fillRect(-15, -15, 30, 30);
  body('#ffffff', 1);
  body('#b98a5e', 0.8);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(4, 0);
  g.lineTo(-13, 0);
  g.stroke();
  for (const [x, y, r, fill] of [[4, 0, 2.4, '#2b3bff'], [4, 0, 1.2, '#ffffff'], [17, 0, 1.6, '#ffe9a8'], [-16, 0, 1.6, '#ffe9a8']]) disc(g, x, y, r, fill);
}));

const LONG = 15; // radius of a sign

// Cafés, the sign of the ferry, and the places to pass. Fills `view.sights` with what can be tapped.
export function drawSights(c     , view         , city      , route       , ride      , moving) {
  view.sights = [];
  const { nodes, cafes, stops, ferries } = city;
  const sign = (n, x        , y        , planned, faded, label, icon) => {
    if (x < -50 || y < -50 || x > view.w + 50 || y > view.h + 50) return;
    view.sights.push({ what: n, x, y });
    c.save();
    if (faded) c.globalAlpha = 0.4;
    disc(c, x, y, LONG + 2.5, planned ? C.route : C.ink);
    disc(c, x, y, LONG, C.line);
    icon(c, x, y);
    view.taken.push([x - LONG, y - LONG, x + LONG, y + LONG]);
    if (label) plate(c, view, label, x, y + 26, planned ? C.route : C.ink, planned ? C.onRoute : C.line);
    c.restore();
  };
  for (const [n, { share }] of cafes) {
    const planned = route.nodes.includes(n);
    if (moving && !planned) continue;
    const used = ride.got.has(n) && !ride.rest;
    sign(n, view.px(nodes[n][0]), view.py(nodes[n][1]), planned, used, used ? '' : `+${Math.round(share * 100)}%`, cup);
  }
  const taken = (street        ) => route.legs.findIndex((l) => l.street === street);
  // The one on the way gets its label first, and none lies over the sign of another.
  const seen = [...ferries].sort((a, b) => taken(b) - taken(a)).filter((street) => !moving || (taken(street) >= 0 && ride.now <= taken(street))).map((street) => {
    const { sign: at } = street.ferry;
    const [x, y] = at ?? street.pts[street.pts.length >> 1];
    return { street, x: view.px(x), y: view.py(y) - (at ? 0 : 30) };
  });
  for (const { x, y } of seen) view.taken.push([x - LONG, y - LONG, x + LONG, y + LONG]);
  for (const { street, x, y } of seen) {
    const on = taken(street) >= 0;
    const { tag, crossing, colours } = street.ferry;
    let text = 'Ferry';
    if (tag && ride.mode === 'done') text = tag;
    else if (tag && (moving || ride.clock)) text = `${tag} in ${Math.max(1, Math.ceil(leaves(street.ferry, ride.clock) / 60))} min`;
    else if (tag) text = on ? timetable(street.ferry) : `${tag} takes ${Math.round(crossing / 60)} min`;
    sign(street, x, y, on, false, text, (...at) => wheel(...(at                    ), colours));
  }
  const order = passed(city, route.nodes);
  const picked = [...stops.keys()].filter((n) => order.includes(n) || ride.seen.has(n)).length;
  const enough = city.spare > 0 && !city.parties && picked >= stops.size - city.spare; // the others fade then, as nobody has to go there
  const either = stops.size - city.spare === 1 && city.spare > 0 && !picked; // one is enough: "Montmartre", "or Étoile"
  for (const [n, { name, until, kg, parcel: goods, colour: paint, after }] of stops) {
    const party = city.parties?.find((p) => p.name === name);
    const [x, y] = [view.px(nodes[n][0]), view.py(nodes[n][1])];
    const [there, planned, left] = [ride.seen.has(n), order.includes(n), (until ?? Infinity) - ride.clock];
    const minutes = Math.ceil(left / 60); // seconds would race by
    const mine = until && planned && !ride.clock ? foresee(route, ride.bike).times.get(n) : undefined; // when the way as it is drawn gets there
    const text = mine !== undefined ? `${name} till ${minute(until)} min, ${you(mine, until)}` : party && !there ? `${name} · ${starts(party, ride.clock)}` : kg && !there ? `${name} · ${kg} kg` : there || left === Infinity ? (either && n !== stops.keys().next().value ? `or ${name}` : name) : `${name} · ${Math.max(0, minutes)} min`;
    if (!there && left < TIDE) {
      c.globalAlpha = 0.45 * (1 - Math.max(0, left) / TIDE);
      disc(c, x, y, 26 + 120 * view.s, SEA);
      c.globalAlpha = 1;
    }
    if (x < -90 || y < -50 || x > view.w + 90 || y > view.h + 50) continue;
    view.sights.push({ what: n, x, y });
    c.globalAlpha = enough && !there && !planned ? 0.4 : 1;
    const colour = there ? '#008f64' : planned ? C.route : C.ink;
    disc(c, x, y, LONG + 2.5, goods ? C.ink : C.line);
    disc(c, x, y, LONG, goods && !there && !planned ? C.line : colour);
    c.strokeStyle = there || !planned ? '#fff' : C.onRoute;
    c.fillStyle = c.strokeStyle;
    if (there) tick(c, x, y);
    else if (planned) {
      // Its place in the order
      const place = order.indexOf(n) + 1;
      c.font = `700 18px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(place), x - 1, y + 1);
    } else if (goods) parcel(c, x, y, paint, after !== undefined);
    else if (party) crown(c, x, y);
    else if (kg) papers(c, x, y);
    else if (city.spare) hill(c, x, y);
    else if (left === Infinity) disc(c, x, y, 5, '#fff');
    else drop(c, x, y);
    view.taken.push([x - LONG, y - LONG, x + LONG, y + LONG]);
    if (goods && planned && !there) { // the small sign stays beside the number, to tell the parcels apart
      disc(c, x + 15, y - 13, 10, C.ink);
      disc(c, x + 15, y - 13, 8.5, C.line);
      c.save();
      c.translate(x + 15, y - 13);
      c.scale(0.62, 0.62);
      parcel(c, 0, 0, paint, after !== undefined);
      c.restore();
    }
    plate(c, view, text, x, y + 27, !there && (mine > until || minutes <= 3 || (party && !planned && ride.clock > party.from)) ? C.red : colour, there || !planned ? '#fff' : C.onRoute);
  }  c.globalAlpha = 1;
}

// The closest sign under a fingertip
export function sightAt(view         , x        , y        ) {
  const near = (view.sights ?? []).filter((s) => Math.abs(s.x - x) < 26 && y - s.y > -24 && y - s.y < 38);
  return near.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] ?? null;
}

function cup(c     , x        , y        ) {
  c.fillStyle = C.ink;
  c.beginPath();
  c.roundRect(x - 7.5, y - 3, 11.5, 9.5, [1.5, 1.5, 4.5, 4.5]);
  c.fill();
  c.strokeStyle = C.ink;
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x + 5, y + 0.8, 2.6, -1.4, 1.4);
  c.moveTo(x - 4.5, y - 6);
  c.lineTo(x - 4.5, y - 8.5);
  c.moveTo(x + 0.5, y - 6);
  c.lineTo(x + 0.5, y - 8.5);
  c.stroke();
}

function wheel(c, x        , y        , [side] = HULL) {
  c.fillStyle = side;
  c.beginPath();
  for (const [a, b] of [[-9, 1], [9, 1], [6, 7], [-6, 7]]) c.lineTo(x + a, y + b);
  c.fill();
  c.fillStyle = C.ink;
  c.fillRect(x - 5.5, y - 4, 10, 4);
  c.fillRect(x - 1, y - 9, 3, 5);
}

function tick(c     , x        , y        ) {
  c.lineWidth = 3.4;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - 6, y + 0.5);
  c.lineTo(x - 1.5, y + 5);
  c.lineTo(x + 6.5, y - 5);
  c.stroke();
}

function crown(c     , x        , y        ) {
  c.beginPath();
  for (const [a, b] of [[-9, -5], [-4, 0], [0, -8], [4, 0], [9, -5], [7, 6], [-7, 6]]) c.lineTo(x + a, y + b);
  c.fill();
}

// A folded newspaper
function papers(c     , x        , y        ) {
  c.fillRect(x - 7, y - 8, 14, 16);
  c.fillStyle = C.ink;
  c.fillRect(x - 5, y - 6, 10, 3);
  for (const row of [-1, 2, 5]) for (const side of [-5, 0.7]) c.fillRect(x + side, y + row, 4.3, 1.3);
}

function hill(c     , x        , y        ) {
  c.beginPath();
  for (const [a, b] of [[-10, 6], [-3, -6], [1, 0], [4, -3], [10, 6]]) c.lineTo(x + a, y + b);
  c.fill();
}

function drop(c     , x        , y        ) {
  c.beginPath();
  c.moveTo(x, y - 9);
  c.bezierCurveTo(x + 9, y + 1, x + 6, y + 8, x, y + 8);
  c.bezierCurveTo(x - 6, y + 8, x - 9, y + 1, x, y - 9);
  c.fill();
}

// The bike's light at night
let beam = null;
export function drawBeam(c     , x        , y        , angle        ) {
  beam ??= canvas(260, 200, (g) => {
    const l = g.createRadialGradient(20, 100, 6, 20, 100, 230);
    l.addColorStop(0, 'rgba(255,248,214,.85)');
    l.addColorStop(0.5, 'rgba(255,240,190,.3)');
    l.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = l;
    // A soft edge from a few fans of light
    g.globalAlpha = 0.3;
    for (const half of [0.42, 0.36, 0.3, 0.22]) { g.beginPath(); g.moveTo(16, 100); g.arc(16, 100, 235, -half, half); g.fill(); }
  });
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.drawImage(beam, 4, -50, 130, 100);
  c.restore();
}
