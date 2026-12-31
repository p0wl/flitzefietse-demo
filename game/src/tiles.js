// The map's ground in tiles, and the names on it
import { BODY, card } from './draw.js';
import { MARKS, plain } from './find.js';
import { painterFor } from './night.js';
import { landmarks } from './paint.js';
import { blank } from './props.js';
import { looks, mix } from './scenery.js';
                                      
                                      
                                      
                                        

const SIZE = 256; // points on the screen
const NAMES = 300; // pictures of names to keep
const BADGES = 300; // points between two badges of one bike route
const FONT = BODY;

// Has tiles painted, by a worker if the browser can do that, or else here, a few milliseconds at a time.
class Studio {
                                                                                                                                                                  
                   

  constructor() {
    this.jobs = new Map          (); // number -> what to do with the tile
    this.count = 0;
    this.versions = {}; // of the houses in the worker
    this.queue = [];
    try {
      if (!globalThis.OffscreenCanvas?.prototype.transferToImageBitmap || !new OffscreenCanvas(1, 1).getContext('2d')) throw new Error('no canvas in workers');
      this.worker = new Worker(new URL('./painter.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }) => this.hear(data);
      this.worker.onerror = () => { if (!this.ready) this.alone(); };
      setTimeout(() => { if (!this.ready) this.alone(); }, 6000);
    } catch { this.worker = null; }
  }

  // Go on without a worker.
  alone() {
    this.worker?.terminate();
    this.worker = null;
    for (const [, { done }] of this.jobs) done(null);
    this.jobs.clear();
  }

  hear({ ready, id, job, version, missing, image }) {
    if (ready) this.ready = true;
    else if (job === undefined) this.versions[id] = version;
    else {
      this.jobs.get(job)?.done(image, version, missing);
      this.jobs.delete(job);
    }
  }

  version(town      ) { return this.worker ? this.versions[town.city.id] ?? 0 : town.real.version; }

  get busy() { return this.worker ? this.jobs.size >= 3 : this.queue.length > 0; }

  // Load a city, and the houses around its start, before the first tile is needed.
  greet(town      ) {
    if (this.met === town) return;
    this.met = town;
    const [x, y] = town.city.nodes[town.city.start];
    this.worker?.postMessage({ id: town.city.id, near: [x - 900, y - 900, x + 900, y + 900] });
  }

  // `done` gets the picture, the version of the houses in it, and whether some were still missing.
  order(town      , { s, x, y, ratio, size = SIZE, land = false }, done) {
    if (this.worker) {
      const job = ++this.count;
      this.jobs.set(job, { done });
      return this.worker.postMessage({ id: town.city.id, look: town.city.look, job, s, x, y, size, ratio, land });
    }
    town.painter ??= painterFor(town, town.city.look);
    const paper = blank(Math.round(size * ratio), Math.round(size * ratio));
    const { version } = town.real;
    this.queue.push({ steps: town.painter.paint(paper.getContext('2d', { alpha: false }), s, x, y, size, ratio, land), finish: (missing) => done(paper, version, missing) });
  }

  work(ms        ) {
    for (const end = performance.now() + ms; this.queue.length && performance.now() < end; ) {
      const { done, value } = this.queue[0].steps.next();
      if (done) this.queue.shift().finish(value);
    }
  }
}

let studio = null;

// Have a picture of the city painted, or only let its map load.
export const order = (town      , what, done) => (studio ??= new Studio()).order(town, what, done);
export const greet = (town      ) => (studio ??= new Studio()).greet(town);

const FAR = 0.04; // points per metre of the whole city, which lies under everything
const DIM = 0.55; // how clear that is at night, when the glow of the streets is much brighter from afar
const CALM = 260; // milliseconds the scale has to stay before the tiles are painted for exactly that one
const LATE = 450; // milliseconds after which the tiles no longer wait for each other
const MELT = 220; // milliseconds in which a tile gets clear

// While the player zooms, the tiles there are only grow and shrink. Those of the next scale wait, unseen, until they fill the
// screen, and then all get clear at once. Where the last ones don't reach, they show as soon as they are there, and once the
// scale has been the same for a while (LATE), everywhere. Where there is neither, the whole city shows, painted from afar.
// So no spot is ever bare, and no tile ever pops up.
export class Tiles {
                                        
                                                                                                                              

  constructor({ far = true } = {}) {
    this.wide = far;
    this.sheet = null; // the tiles of one scale: { s, tiles, full, begun }. It is full once clear tiles have filled the screen.
    this.old = null; // those of the scale before, under the new ones until then
    this.far = null; // those of the whole city
    this.scale = 0; // that of the last picture, and since when it has been the same
    this.since = 0;
  }

  drop(sheet) { for (const t of sheet?.tiles.values() ?? []) t.image?.close?.(); }

  // Draw what `view` shows. It paints for the scale the view is moving to, or for the view `to`.
  draw(c     , view         , town      , to = view) {
    studio ??= new Studio();
    studio.greet(town);
    const now = performance.now();
    const ratio = c.getTransform().a;
    if (this.town !== town || this.ratio !== ratio) {
      for (const sheet of [this.sheet, this.old, this.far]) this.drop(sheet);
      [this.sheet, this.old, this.town, this.ratio] = [null, null, town, ratio];
      this.far = { s: FAR, tiles: new Map          () };
    }
    const [gx, gy, goal] = to.want ?? [to.cx, to.cy, to.s];
    if (Math.abs(goal / this.scale - 1) > 0.002) [this.scale, this.since] = [goal, now];
    const k = this.sheet ? goal / this.sheet.s : 0;
    const off = Math.max(k, 1 / k);
    const calm = now - this.since;
    // Tiles that can be seen already get clear first, unless the view has gone far beyond their scale.
    if (off > (this.sheet?.begun && !this.sheet.full ? 2.4 : calm > CALM ? 1.004 : this.sheet?.full ? 1.3 : 2.4)) {
      if (this.sheet && (!this.old || this.sheet.full)) { this.drop(this.old); this.old = this.sheet; } else this.drop(this.sheet);
      this.sheet = { s: goal, tiles: new Map          (), full: false, begun: false };
    }
    const { sheet, old } = this;
    const all = !old || calm > LATE || this.covers(sheet, to);
    for (const t of sheet.tiles.values()) {
      if (!t.image || (!t.from && !all && this.covers(old, this.around(sheet, t)))) continue;
      t.from ||= now;
      t.clear = Math.min(1, (now - t.from) / MELT);
      sheet.begun = true;
    }
    if (!sheet.full && this.covers(sheet, to, 1)) sheet.full = true;
    if (sheet.full && old) {
      this.drop(old);
      this.old = null;
    }
    if (!this.covers(sheet, view, 1)) {
      if (!this.old || !this.covers(this.old, view)) this.show(c, view, this.far, [sheet, this.old]);
      if (this.old) this.show(c, view, this.old, [sheet]);
    }
    this.show(c, view, sheet);

    // What is missing: first where nothing shows yet, then from the middle outwards, with a rim that is ready before it
    // comes into view
    const version = studio.version(town);
    const side = SIZE / sheet.s;
    const missing = [];
    const want = (at, x        , y        , s, rim) => {
      for (const [i, j] of cells(at.s, x, y, to.w, to.h, s, rim)) {
        const t = at.tiles.get(`${i},${j}`);
        if (t && (t.asked || !t.missing || t.version === version)) continue;
        const [u, v] = [((i + 0.5) * SIZE) / at.s, ((j + 0.5) * SIZE) / at.s];
        missing.push([Math.hypot(u - x, v - y) + (this.old && this.has(this.old, u, v) ? 1e5 : 0), at, i, j]);
      }
    };
    want(sheet, gx, gy, sheet.s, 0.5);
    want(sheet, to.cx, to.cy, to.s, 0);
    // The whole city waits until there is nothing more urgent.
    if (this.wide && !missing.length) {
      const [wide, tall] = town.city.size;
      for (const [i, j] of cells(FAR, wide / 2, tall / 2, wide * FAR, tall * FAR, FAR, 0)) if (!this.far.tiles.has(`${i},${j}`)) missing.push([0, this.far, i, j]);
    }
    missing.sort((a, b) => a[0] - b[0]);
    for (const [, at, i, j] of missing) {
      if (studio.busy) break;
      this.ask(town, at, i, j);
    }
    studio.work(sheet.full ? 4 : 10);
    // Forget what is far away.
    if (sheet.tiles.size > 60) for (const [key, t] of sheet.tiles) {
      if (t.asked || (Math.abs((t.i + 0.5) * side - to.cx) < to.w / to.s + 2 * side && Math.abs((t.j + 0.5) * side - to.cy) < to.h / to.s + 2 * side)) continue;
      t.image?.close?.();
      sheet.tiles.delete(key);
    }
  }

  ask(town      , sheet, i        , j        ) {
    const key = `${i},${j}`;
    const t = sheet.tiles.get(key) ?? { i, j, image: null, from: 0, clear: sheet !== this.far ? 0 : town.city.look === 'night' ? DIM : 1 };
    if (t.asked) return;
    t.asked = true;
    sheet.tiles.set(key, t);
    const side = SIZE / sheet.s;
    studio.order(town, { s: sheet.s, x: i * side, y: j * side, ratio: this.ratio }, (image, painted, missing) => {
      t.asked = false;
      if (![this.sheet, this.old, this.far].includes(sheet)) return image?.close?.();
      if (!image) return;
      t.image?.close?.();
      [t.image, t.version, t.missing] = [image, painted, missing];
    });
  }

  // Is there a tile at this spot of the city?
  has(sheet, x        , y        ) { return Boolean(sheet.tiles.get(`${Math.floor((x * sheet.s) / SIZE)},${Math.floor((y * sheet.s) / SIZE)}`)?.image); }

  // Is every tile there that the view shows, and at least so clear?
  covers(sheet, { cx, cy, w, h, s }     , clear = 0) {
    for (const [i, j] of cells(sheet.s, cx, cy, w, h, s, 0)) {
      const t = sheet.tiles.get(`${i},${j}`);
      if (!t?.image || t.clear < clear) return false;
    }
    return true;
  }

  // The view that shows just this tile
  around(sheet, { i, j }) {
    const wide = SIZE / sheet.s;
    return { cx: (i + 0.5) * wide, cy: (j + 0.5) * wide, w: wide - 1, h: wide - 1, s: 1 };
  }

  // Tiles hidden by the clear ones of a sheet in `over` are left out.
  show(c     , view         , sheet, over = []) {
    const side = (SIZE / sheet.s) * view.s;
    const { ratio } = this;
    const snap = (v) => Math.round(v * ratio) / ratio; // no seams between tiles
    for (const t of sheet.tiles.values()) {
      if (!t.image || !t.clear) continue;
      const [x, y] = [view.px(0) + t.i * side, view.py(0) + t.j * side];
      if (x > view.w || y > view.h || x + side < 0 || y + side < 0) continue;
      if (over.some((top) => top && this.covers(top, this.around(sheet, t), 1))) continue;
      const [a, b] = [snap(x), snap(y)];
      c.globalAlpha = t.clear;
      c.drawImage(t.image, a, b, snap(x + side) - a, snap(y + side) - b);
    }
    c.globalAlpha = 1;
  }
}

// The tiles of scale `at` that a screen of w by h points shows around x, y at scale `s`, with `rim` tiles more on each side
function* cells(at, x        , y        , w, h, s, rim) {
  const side = SIZE / at;
  const [a, b] = [w / 2 / s + rim * side, h / 2 / s + rim * side];
  for (let i = Math.floor((x - a) / side); i * side < x + a; i++) for (let j = Math.floor((y - b) / side); j * side < y + b; j++) yield [i, j];
}

// Water, parks and stations of each map: [kind, name, x, y, reach, angle], made by tools/names.py
const extras = {};
function extrasOf(id        ) {
  if (!extras[id]) {
    extras[id] = [];
    fetch(new URL(`../data/${id}-names.json`, import.meta.url)).then((r) => r.json()).then((list) => { extras[id] = list; }, () => { setTimeout(() => { delete extras[id]; }, 9000); });
  }
  return extras[id];
}

// How the kinds of names look: size, weight, whether they lean. Water, parks and stations have the colour of what they name.
const HAND = { place: [13, 700], mark: [12, 700], street: [11, 700], water: [12, 700, true], park: [11, 700], station: [11, 700] };

// Names of places and streets. Where they go is worked out once for each scale, for the whole city.
export class Names {
                                                         
                                                                                                                                                                      
                      

  constructor({ soft = true } = {}) {
    this.soft = soft;
    this.pictures = new Map          ();
    this.list = [];
    this.shown = new Map          (); // how clear each name is, as names come and go softly: key -> { name, clear }
    this.at = 0; // when they were last drawn
    this.work = null;
  }

  // Streets lie under the way, `places` on top of it, but never under a sign.
  draw(c     , view         , city      , still, places = false) {
    const goal = view.want?.[2] ?? view.s;
    const [more, marks] = [extrasOf(city.id), view.town?.real.marks ?? []];
    const off = (v) => !v || v.city !== city || v.more !== more || v.marks !== marks || Math.abs(goal / v.s - 1) > (still ? 0.05 : 0.3);
    if (off(this.plan) && off(this.next)) {
      this.next = { city, s: goal, more, marks };
      this.work = this.arrange(city, goal, more, marks);
    }
    if (this.work && !places) {
      for (const end = performance.now() + 2; performance.now() < end; ) {
        const { done, value } = this.work.next();
        if (!done) continue;
        [this.list, this.plan, this.next, this.work] = [value, this.next, null, null];
        break;
      }
    }
    if (this.plan?.city.id !== city.id) return;
    const { ratio } = view.tiles;
    const { look } = city;
    if (this.met !== city) [this.met, this.placed] = [city, null];
    if (this.placed !== this.list) {
      const first = !this.placed;
      if (first) this.shown.clear();
      this.placed = this.list;
      const now = new Set     ();
      for (const name of this.list) {
        const key = `${name.text} ${Math.round(name.x)} ${Math.round(name.y)}`;
        now.add(key);
        if (this.shown.has(key)) this.shown.get(key).name = name;
        else this.shown.set(key, { name, clear: first ? 1 : 0 });
      }
      for (const [key, it] of this.shown) it.gone = !now.has(key);
    }
    const now = performance.now();
    if (!places) [this.step, this.at] = [this.soft ? Math.min(0.5, (now - this.at) / 180) : 1, now];
    let fresh = 0;
    for (const [id, it] of this.shown) {
      const { text, x, y, a, kind, place, badge, dy = 0 } = it.name;
      if (Boolean(place) !== places) continue;
      const [u, v] = [view.px(x), view.py(y) + dy];
      if (u < -90 || v < -90 || u > view.w + 90 || v > view.h + 90) {
        if (it.gone) this.shown.delete(id);
        else it.clear = 1;
        continue;
      }
      const room = !it.gone && (!place || view.room([u - text.length * 3.6, v - 9, u + text.length * 3.6, v + 9]));
      it.clear = Math.max(0, Math.min(1, it.clear + (room ? this.step : -this.step)));
      if (!it.clear) {
        if (it.gone) this.shown.delete(id);
        continue;
      }
      const key = `${kind}${look}${badge ?? ''}${text}`;
      let p = this.pictures.get(key);
      if (!p) {
        if (fresh++ > 5) continue;
        if (this.pictures.size >= NAMES) this.pictures.delete(this.pictures.keys().next().value); // the oldest
        this.pictures.set(key, (p = badge ? this.badge(text, badge, ratio, look) : this.write(text, kind, ratio, look)));
      }
      c.globalAlpha = it.clear;
      if (a) { c.save(); c.translate(u, v); c.rotate(a); c.drawImage(p.canvas, -p.w / 2, -p.h / 2, p.w, p.h); c.restore(); } else c.drawImage(p.canvas, u - p.w / 2, v - p.h / 2, p.w, p.h);
    }
    c.globalAlpha = 1;
  }

  // The number of a bike route on a small sign
  badge(text        , kind, ratio        , look        ) {
    const night = look === 'night';
    const paper = blank(1, 1);
    const g = paper.getContext('2d');
    const font = `700 10px ${FONT}`;
    g.font = font;
    const [w, h] = [Math.max(17, Math.ceil(g.measureText(text).width) + 9) + 2, 18];
    [paper.width, paper.height] = [Math.ceil(w * ratio), Math.ceil(h * ratio)];
    g.scale(ratio, ratio);
    const { bikes } = looks(look);
    g.fillStyle = night ? '#12111c' : '#ffffff';
    g.beginPath();
    g.roundRect(0, 0, w, h, kind === 'highway' ? 0 : 9);
    g.fill();
    g.fillStyle = bikes[kind];
    g.beginPath();
    g.roundRect(1, 1, w - 2, h - 2, kind === 'highway' ? 0 : 8);
    g.fill();
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = night ? '#12241f' : '#ffffff';
    g.fillText(text, w / 2, h / 2 + 0.5);
    return { canvas: paper, w, h };
  }

  write(text        , kind, ratio        , look        ) {
    const paper = blank(1, 1);
    const g = paper.getContext('2d');
    const { names } = looks(look);
    const [size, weight, leans] = HAND[kind];
    const font = `${leans ? 'italic ' : ''}${weight} ${size}px ${FONT}`;
    g.font = font;
    const sign = kind === 'station' ? SIGN + 3 : 0;
    const [w, h] = [Math.ceil(g.measureText(text).width) + 8 + sign, size + 10];
    [paper.width, paper.height] = [Math.ceil(w * ratio), Math.ceil(h * ratio)];
    g.scale(ratio, ratio);
    if (sign) train(g, 2, h / 2 - SIGN / 2, names.station, look === 'night' ? '#12182a' : '#ffffff');
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 3.4;
    g.lineJoin = 'round';
    g.strokeStyle = kind === 'water' || kind === 'park' ? mix(looks(look)[kind], look === 'night' ? '#101424' : '#ffffff', 0.45) : names.rim;
    g.strokeText(text, (w + sign) / 2, h / 2);
    g.fillStyle = names[kind];
    g.fillText(text, (w + sign) / 2, h / 2);
    return { canvas: paper, w, h };
  }

  // Landmarks and places first, then bike routes, water, stations and parks, then streets, big ones before small ones. None may
  // cover another, nor a landmark.
  *arrange(city      , s, more, marks) {
    const g = blank(1, 1).getContext('2d');
    const long = (text        , kind) => { g.font = `${HAND[kind][1]} ${HAND[kind][0]}px ${FONT}`; return g.measureText(text).width; };
    const list = [];
    const taken = new Map          (); // by squares of 160 points
    const free = (x        , y        , w, h, force = false) => {
      const r = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
      const squares = [];
      for (let i = Math.floor(r[0] / 160); i <= r[2] / 160; i++) for (let j = Math.floor(r[1] / 160); j <= r[3] / 160; j++) squares.push(i * 10000 + j);
      if (!force) for (const q of squares) for (const t of taken.get(q) ?? []) if (r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1]) return false;
      for (const q of squares) { if (!taken.has(q)) taken.set(q, []); taken.get(q).push(r); }
      return true;
    };
    if (!city.roam) for (const n of [city.start, city.goal]) free(city.nodes[n][0] * s, city.nodes[n][1] * s - 4, 140, 60, true);
    const ends = city.roam ? [] : [city.startName, city.goalName].map(plain);
    const shown = landmarks(marks, s);
    for (const m of shown) { const [, , tall] = landmarks.look(m, s); free(m.x * s, m.y * s - tall * 0.38, Math.min(56, 30 + s * 40), tall * 0.76, true); }
    const said = new Set(ends); // names that are on the map already
    const tells = new Map(more.filter(([kind]) => kind === 'water' || kind === 'park').map(([kind, text]) => [plain(text), kind]));
    // Large parks have their name in their middle, also if a place is called like them.
    const fields = new Map                  (more.filter(([kind, , , , reach]) => kind === 'park' && reach > 1500).map(([, text, x, y]) => [plain(text), [x, y]]                      ));
    for (const [text, ...at] of city.places) {
      const [x, y] = fields.get(plain(text)) ?? at            ;
      if (said.has(plain(text))) continue;
      // The landmark there says it all, such as the Tour Montparnasse.
      if (shown.some((m) => Math.hypot(m.x - x, m.y - y) < 700 && MARKS[m.kind] && plain(MARKS[m.kind][0]).includes(plain(text)))) continue;
      const wide = long(text, 'place') + 12;
      const spot = [[0, 0], [0, 16], [0, -16], [18, 0], [-18, 0], [0, 30]].find(([u, v]) => free(x * s + u, y * s + v, wide, 20));
      if (!spot) continue;
      said.add(plain(text));
      list.push({ text, x: x + spot[0] / s, y, a: 0, kind: tells.get(plain(text)) ?? 'place', place: true, dy: spot[1] });
    }
    for (const m of shown) {
      const text = MARKS[m.kind]?.[0];
      if (!text || said.has(plain(text)) || !free(m.x * s, m.y * s + 12, long(text, 'mark') + 10, 15)) continue;
      said.add(plain(text));
      list.push({ text, x: m.x, y: m.y, a: 0, kind: 'mark', place: true, dy: 12 });
    }
    yield;
    // The numbers of the bike routes, again and again along each
    const seen = new Map          ();
    const marked = s < 0.05 ? [] : city.streets.filter((e) => e.route && e.length > 60).sort((a, b) => b.route - a.route || b.length - a.length);
    for (const [i, { routes, middle: [x, y] }] of marked.entries()) {
      if (i % 40 === 0) yield;
      const route = routes.find((r) => !seen.get(r)?.some(([u, v]) => Math.hypot(u - x, v - y) * s < BADGES));
      if (!route || !free(x * s, y * s, long(route.name, 'street') + 14, 20)) continue;
      seen.set(route, [...(seen.get(route) ?? []), [x, y]]);
      list.push({ text: route.name, x, y, a: 0, kind: 'route', badge: route.fast ? 'highway' : 'route' });
    }
    yield;
    if (s >= 0.34) for (const n of city.lights.keys()) free(city.nodes[n][0] * s, city.nodes[n][1] * s, 9, 13, true);
    // Each kind from as far away as its names fit
    const spread = new Map          ();
    for (const kind of ['water', 'train', 'metro', 'park']) for (const [i, [what, text, x, y, reach, turn]] of more.entries()) {
      if (i % 60 === 0) yield;
      if (what !== kind) continue;
      const station = kind === 'train' || kind === 'metro';
      if (station ? s < (kind === 'train' ? 0.2 : 0.28) || said.has(plain(text)) : said.has(plain(text))) continue;
      const look = station ? 'station' : kind;
      const wide = long(text, look) + (station ? SIGN + 14 : 10);
      if (!station && reach * s < wide * (kind === 'park' ? 0.8 : 1)) continue;
      if (spread.get(text)?.some(([u, v]) => Math.hypot(u - x, v - y) * s < 420)) continue;
      let a = turn / 100;
      if (Math.abs(a) > Math.PI / 2) a -= Math.PI * Math.sign(a);
      const [cos, sin] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
      if (!free(x * s, y * s, wide * cos + 15 * sin, wide * sin + 15 * cos)) continue;
      spread.set(text, [...(spread.get(text) ?? []), [x, y]]);
      if (station) said.add(plain(text));
      list.push({ text, x, y, a, kind: look });
    }
    if (s < 0.3) return list;
    yield;
    const spots = new Map          (); // of each name, as it may come back further on
    const streets = city.streets.filter((e) => e.name && (e.rank > 1 || s > 0.8)).sort((a, b) => b.rank - a.rank || b.length - a.length);
    for (const [i, st] of streets.entries()) {
      if (i % 20 === 0) yield;
      const [p, q] = [st.pts[0], st.pts.at(-1)];
      const run = Math.hypot(q[0] - p[0], q[1] - p[1]) * s;
      if (run < 30) continue;
      const [x, y] = st.pts[st.pts.length >> 1];
      if (spots.get(st.name)?.some(([u, v]) => Math.hypot(u - x, v - y) * s < 600)) continue;
      const wide = long(st.name, 'street') + 8;
      if (run < wide * 0.8) continue;
      let a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      if (Math.abs(a) > Math.PI / 2) a += Math.PI;
      const [cos, sin] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
      if (!free(x * s, y * s, wide * cos + 14 * sin, wide * sin + 14 * cos)) continue;
      if (!spots.has(st.name)) spots.set(st.name, []);
      spots.get(st.name).push([x, y]);
      list.push({ text: st.name, x, y, a, kind: 'street' });
    }
    return list;
  }
}

const SIGN = 13;

// The sign of a station: a train from the front, on a plate with cut corners
function train(g, x        , y        , colour        , ink) {
  g.save();
  g.translate(x, y);
  g.scale(SIGN / 13, SIGN / 13);
  g.fillStyle = colour;
  card(g, 0, 0, 13, 13, 3);
  g.fill();
  g.fillStyle = ink;
  g.fillRect(3.5, 2.5, 6, 6.5);
  g.fillRect(3.2, 10, 1.6, 1.2);
  g.fillRect(8.2, 10, 1.6, 1.2);
  g.fillStyle = colour;
  g.fillRect(4.5, 3.6, 4, 2.4);
  g.fillRect(4.5, 7.1, 1.1, 1);
  g.fillRect(7.4, 7.1, 1.1, 1);
  g.restore();
}
