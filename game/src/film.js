// A short film of how a way was made (src/making.ts): the line gets drawn and changed, the bike rushes along it at each
// try, and the time drops. The game shows it, and src/video.ts makes a video of the very same pictures.
// The ground is painted once and then copied, so that phones keep up.
import { medal as plate } from './art.js';
import { HEAD, card, paint } from './draw.js';
import { drawBadge } from './badge.js';
import { FONT, MapView, disc } from './map.js';
import { medal } from './medals.js';
import { sound, states } from './making.js';
import { blank, canvas } from './props.js';
import { Ride } from './ride.js';
import { Route } from './route.js';
import { C, paintLane } from './scenery.js';
import { Names, Tiles } from './tiles.js';
                                      
                                      
                                      
import { NAME } from './name.js';

const LONG = 15; // seconds that all changes and tries take at most, without the end
const END = 3.4; // seconds the best way stays
const TOP = 126; // points the card above takes, and the sheet below, without the room for buttons
const LOW = 142;
const REACH = 66; // points a place's name may move to get out from under a sign
const PATIENCE = 6000; // milliseconds to wait for the ground at most

const part = (t, from        , to        ) => Math.max(0, Math.min(1, (t - from) / (to - from || 1)));
const soft = (k        ) => k * k * (3 - 2 * k);
const clockText = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const least = (tries) => tries.reduce((best, t) => (t.done && t.time < (best?.time ?? Infinity) ? t : best), null);

// Is it a proper log, and do all of its ways still exist on this map?
export const fits = (city      , log) => sound(log) && states(log).every(([, nodes]) => nodes[0] === city.start && nodes.every((n, i) => city.links[n] && (!i || city.link(nodes[i - 1], n))));

// What happens when: [{ kind: 'draw' | 'try', at, long, route, ... }], in seconds
export function script(city      , log) {
  const routes = states(log).map(([, nodes, jokers]) => new Route(city, [...nodes], jokers.map((b) => ({ ...b }))));
  const tries = log.tries.map(([n, bike, ms, done]) => ({ route: routes[n - 1], n, bike, time: ms / 1000, done: Boolean(done) }));
  const scenes = [];
  let old = new Route(city);
  const draw = (route       , bike        ) => {
    const change = compare(old, route);
    const far = Math.max(change.to - change.from, (change.was - change.from) * 0.6);
    scenes.push({ kind: 'draw', route, old, bike, ...change, long: 0.22 + 1.5 * Math.sqrt(far / city.shortest) });
    old = route;
  };
  let bike = tries[0]?.bike ?? 'dance';
  const best = least(tries);
  const last = tries.at(-1)?.n ?? routes.length; // what was drawn after the last try led nowhere yet
  for (let i = 0; i < last; i++) {
    bike = tries.find((t) => t.n > i)?.bike ?? bike;
    if (routes[i].nodes.length > 1 || i) draw(routes[i], bike);
    for (const ride of tries) if (ride.n === i + 1) scenes.push({ kind: 'try', route: routes[i], bike: ride.bike, ride, long: 1.15 });
  }
  if (best && best.route !== old) draw(best.route, best.bike); // the best one comes back for the end
  const sum = scenes.reduce((all, s) => all + s.long, 0);
  const pace = Math.min(1, LONG / (sum || 1));
  let at = 0.5;
  for (const s of scenes) {
    s.long *= pace;
    s.at = at;
    at += s.long;
  }
  return { scenes, tries, best, routes, long: at + END, end: at };
}

// Where a way leaves the old one, and where it is back on it: in metres `from` to `to`, and until `was` on the old one
function compare(old, route       ) {
  const [a, b] = [old.nodes, route.nodes];
  const most = Math.min(a.length, b.length);
  let [head, tail] = [0, 0];
  while (head < most && a[head] === b[head]) head++;
  while (tail < most - Math.max(head, 1) && a.at(-1 - tail) === b.at(-1 - tail)) tail++;
  const start = (r, i        ) => (r.legs[i] ? r.legs[i].start : r.length);
  const from = start(route, Math.max(0, head - 1));
  return { from, to: tail ? start(route, b.length - tail) : route.length, was: tail ? start(old, a.length - tail) : old.length };
}

export class Film {
                                                                                                                                                                                                                                                                                                                                 
                                                                                                                                                                               
                          

  // `mark` adds the game's name, and `who` says whose way it is, if not the player's own. `foot` keeps points free at the
  // bottom of the sheet, for the buttons.
  constructor(city      , town      , log, w, h, { gold = 0, mark = false, who = '', ratio = 2, foot = 14 } = {}) {
    Object.assign(this, { city, town, w, h, gold, mark, who, ratio, low: LOW + foot, night: city.look === 'night', t: 0 }, script(city, log));
    const spots = [...new Set([city.start, city.goal, ...this.routes.flatMap((r) => r.nodes)])].map((n) => city.nodes[n]);
    const view = (this.view = new MapView());
    Object.assign(view, { w, h, town });
    [view.cx, view.cy, view.s] = view.fitting(spots, 1, [TOP + 48, this.low + 34]);
    this.dummy = new Ride(new Route(city), 'dance'); // nothing eaten and nowhere been yet
    this.slowest = Math.max(...this.tries.filter((t) => t.done).map((t) => t.time));
    this.began = performance.now();
    this.paper = blank(Math.round(w * ratio), Math.round(h * ratio));
    [view.tiles, view.names] = [new Tiles({ far: false }), new Names({ soft: false })];
  }

  get over() { return this.t >= this.long; }

  // Paint the ground a bit further, until it returns true.
  ready() {
    if (this.done) return true;
    const { view, city, town, ratio, w, h } = this;
    const c = this.paper.getContext('2d');
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = view.ground(city);
    c.fillRect(0, 0, w, h);
    if (view.names.plan && !this.placed) this.place();
    view.taken = [];
    view.tiles.draw(c, view, town);
    view.fade(c, city);
    for (const places of [false, true]) view.names.draw(c, view, city, true, places);
    this.cards(c);
    // Names are written a few at a time.
    this.named = view.tiles.sheet?.full && view.names.plan ? (this.named ?? 0) + 1 : 0;
    if (this.named < 10 && performance.now() - this.began < PATIENCE) return false;
    this.close();
    return (this.done = true);
  }

  // Nothing moves on this map, so each place's name can step aside for the signs, the line and the edges.
  place() {
    this.placed = true;
    const { view, city, w, h, low } = this;
    const spot = ([x, y]) => [view.px(x), view.py(y)];
    const around = (n        , left, up, right, down) => { const [x, y] = spot(city.nodes[n]); return [x - left, y - up, x + right, y + down]; };
    const wide = Math.max(40, (city.goalName ?? '').length * 4.6 + 12);
    const taken = [around(city.start, 24, 16, 24, 16), around(city.goal, 18, 42, 18, 2), around(city.goal, wide, 2, wide, 28)];
    for (const n of city.treats.keys()) taken.push(around(n, 23, 19, 23, 33));
    for (const n of city.stops.keys()) taken.push(around(n, 11, 11, 11, 11));
    const route = this.best?.route ?? this.routes.at(-1);
    for (let d = 0; d < route.length; d += 8 / view.s) {
      const [x, y] = spot(((p) => [p.x, p.y])(route.point(d)));
      taken.push([x - 7, y - 7, x + 7, y + 7]);
    }
    const free = ([x0, y0, x1, y1]       ) => x0 > 4 && x1 < w - 4 && y0 > TOP && y1 < h - low - 20 && !taken.some((t) => x0 < t[2] && x1 > t[0] && y0 < t[3] && y1 > t[1]);
    const steps = [];
    for (let x = -REACH; x <= REACH; x += 6) for (let y = -42; y <= 42; y += 6) steps.push([x, y]);
    steps.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || b[1] - a[1]);
    const list = [];
    for (const name of view.names.list) {
      if (!name.place && !name.badge) { list.push(name); continue; }
      const [x, y] = spot([name.x, name.y]);
      if (x < -REACH || x > w + REACH || y < 0 || y > h) continue;
      const half = name.badge ? 11 : name.text.length * 3.9 + 4;
      const box = ([u, v]) => [x + u - half, y + v - 10, x + u + half, y + v + 10];
      const step = (name.badge ? [[0, 0]] : steps).find((at) => free(box(at)));
      if (!step) continue;
      taken.push(box(step));
      list.push({ ...name, x: name.x + step[0] / view.s, y: name.y + step[1] / view.s });
    }
    view.names.list = list;
  }

  // Give the memory of the tiles back.
  close() {
    const { tiles } = this.view;
    if (!tiles) return;
    for (const sheet of [tiles.sheet, tiles.old]) tiles.drop(sheet);
    [tiles.sheet, tiles.old] = [null, null];
  }

  // The picture at second `t`
  draw(c     , t = this.t) {
    const { view, city, w, h, scenes } = this;
    let i = scenes.findLastIndex((s) => s.at <= t);
    if (i < 0) i = 0;
    const scene = scenes[i];
    const k = t >= this.end ? 1 : part(t, scene.at, scene.at + scene.long);
    paintLane(scene.bike, this.night);
    c.drawImage(this.paper, 0, 0, w, h);
    view.taken = [];
    if (t >= scenes[0].at) this.way(c, scene, k);
    const { route } = scene;
    view.treats(c, city, route, this.dummy, false, false);
    this.stops(c, route);
    view.target(c, city, [0, 0]);
    const riding = scene.kind === 'try' && k < 0.72;
    const d = riding ? route.length * soft(part(k, 0, 0.72)) : 0;
    const spot = { ...route.point(d), d };
    this.dummy.bike = scene.bike;
    view.bike(c, city, route, this.dummy, spot, t);
    this.head(c, t, i, k);
    this.foot(c, t, i, k);
    this.credit(c);
  }

  // Places that have to be passed
  stops(c     , route       ) {
    const { view, city } = this;
    for (const n of city.stops.keys()) {
      const [x, y] = [view.px(city.nodes[n][0]), view.py(city.nodes[n][1])];
      disc(c, x, y, 10, C.line);
      disc(c, x, y, 7, route.nodes.includes(n) ? C.route : C.ink);
    }
  }

  // The line. What is new grows, what is given up fades, and a line only taken back gets shorter.
  way(c     , scene, k        ) {
    const { view } = this;
    const { route, kind, old, from, to, was } = scene;
    c.lineCap = c.lineJoin = 'round';
    const line = (r, a, b, colours = [C.ink, C.line, C.route]) => {
      if (b - a > 0.5) for (const [n, colour] of colours.entries()) view.line(c, r, a, b, colour, [14, 11, 7][n]);
    };
    if (kind === 'try' || k >= 1) line(route, 0, route.length);
    else {
      const e = soft(k);
      const shorter = to - from < 0.5;
      const tail = shorter ? was : to;
      if (was - from > 0.5) {
        c.globalAlpha = shorter ? 1 : (1 - e) * 0.75;
        line(old, from, shorter ? from + (was - from) * (1 - e) : was, shorter ? undefined : [C.ink, C.line, C.best]);
        c.globalAlpha = 1;
      }
      line(route, 0, shorter ? from : from + (to - from) * e);
      if (!shorter) line(route, tail, route.length);
      // Where the finger is
      const tip = shorter ? old.point(from + (was - from) * (1 - e)) : route.point(from + (to - from) * e);
      disc(c, view.px(tip.x), view.py(tip.y), 15, 'rgba(18,17,28,.2)');
      disc(c, view.px(tip.x), view.py(tip.y), 9, C.line);
      disc(c, view.px(tip.x), view.py(tip.y), 6, C.route);
    }
    const lit = [...route.winds, ...route.smooths];
    if (k > 0.5) for (const [a, b] of lit) view.line(c, route, a, b, C.glow, 7);
    if (k > 0.5) for (const n of route.greens) {
      const [x, y] = [view.px(this.city.nodes[n][0]), view.py(this.city.nodes[n][1])];
      disc(c, x, y, 9, C.line);
      disc(c, x, y, 6, C.green);
    }
  }

  // Which tries are over at scene i, the best of them, and the time on the clock, which runs down to a new best
  score(i        , k        ) {
    const { scenes } = this;
    const now = scenes[i].kind === 'try' && k < 1 ? scenes[i].ride : null;
    const past = scenes.slice(0, now ? i : i + 1).filter((s) => s.ride).map((s) => s.ride);
    const before = least(past);
    if (!now) return { past, best: before, time: before?.time ?? null, now };
    const landed = part(k, 0.72, 0.95);
    if (!landed) return { past, best: before, time: before?.time ?? null, now, k: part(k, 0, 0.72) };
    const best = least([...past, now]);
    const from = before?.time ?? now.time;
    return { past: [...past, now], best, time: best ? from + (best.time - from) * soft(landed) : null, now, landed };
  }

  // The card and the sheet lie on the ground picture, as soft shadows take long to paint.
  cards(c) {
    const { w, h } = this;
    c.save();
    for (const [colour, by] of [[C.ink, 0], ['#fff', 2.5]]         ) {
      c.fillStyle = colour;
      card(c, 12 + by, 12 + by, w - 24 - 2 * by, TOP - 24 - 2 * by, 14 - by / 2);
      c.fill();
      c.fillRect(0, h - this.low + by * 1.2, w, this.low + 40);
    }
    c.restore();
  }

  // The city's badge, as a picture
  badge(bike        ) {
    this.badges ??= {};
    return (this.badges[bike] ??= canvas(100 * this.ratio, 100 * this.ratio, (c) => {
      c.scale(this.ratio, this.ratio);
      c.translate(50, 50);
      c.scale(0.4, 0.4);
      drawBadge(c, this.city.of);
    }));
  }

  // The city, which try it is, and the best time so far
  head(c     , t, i        , k        ) {
    const { city, w } = this;
    const [x, y, wide] = [12, 12, w - 24];
    c.drawImage(this.badge(this.scenes[i].bike), x + 2, y + 1, 100, 100);
    const { past, best, time, now } = this.score(i, k);
    const end = t >= this.end;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    const write = (text        , u        , v, font, colour = C.ink, most = undefined) => { c.font = font.replace('$', font.startsWith('900') ? HEAD : FONT); c.fillStyle = colour; c.fillText(text, u, v, most); };
    const left = x + 104;
    write(this.who || (city.levelName ?? (city.own ? 'Own challenge' : city.name)), left, y + 25, '700 15px $', C.ink, wide - (this.mark ? 196 : 120));
    write(time === null ? '–:––' : clockText(time), left - 2, y + 66, '900 47px $');
    const wideTime = c.measureText('00:00').width;
    if (this.mark) {
      c.textAlign = 'right';
      write(NAME, x + wide - 18, y + 25, '900 17px $', C.route);
      c.textAlign = 'left';
    }
    const won = end && best && this.gold ? medal(this.gold, best.time) : null;
    if (won) {
      const pop = soft(part(t, this.end, this.end + 0.3));
      c.save();
      c.translate(left + wideTime + 26, y + 50);
      c.scale(pop * 0.42, pop * 0.42);
      paint(c, plate(won.toLowerCase()));
      c.restore();
    }
    const n = past.length;
    const first = this.tries.find((r) => r.done);
    const gain = first && best ? Math.round(first.time - best.time) : 0;
    const text = end ? `${!gain && n > 1 ? 'Best of ' : ''}${n} ${n === 1 ? 'try' : 'tries'}${gain ? `, ${gain < 100 ? `${gain} s` : `${clockText(gain)} min`} faster` : ''}`
      : now ? `Try ${this.tries.indexOf(now) + 1}` : n ? `Improving, ${n} ${n === 1 ? 'try' : 'tries'} so far` : 'First line';
    write(text, left, y + 88, '700 14px $', '#565b70', wide - 116);
  }

  // A bar for each try, the best in colour. The faster, the taller.
  foot(c     , t, i        , k        ) {
    const { w, h, tries, slowest, low } = this;
    const top = h - low;
    const wide = Math.min(w - 36, 460);
    const left = (w - wide) / 2;
    const { past, best, landed = 1, now } = this.score(i, k);
    c.textBaseline = 'alphabetic';
    const write = (text        , x        , y        , font, colour        , align) => { c.font = `${font} ${font.startsWith('900') ? HEAD : FONT}`; c.fillStyle = colour; c.textAlign = align; c.fillText(text, x, y); };
    if (!past.length) {
      write('Each try gets a bar here', w / 2, top + 76, '700 14px', '#565b70', 'center');
      return;
    }
    write(this.who || this.mark ? 'All tries' : 'Your tries', left, top + 28, '700 15px', C.ink, 'left');
    if (tries.length > 1) write('Taller is faster', left + wide, top + 28, '500 13px', '#565b70', 'right');
    const base = top + 120;
    const first = this.best?.time ?? 0;
    const spread = Math.max(slowest - first, first * 0.08); // small gains stay small
    const step = Math.min(68, wide / tries.length);
    const thick = Math.max(1.5, Math.min(44, step * 0.66));
    const start = left + (wide - step * tries.length) / 2;
    past.forEach((ride, n) => {
      const grow = ride === now ? soft(landed) : 1;
      const at = start + step * (n + 0.5);
      const top1 = ride === best;
      if (step >= 17) write(n + 1, at, base + 16, top1 ? '700 12px' : '500 12px', top1 ? C.ink : '#565b70', 'center');
      if (!ride.done) { // it never got there
        const r = Math.min(5, thick / 3) * grow;
        c.strokeStyle = '#c6d0db';
        c.lineWidth = 3;
        c.lineCap = 'round';
        c.beginPath();
        for (const side of [-1, 1]) {
          c.moveTo(at - r, base - 8 - r * side);
          c.lineTo(at + r, base - 8 + r * side);
        }
        c.stroke();
        return;
      }
      const tall = (14 + 40 * (1 - part(ride.time, first, first + spread))) * grow;
      c.fillStyle = top1 ? C.route : '#c6d0db';
      c.beginPath();
      c.roundRect(at - thick / 2, base - tall, thick, tall, 0);
      c.fill();
      if ((!top1 && step < 40) || grow < 0.6) return;
      write(clockText(ride.time), Math.max(left + 16, Math.min(left + wide - 16, at)), base - tall - 6, top1 ? '700 14px' : '500 12px', top1 ? C.ink : '#565b70', 'center');
    });
  }

  credit(c     ) {
    c.font = `500 9px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.strokeStyle = this.night ? '#12111c' : '#fff';
    c.fillStyle = this.night ? '#ffffff' : C.ink;
    const text = '© OpenStreetMap contributors, Overture Maps Foundation';
    c.strokeText(text, this.w / 2, this.h - this.low - 8);
    c.fillText(text, this.w / 2, this.h - this.low - 8);
  }
}
