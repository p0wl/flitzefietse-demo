// How a city appears: it gets drawn. Water and parks spread from the start, then the streets shoot out, the big ones
// ahead of the small ones, landmarks stand up, the goal drops in, and a last wave brings houses and trees. All of it
// copies pictures and draws short new pieces of streets, so that phones keep up. The time starts a little below 0, as
// the sweep still covers the screen.
import { modelSprite } from './buildings.js';
import { pop, push } from './city.js';
import { landmarks, standing, streetWidth } from './paint.js';
import { blank } from './props.js';
import { order } from './tiles.js';
                                              
                                      
                                      
                                        

const LONG = 6.4; // seconds
const STILL = 2.8; // seconds, when nothing moves
const LATE = 1.5; // seconds more to wait at most, for a map that isn't painted yet
const SLOW = 150; // milliseconds a picture on average, more than that is no fun to watch
const TRAIL = [0.08, 6]; // the growing ends shine for so many seconds, so many times
const ROOM = 1.3; // the picture reaches that much further than the screen
const LIGHT = '#ffffff'; // everything that moves is white, with a soft shadow to stand out from the pale land
const SHADE = { day: 'rgba(18,17,28,.24)', night: 'rgba(255,255,255,.14)' };
const PACE = [1, 0.75, 1.15, 1.8]; // how fast a street grows, by its rank

const part = (t, from        , to        ) => Math.max(0, Math.min(1, (t - from) / (to - from)));
const soft = (k        ) => k * k * (3 - 2 * k);
const spring = (k        ) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // goes a little too far first
const same = (v) => v;

// A challenge starts close to the bike and ends with all of its way in sight. A free ride goes in from the district.
const first = (city      , s) => s * (city.roam ? 0.42 : 2.2);
const widest = (city      , s) => Math.min(s, first(city, s)); // the scale to draw for

// Land and water without streets, to have ready before it starts. `view` is where it ends.
export function picture(town      , city      , [cx, cy, s]       , w, h) {
  const side = (Math.max(w, h) * ROOM) / widest(city, s);
  const made = { x: cx - side / 2, y: cy - side / 2, side, image: null };
  // Painted for the scale it is mostly seen at
  order(town, { s: 600 / side, x: made.x, y: made.y, size: 600, ratio: 2, land: true }, (image) => { made.image = image; });
  return made;
}

export class Opening {
                                       
                                                                                                                                     
                                                                                                                                                                  
                                                                                                                                                          
                         

  // `still` shows the finished map right away, for those who want less motion. `read` is the time the text needs.
  constructor(city      , town      , view, w, h, { ready, still = false, read = 0 }                                                  = {}) {
    Object.assign(this, { city, town, view, w, h, still, t: -0.25, done: false, pace: 16, scale: widest(city, view[2]) });
    this.long = Math.max(still ? STILL : LONG, read);
    this.from = city.nodes[city.start];
    this.end = { cx: view[0], cy: view[1], s: view[2], w, h, want: null }; // the map as it is afterwards
    if (still) return;
    this.land = ready ?? picture(town, city, view, w, h);
    this.plan();
  }

  // Which streets grow when
  plan() {
    const { city, w, h, scale: s, view: [cx, cy] } = this;
    const [half, tall] = [(w * ROOM) / 2 / s, (h * ROOM) / 2 / s];
    const near = ({ box }) => box[2] > cx - half && box[0] < cx + half && box[3] > cy - tall && box[1] < cy + tall;
    const when = this.reached(near);
    this.list = city.streets.filter(near).map((street) => ({ street, a: when.get(street.a) ?? Infinity, b: when.get(street.b) ?? Infinity, fromA: 0, fromB: 0 }));
    // Those that only connect outside of the picture come at last.
    const last = this.list.reduce((most, e) => (e.a < Infinity ? Math.max(most, e.a) : most), 0);
    for (const e of this.list) if (e.a === Infinity && e.b === Infinity) e.a = last * 0.85;
    this.list.sort((p, q) => Math.min(p.a, p.b) - Math.min(q.a, q.b));
    // The last few streets may lie on a long way round.
    const late = this.list[Math.floor(this.list.length * 0.97)];
    this.reach = late ? Math.min(late.a, late.b) + 150 : 1;
    this.first = 0;
    this.tips = [];
    this.heads = [];
    this.corner = [cx - half, cy - tall];
    this.ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    this.paper = blank(Math.ceil(w * ROOM * this.ratio), Math.ceil(h * ROOM * this.ratio));
    this.pen = this.paper.getContext('2d');
    this.pen.setTransform(s * this.ratio, 0, 0, s * this.ratio, -this.corner[0] * s * this.ratio, -this.corner[1] * s * this.ratio);
    this.pen.lineCap = this.pen.lineJoin = 'round';
  }

  // When the drawing gets to each junction, in metres of a street that grows at pace 1
  reached(near) {
    const { city } = this;
    const when = new Map([[city.start, 0]]);
    const heap = [];
    push(heap, [0, city.start]);
    while (heap.length) {
      const [t, n] = pop(heap);
      if (t > when.get(n)) continue;
      for (const { street, to } of city.links[n]) {
        if (street.ferry || !near(street)) continue;
        const at = t + street.length / PACE[street.rank];
        if (at < (when.get(to) ?? Infinity)) { when.set(to, at); push(heap, [at, to]); }
      }
    }
    return when;
  }

  // A second tap on the button before it isn't meant for it.
  finish() { if (this.t > 0.2) this.done = true; }

  // Moves the map's view and returns whether it is still going on.
  step(dt        , map, now) {
    // It takes as long on slow phones. A single long wait doesn't count much, neither for the time nor for the pace.
    const took = Math.min(300, now - (this.before ?? now - dt * 1000));
    this.before = now;
    this.pace += (took - this.pace) * 0.08;
    this.t += Math.min(0.12, took / 1000);
    if (this.t >= this.long && (map.tiles?.sheet?.full || this.t > this.long + LATE)) this.done = true;
    if (this.t > 1 && this.pace > SLOW) this.still = true;
    const [cx, cy, s] = this.view;
    const e = this.done || this.still ? 1 : soft(this.city.roam ? part(this.t, 2, 5.8) : part(this.t, 0, 5.4));
    const wide = first(this.city, s);
    map.s = s * (wide / s) ** (1 - e);
    // The place to land stays in sight all the way.
    const k = (wide / map.s) * (1 - e);
    map.cx = cx + (this.from[0] - cx) * k;
    map.cy = cy + (this.from[1] - cy) * k;
    if (this.done) this.land?.image?.close?.();
    return !this.done;
  }

  // How far the goal's pin has dropped
  get pin() { return this.still ? 1 : part(this.t, 4.5, 5.1); }

  draw(c     , map) {
    c.fillStyle = map.ground(this.city);
    c.fillRect(0, 0, map.w, map.h);
    if (this.still) this.tiles(c, map); else this.grow(c, map);
    map.fade(c, this.city);
  }

  tiles(c     , map) { map.tiles.draw(c, map, this.town, this.end); }

  grow(c, map) {
    const [x, y] = [map.px(this.from[0]), map.py(this.from[1])];
    const across = Math.hypot(map.w, map.h);
    const k = part(this.t, 4.3, 6);
    const wave = across * k * (0.4 + 0.6 * k);
    // Nothing gets drawn that something else covers.
    if (k < 1 || !map.tiles.sheet?.full) this.under(c, map, x, y, across);
    c.save();
    c.beginPath();
    c.arc(x, y, wave, 0, 7);
    c.clip();
    this.tiles(c, map); // also before the wave, so that the tiles get painted
    c.restore();
    this.stand(c, map);
    if (k > 0 && k < 1) {
      for (const [wide, colour, alpha] of [[26, this.shade, 0.25], [17, this.shade, 0.3], [10, this.shade, 0.4], [5, LIGHT, 1]]         ) {
        c.globalAlpha = alpha * (1 - k * k);
        c.strokeStyle = colour;
        c.lineWidth = wide;
        c.beginPath();
        c.arc(x, y, wave, 0, 7);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }

  // Land and water, and the streets as far as they have grown
  under(c     , map, x        , y        , across) {
    const { t } = this;
    const { x: left, y: top, side, image } = this.land;
    const far = 1 + across * 1.35 * soft(part(t, 0, 2.6));
    c.save();
    c.beginPath();
    c.arc(x, y, far, 0, 7);
    c.clip();
    if (image) c.drawImage(image, map.px(left), map.py(top), side * map.s, side * map.s);
    if (t < 2.6) {
      // Its edge is soft, like watercolour.
      const ground = map.ground(this.city);
      const g = c.createRadialGradient(x, y, far * 0.72, x, y, far);
      g.addColorStop(0, `${ground}00`);
      g.addColorStop(1, ground);
      c.fillStyle = g;
      c.fillRect(0, 0, map.w, map.h);
    }
    c.restore();
    const k = part(t, 0.5, 4.9);
    this.spread(this.reach * k * (0.6 + 0.4 * k)); // calm at first, as the map is closer then
    const wide = map.s / this.scale / this.ratio;
    c.drawImage(this.paper, map.px(this.corner[0]), map.py(this.corner[1]), this.paper.width * wide, this.paper.height * wide);
    this.front(c, map);
  }

  // Draw the pieces of streets that are there at `reach`, and that weren't yet.
  spread(reach        ) {
    const { list, tips } = this;
    const fresh = [];
    this.heads = [];
    let open = true;
    for (let i = this.first; i < list.length; i++) {
      const e = list[i];
      if (Math.min(e.a, e.b) > reach) break;
      const { length, rank } = e.street;
      if (e.fromA + e.fromB < length) {
        const a = Math.max(e.fromA, Math.min(length - e.fromB, (reach - e.a) * PACE[rank]));
        if (a > e.fromA) fresh.push([e.street, e.fromA, a]);
        const b = Math.max(e.fromB, Math.min(length - a, (reach - e.b) * PACE[rank]));
        if (b > e.fromB) fresh.push([e.street, length - b, length - e.fromB]);
        [e.fromA, e.fromB] = [a, b];
        const left = a + b < length - 0.01;
        if (left && a) this.heads.push(place(e.street, a));
        if (left && b) this.heads.push(place(e.street, length - b));
        open &&= !left;
      }
      if (open) this.first = i + 1;
    }
    const s = this.scale;
    for (const [green, colour] of [[false, this.town.colours.far], [true, this.town.colours.bikes.route]]) for (const rank of [1, 2, 3]) {
      this.pen.beginPath();
      for (const [street, from, to] of fresh) if (street.rank === rank && Boolean(street.route) === green) piece(this.pen, street, from, to, same, same);
      this.pen.strokeStyle = typeof colour === 'string' ? colour : colour[rank];
      this.pen.lineWidth = streetWidth(rank, s) / s;
      this.pen.stroke();
    }
    if (!tips.length || this.t - tips.at(-1).t > TRAIL[0]) tips.push({ t: this.t, pieces: [] });
    tips.at(-1).pieces.push(...fresh);
    if (tips.length > TRAIL[1]) tips.shift();
  }

  get shade() { return SHADE[this.city.look === 'night' ? 'night' : 'day']; }

  // The growing ends are thick and white and get thinner behind, with a dot at each tip.
  front(c, map) {
    const [px, py] = [(x) => map.px(x), (y) => map.py(y)];
    const tips = this.tips.filter((tip) => tip.pieces.length).map(({ t, pieces }) => {
      const path = new Path2D();
      for (const [street, from, to] of pieces) piece(path, street, from, to, px, py);
      return [path, 1 - part(this.t - t, TRAIL[0], TRAIL[0] * TRAIL[1])];
    }).filter(([, k]) => k);
    const heads = this.heads.map(([x, y]) => [px(x), py(y)]).filter(([x, y]) => x > -9 && y > -9 && x < map.w + 9 && y < map.h + 9);
    c.lineJoin = 'round';
    const slim = this.city.look === 'night' ? 0.65 : 0.85; // white looks bigger on black
    // All of the shade lies below all of the white.
    for (const [more, colour, r] of [[4.5, this.shade, 6], [0, LIGHT, 3.6]]         ) {
      c.strokeStyle = c.fillStyle = colour;
      c.lineCap = more ? 'butt' : 'round'; // shades must not overlap
      for (const [path, k] of tips) {
        c.globalAlpha = k;
        c.lineWidth = (1.5 + 3 * (k          ) + more) * slim;
        c.stroke(path);
      }
      c.globalAlpha = 1;
      c.beginPath();
      for (const [x, y] of heads) { c.moveTo(x + r * slim, y); c.arc(x, y, r * slim, 0, 7); }
      c.fill();
    }
  }

  // Landmarks stand up, those close to the start first.
  stand(c     , map) {
    const s = this.view[2];
    this.marks ??= landmarks(this.town.real.marks, this.scale).filter((m) => m.pic);
    for (const m of this.marks) {
      const wait = Math.min(1.9, Math.hypot(m.x - this.from[0], m.y - this.from[1]) / this.reach * 2.6);
      const up = spring(part(this.t, 2.4 + wait, 3.2 + wait));
      const [x, y] = [map.px(m.x), map.py(m.y)];
      if (up <= 0 || x < -90 || x > map.w + 90 || y < -20 || y > map.h + 120) continue;
      const { w, h, foot } = m.pic;
      const k = standing(m.pic, s);
      c.drawImage(m.pic.canvas, x - (w * k) / 2, y - foot * k * up, w * k, h * k * up);
    }
  }
}

// Paint the landmarks ahead of time, one a call. Returns whether there are more.
export function carve(town      , view) {
  const m = landmarks(town.real.marks, view[2]).find((o) => !o.pic);
  if (m) modelSprite(m, ...(landmarks.look(m, view[2])                            ));
  return Boolean(m);
}

// The place on a street so many metres from its beginning, between its points k - 1 and k
function place({ pts, at }, d, k = Math.max(1, at.findIndex((far, i) => i && far >= d))) {
  const t = (d - at[k - 1]) / (at[k] - at[k - 1] || 1);
  return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * t, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * t];
}

function piece(c, street        , from        , to        , px, py) {
  const { pts, at } = street;
  let k = 1;
  while (k < at.length - 1 && at[k] <= from) k++;
  const [x, y] = place(street, from, k);
  c.moveTo(px(x), py(y));
  for (; k < at.length - 1 && at[k] < to; k++) c.lineTo(px(pts[k][0]), py(pts[k][1]));
  const [u, v] = place(street, to, k);
  c.lineTo(px(u), py(v));
}
