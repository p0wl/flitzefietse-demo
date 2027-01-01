import { BODY, slant } from './draw.js';
import { PAINT, RIDER, drawTreat } from './sprites.js';
import { canvas } from './props.js';
import { BIKES, worthOn } from './ride.js';
import { C, LANE, looks, mix } from './scenery.js';
import { drawDots, drawLaneSigns, drawLanes } from './dots.js';
import { drawEvents, drawNews } from './events.js';
import { foresee } from './foresee.js';
import { drawGround, drawSky, moment } from './moving.js';
import { drawBeam, drawBoats, drawFerry, drawFlood, drawSights } from './sights.js';
import { Names, Tiles } from './tiles.js';
import { drawParties, drawParty } from './party.js';
import { drawCorners, drawCrew, drawGroups } from './mass.js';
import { drawIce, drawThaw } from './skating.js';
import { drawCars } from './traffic.js';
                                             
                                      
                                        
                                      

export const FONT = BODY;

// The paint behind the bike, from slow to fast
const PAINTS = {
  dance: ['#cdbbff', '#b48cff', '#ff6db3', '#ff8a1f'], swapfiets: ['#b5ecff', '#5fcdf5', '#a47bff', '#ff6db3'], 'berlin-cargo': ['#ffc0da', '#ff7fb5', '#ff6a52', '#ffb92e'],
  'hamburg-wave': ['#b9c1ff', '#7d8bff', '#5fcdf5', '#4be3b4'], 'paris-station': ['#e8c9a0', '#dba062', '#f0a030', '#ffe019'], 'amsterdam-corner': ['#ffcbb0', '#ff9a66', '#ff6a52', '#ffb92e'] };
const TONES = 13;
const CELL = 15; // metres of one tone at least
const tones = {};
const tonesOf = (bike        ) => (tones[bike] ??= Array.from({ length: TONES }, (_, i) => {
  const at = (i / (TONES - 1)) * (PAINTS[bike].length - 1);
  const k = Math.min(PAINTS[bike].length - 2, Math.floor(at));
  return mix(PAINTS[bike][k], PAINTS[bike][k + 1], at - k);
}));

// The city from above
export class MapView {
                                                                                                                                         
                                                                                                                                                                    
                                                                                                                                                               
                                                                

  // `town` has the water, the parks and the real houses.
  constructor() {
    this.town = null;
    this.cx = null;
    this.s = 0.2; // pixels per metre
    this.close = null; // the next junction to choose at, or the bike: closer to it, with both in view
    this.time = 0; // of the last picture
    this.ahead = null; // a spot further along the way
    this.lean = [0, 0]; // pixels the map leans towards it, so that the next lights are in view early
    this.taken = []; // boxes on the screen that signs already use
    this.rush = 0; // how strong the glow behind the bike is, from 0 to 1
    this.signs = []; // the ways to choose from, as { to, x, y } on the screen
  }

  // mode is 'free', 'follow' the bike, or 'whole' for a list of points to fit in.
  aim(mode, spot, points, w, h, dt        ) {
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    let to = [this.cx, this.cy, this.s];
    if (mode !== 'free') this.goal = null;
    else if (this.goal) to = this.goal;
    if (mode === 'follow') {
      const s = Math.max(0.42, Math.min(0.6, w / 900));
      const [dx, dy] = this.ahead ? [this.ahead.x - spot.x, this.ahead.y - spot.y] : [0, 0];
      const far = Math.hypot(dx, dy) || 1;
      const k = 1 - Math.exp(-dt * 1.2); // slowly, or the map would sway at every bend
      this.lean = [dx, dy].map((v, i) => this.lean[i] + ((v / far) * Math.min(far * s, 60) - this.lean[i]) * k);
      const [top, bottom] = this.free();
      to = [spot.x + this.lean[0] / s, spot.y + (this.lean[1] + (h - top - bottom) / 2) / s, s];
    }
    if (mode === 'follow' && this.close) {
      const s = Math.max(0.8, Math.min(1.1, w / 430));
      const [dx, dy] = [this.close[0] - spot.x, this.close[1] - spot.y];
      const lean = Math.min(0.5, 70 / s / (Math.hypot(dx, dy) || 1));
      const [top, bottom] = this.free();
      to = [spot.x + dx * lean, spot.y + dy * lean + (h - top - bottom) / 2 / s, s];
    }
    if (mode === 'follow' && this.far) to[2] *= 0.45; // from higher up, or the city would rush past
    if (mode === 'whole') to = this.fitting(points);
    this.want = mode === 'free' && !this.goal ? null : to;
    const k = this.cx === null ? 1 : 1 - Math.exp(-dt * (mode === 'follow' ? 6 : 3.5));
    if (this.cx === null) [this.cx, this.cy, this.s] = to;
    this.cx += (to[0] - this.cx) * k;
    this.cy += (to[1] - this.cy) * k;
    this.s *= (to[2] / this.s) ** (k * 0.8);
  }

  // The part of the screen between the displays while riding, from top to bottom
  free() {
    return [120, this.h - 235];
  }

  // Centre and scale that show all points between the displays, which take `top` and `bottom` pixels
  fitting(points, most = 1, [top, bottom]        = [Math.min(215, this.h * 0.34), Math.min(280, this.h * 0.47)]) {
    const { w, h } = this;
    const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const s = Math.min(most, (w * 0.8) / (x1 - x0 || 1), (h - top - bottom) / (y1 - y0 || 1));
    return [(x0 + x1) / 2, (y0 + y1) / 2 + (bottom - top) / 2 / s, s];
  }

  px(x        ) {
    return this.w / 2 + (x - this.cx) * this.s;
  }

  py(y        ) {
    return this.h / 2 + (y - this.cy) * this.s;
  }

  toWorld(px        , py        ) {
    return [this.cx + (px - this.w / 2) / this.s, this.cy + (py - this.h / 2) / this.s];
  }

  pan(dx        , dy        ) {
    this.goal = null;
    this.cx -= dx / this.s;
    this.cy -= dy / this.s;
  }

  zoom(k        , px        , py        ) {
    this.goal = null;
    const [x, y] = this.toWorld(px, py);
    this.s = Math.max(0.02, Math.min(2.5, this.s * k));
    const [u, v] = this.toWorld(px, py);
    this.cx += x - u;
    this.cy += y - v;
  }

  draw(c     , { city, route, ride, spot, clock, time, hint, planning, pen, grab, ghost, record, jokers, choosing, turns, picking, looking, opening, card }     ) {
    this.signs = [];
    if (opening) return this.open(c, opening, { city, route, ride, spot, time });
    this.base(c, city, time, ride.mass);
    this.taken = [];
    if (picking) {
      this.names.draw(c, this, city, false, true);
      return this.picked(c, city, picking);
    }
    drawFlood(c, this, city, clock);
    if (city.canals) drawIce(c, this, city, clock, time);
    if (city.parties) drawParty(c, this, city, clock, time);
    const at = moment(city, route, ride, clock, time); // the second that moving things are shown at
    drawGround(c, this, city, at);
    drawEvents(c, this, city, clock, time);
    this.lights(c, city);
    if (record) this.trail(c, record.route);
    drawFerry(c, this, city, route);
    if (city.practice && planning && !route.complete) this.dots(c, city);
    if (city.dots) drawLanes(c, this, city);
    this.way(c, route, ride);
    this.glow(c, route, ride, !planning && ride.mode === 'ride', time);
    this.painted(c, route, ride);
    if (city.dots) drawDots(c, this, city, route, ride);
    drawBoats(c, this, city, ride);
    this.boosts(c, route);
    const moving = !planning && ride.mode === 'ride';
    if (moving && !this.far && !ride.mass) this.countdown(c, city, route, ride, clock);
    const lost = this.stops(c, city, route, ride, city.waves ? at : clock);
    if (looking) this.losses(c, looking.waits.map(([n, s]) => ({ x: this.px(city.nodes[n][0]), y: this.py(city.nodes[n][1]), s })), C.best);
    if (hint > 0 && !city.stops.size) this.hint(c, city, hint, time);
    const [gx, gy] = city.roam ? [-99, -99] : [this.px(city.nodes[city.goal][0]), this.py(city.nodes[city.goal][1])];
    c.font = `700 14px ${FONT}`;
    const wide = c.measureText(goalText(city)).width / 2 + 9;
    this.taken = [[gx - 20, gy - 46, gx + 20, gy + 2], [gx - wide, gy + 2, gx + wide, gy + 26]];
    drawSights(c, this, city, route, ride, !planning && ride.mode === 'ride');
    if (city.groups.size) drawCorners(c, this, city, route, ride);
    if (city.dots) drawLaneSigns(c, this, city, ride);
    drawNews(c, this, city, clock, time, route, ride);
    drawSky(c, this, city, route, ride, clock, at, time);
    this.treats(c, city, route, ride, choosing, !planning && ride.mode === 'ride');
    if (BIKES[ride.bike].docks && !looking && !choosing) this.docks(c, city, route);
    if (city.parties) drawParties(c, this, city, clock);
    if (city.canals) drawThaw(c, this, city, clock, route, ride, moving);
    if (!choosing) this.losses(c, lost, C.red);
    this.names.draw(c, this, city, false, true);
    this.target(c, city, looking ? [90, 60] : planning ? [125, 190] : [160, 245]);
    if (ghost) this.rival(c, ghost, ride.clock);
    if (pen && !route.complete) this.pencil(c, city.nodes[route.end], pen);
    if (planning && !route.complete) this.tip(c, city.nodes[route.end], time);
    if (card) this.about(c, route, card, time);
    if (city.groups.size) {
      drawGroups(c, this, city, ride);
      drawCrew(c, this, city, ride, route, spot, time);
    }
    this.bike(c, city, route, ride, spot, time);
    this.offers(c, route, jokers, time);
    this.arrows(c, city, ride, turns);
    if (ghost) {
      // Its name plate stays readable when both ride side by side.
      const at = ghost.route.point(ghost.at(ride.clock));
      const [x, y] = [this.px(at.x), this.py(at.y) - 44];
      c.font = `700 13px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = C.best;
      slant(c, x - 20, y - 10, 40, 20);
      c.moveTo(x - 5, y + 9);
      c.lineTo(x, y + 16);
      c.lineTo(x + 5, y + 9);
      c.fill();
      c.fillStyle = '#fff';
      c.fillText('Best', x, y + 1);
    }
    if (grab) {
      disc(c, ...(grab                    ), 26, 'rgba(18,17,28,.22)');
      disc(c, ...(grab                    ), 13, C.line);
      disc(c, ...(grab                    ), 9, C.route);
    }
  }

  // While the city appears, only the bike is there already. The goal's pin drops in later.
  open(c     , opening, { city, route, ride, spot, time }) {
    this.tiles ??= new Tiles();
    opening.draw(c, this);
    const { pin } = opening;
    if (pin > 0 && !city.roam) {
      c.save();
      c.globalAlpha = Math.min(1, pin * 2);
      c.translate(0, -90 * (1 - pin) ** 2);
      this.target(c, city, [125, 190]);
      c.restore();
    }
    this.bike(c, city, route, ride, spot, time);
  }

  ground(city      ) { return looks(city.look).ground; }

  // The city itself comes in tiles, painted in the background. Names lie on top, so that they never blur.
  base(c     , city      , time        , free = false) {
    this.tiles ??= new Tiles();
    const still = Math.abs(this.s / this.last - 1) < 0.002;
    this.last = this.s;
    c.fillStyle = this.ground(city);
    c.fillRect(0, 0, this.w, this.h);
    this.tiles.draw(c, this, this.town);
    this.fade(c, city);
    if (!free) drawCars(c, this, city, time); // the streets are held for a critical mass
    (this.names ??= new Names()).draw(c, this, city, still);
  }

  // The city ends softly where the map does. Parks and water go on for a few metres more, those are covered.
  fade(c, city      ) {
    const colour = this.ground(city);
    const [wide, over] = [Math.max(40, 260 * this.s), 1 + 70 * this.s];
    const [x0, y0, x1, y1] = [this.px(0), this.py(0), this.px(city.size[0]), this.py(city.size[1])];
    for (const [seen, x, y, u, v] of [[x0 > -wide, x0, 0, 1, 0], [x1 < this.w + wide, x1, 0, -1, 0], [y0 > -wide, 0, y0, 0, 1], [y1 < this.h + wide, 0, y1, 0, -1]]         ) {
      if (!seen) continue;
      const g = c.createLinearGradient(x, y, x + u * wide, y + v * wide);
      g.addColorStop(0, colour);
      g.addColorStop(1, `${colour}00`);
      c.fillStyle = g;
      if (u) c.fillRect(Math.min(x - over, x + u * wide), 0, wide + over, this.h);
      else c.fillRect(0, Math.min(y - over, y + v * wide), this.w, wide + over);
    }
  }

  // Small dots from further away, little traffic lights from close by
  lights(c     , city      ) {
    if (this.s < 0.16) return;
    const close = this.s >= 0.34;
    const { lamp } = looks(city.look);
    c.globalAlpha = Math.min(1, (this.s - 0.16) / 0.03);
    for (const n of city.lights.keys()) {
      const [x, y] = [this.px(city.nodes[n][0]), this.py(city.nodes[n][1])];
      if (x < -9 || y < -9 || x > this.w + 9 || y > this.h + 9) continue;
      if (close) signal(c, x, y, Math.min(1.15, 0.7 + this.s * 0.5)); else dot(c, x, y, 1.9, lamp);
    }
    c.globalAlpha = 1;
  }

  // The parts of the way from metre `from` to `to` that lie in view, as [start, end]
  seen(route       , from        , to        ) {
    const out = [];
    const rim = 20 / this.s;
    const [x0, y0] = this.toWorld(0, 0);
    const [x1, y1] = this.toWorld(this.w, this.h);
    for (const { start, length, street: { box } } of route.legs) {
      const [a, b] = [Math.max(from, start), Math.min(to, start + length)];
      if (a >= b || box[0] > x1 + rim || box[2] < x0 - rim || box[1] > y1 + rim || box[3] < y0 - rim) continue;
      if (out.length && a - out.at(-1)[1] < 0.01) out.at(-1)[1] = b;
      else out.push([a, b]);
    }
    return out;
  }

  stretch(c     , route       , from        , to        ) {
    const p = route.point(from);
    c.moveTo(this.px(p.x), this.py(p.y));
    for (const leg of route.legs) {
      const { pts, at, length } = leg.street;
      if (leg.start + length <= from) continue;
      if (leg.start >= to) break;
      for (let k = 0; k < pts.length; k++) {
        const i = leg.forward ? k : pts.length - 1 - k;
        const d = leg.start + (leg.forward ? at[i] : length - at[i]);
        if (d > from && d < to) c.lineTo(this.px(pts[i][0]), this.py(pts[i][1]));
      }
    }
    const q = route.point(to);
    c.lineTo(this.px(q.x), this.py(q.y));
  }

  // Only what is in view gets drawn. Dashes count from metre `from` all the same.
  line(c     , route       , from        , to        , colour, width, dash = null) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    const parts = this.seen(route, from, Math.min(to, route.length));
    if (!dash) {
      c.beginPath();
      for (const [a, b] of parts) this.stretch(c, route, a, b);
      return c.stroke();
    }
    c.setLineDash(dash);
    for (const [a, b] of parts) {
      c.lineDashOffset = (a - from) * this.s;
      c.beginPath();
      this.stretch(c, route, a, b);
      c.stroke();
    }
    c.setLineDash([]);
    c.lineDashOffset = 0;
  }

  // The way of the best ride so far, under the one being drawn
  trail(c     , route       ) {
    c.lineCap = c.lineJoin = 'round';
    for (const [colour, width] of [[C.line, 9], [C.best, 4]]) this.line(c, route, 0, route.length, colour, width);
  }

  way(c     , route       , ride      ) {
    if (!route.legs.length) return;
    c.lineCap = c.lineJoin = 'round';
    const line = (colour        , width        , from        , to        , dash ) => this.line(c, route, from, to, colour, width, dash);
    const all = route.length;
    const night = route.city.look === 'night';
    if (night) { // it glows
      c.globalAlpha = 0.16;
      for (const wide of [36, 26, 19]) line(C.route, wide, 0, all);
      c.globalAlpha = 1;
    } else line('rgba(18,17,28,.3)', 15.5, 0, all); // a soft edge, so that the way lies on top of the city
    line(C.line, 13.5, 0, all);
    // A green rim where the street has something for bikes
    const { bikes } = looks(route.city.look);
    for (const l of route.legs) if (l.street.extra) line(bikes.route, 13.5, l.start, l.start + l.length);
    line(C.line, 10, 0, all);
    line(C.route, 8, 0, all);
    c.lineCap = 'butt';
    for (const l of route.legs) if (l.street.stones) line('rgba(255,255,255,.5)', 8, l.start, l.start + l.length, [1.6, 3.4]);
    this.points(c, route);
    for (const [a, b] of route.smooths) line(C.glow, 8, a, b);
    for (const [a, b] of route.winds) line(C.wind, 8, a, b);
  }

  // Little arrows on the way, always at the same spots
  points(c     , route       ) {
    const apart = 2 ** Math.round(Math.log2(46 / this.s)); // metres, in steps, so that they stay while the map moves
    c.strokeStyle = C.onRoute;
    c.lineWidth = 1.8;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    for (const [a, b] of this.seen(route, 0, route.length)) for (let d = Math.max(1, Math.ceil(a / apart)) * apart; d < b; d += apart) {
      const [p, q] = [route.point(d - 6), route.point(d + 6)];
      const long = Math.hypot(q.x - p.x, q.y - p.y);
      if (long < 10) continue; // not in a corner
      const [u, v] = [(q.x - p.x) / long, (q.y - p.y) / long];
      const [x, y] = [this.px((p.x + q.x) / 2), this.py((p.y + q.y) / 2)];
      c.moveTo(x - 1.6 * u - 2.5 * v, y - 1.6 * v + 2.5 * u);
      c.lineTo(x + 1.4 * u, y + 1.4 * v);
      c.lineTo(x - 1.6 * u + 2.5 * v, y - 1.6 * v - 2.5 * u);
    }
    c.stroke();
  }

  // The bike paints its streets: pale where it was slow, warm where it was fast. The paint spreads a little
  // and then stays as it is.
  painted(c     , route       , ride      ) {
    if (ride.d <= 1) return;
    const tones = tonesOf(ride.bike);
    const parts = this.seen(route, 0, ride.d);
    const wide = Math.max(9, Math.min(15, this.s * 24)); // about as wide as the street
    c.lineCap = c.lineJoin = 'round';
    for (const rim of [4, 0]) {
      for (const [from, to] of parts) {
        for (let a = from; a < to; ) {
          // One stroke for as long as the colour stays the same and the paint has spread
          const cell = Math.floor(a / CELL + 1e-6);
          const level = this.pace(ride, cell);
          let end = cell + 1;
          const dry = (n        ) => ride.d - n * CELL > 90;
          while (dry(end + 1) && end * CELL < to && this.pace(ride, end) === level) end++;
          const b = Math.min(to, end * CELL);
          const spread = Math.min(1, (ride.d - (a + b) / 2) / 70);
          c.strokeStyle = rim ? C.line : tones[level];
          c.lineWidth = 8 + (wide - 8) * (dry(end) ? 1 : spread) + rim;
          c.beginPath();
          this.stretch(c, route, a, b);
          c.stroke();
          a = b;
        }
      }
    }
  }

  // How fast the bike was in a piece of its way, as a number of a tone. Once known it never changes.
  pace(ride      , cell) {
    const { trace } = ride;
    if (this.paces?.trace !== trace) this.paces = { trace, list: [], second: 0 };
    const { list } = this.paces;
    while (list.length <= cell && trace.at(-1) > (list.length + 1) * CELL + 12) {
      const middle = (list.length + 0.5) * CELL;
      while (trace[this.paces.second + 1] < middle) this.paces.second++;
      const [a, b] = [Math.max(0, this.paces.second - 1), Math.min(trace.length - 1, this.paces.second + 2)];
      const kmh = ((trace[b] - trace[a]) / (b - a)) * 3.6;
      list.push(Math.round(Math.max(0, Math.min(1, (kmh - 8) / 28)) * (TONES - 1)));
    }
    return list[Math.min(cell, list.length - 1)] ?? 0;
  }

  // A soft glow behind the bike, longer and stronger the faster it is
  glow(c     , route       , ride      , moving, time        ) {
    const speed = moving ? Math.max(0, Math.min(1, (ride.v * 3.6 - 14) / 22)) : 0;
    this.rush += (speed - this.rush) * (1 - Math.exp(Math.min(0, this.time - time) * 5));
    if (this.rush < 0.03) return;
    c.lineCap = c.lineJoin = 'round';
    c.globalAlpha = 0.13 * this.rush;
    const long = (30 + 90 * this.rush) / this.s;
    for (const k of [1, 0.75, 0.5, 0.25]) this.line(c, route, Math.max(0, ride.d - long * k), ride.d, tonesOf(ride.bike).at(-1), 48 - 16 * k);
    c.globalAlpha = 1;
  }

  boosts(c     , route       ) {
    for (const b of route.boosts) {
      if (b.kind === 'light') continue;
      const p = route.point(route.leg(b.from, b.to).start + b.at);
      badge(c, this.px(p.x), this.py(p.y), 15, b.kind, C.glow);
    }
  }

  // A traffic light that stays green
  lamp(c     , x        , y        ) {
    c.fillStyle = C.line;
    c.beginPath();
    c.roundRect(x - 12, y - 19, 24, 38, 9);
    c.fill();
    c.fillStyle = C.ink;
    c.beginPath();
    c.roundRect(x - 9.5, y - 16.5, 19, 33, 8);
    c.fill();
    disc(c, x, y - 7.5, 4.6, '#565b70');
    disc(c, x, y + 6, 6.4, C.green);
  }

  // Where a joker helps on this way, the best spots first. In a pause there are three hints; `choosing`
  // shows all that fit, with the seconds each saves.
  offers(c     , route       , jokers, time        ) {
    this.spots = [];
    for (const joker of jokers) {
      const p = route.point(joker.d);
      const [x, y] = [this.px(p.x), this.py(p.y)];
      if (x < 24 || x > this.w - 24 || y < 170 || y > this.h - 270) continue;
      if (this.spots.some((s) => Math.abs(s.x - x) < 52 && Math.abs(s.y - y) < 50)) continue;
      this.spots.push({ x, y, offer: joker.offer, joker });
    }
    this.spots.forEach(({ x, y, joker }, i) => {
      const r = 17 + Math.sin(time * 4 + i);
      badge(c, x, y, r, joker.kind, '#fff');
      c.font = `700 13px ${FONT}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = C.ink;
      slant(c, x - 21, y + 15, 42, 19);
      c.fill();
      c.fillStyle = C.glow;
      c.fillText(`−${joker.saves} s`, x, y + 25);
    });
  }

  // The joker spot under a fingertip
  jokerAt(x        , y        ) {
    return this.spots?.find((s) => Math.abs(s.x - x) < 25 && y - s.y > -25 && y - s.y < 36);
  }

  // Around the next light on the way: how long it stays as it is
  countdown(c     , city      , route       , ride      , clock        ) {
    const leg = route.legs.slice(ride.now).find((l) => l.light);
    if (!leg || route.greens.has(leg.to) || leg.start + leg.length - ride.d > 450) return;
    const phase = city.phase(leg.to, leg.street, clock);
    if (!phase) return;
    const [x, y] = [this.px(city.nodes[leg.to][0]), this.py(city.nodes[leg.to][1])];
    disc(c, x, y, 18, C.line);
    c.strokeStyle = C[city.signal(leg.to, leg.street, clock)];
    c.lineWidth = 5;
    c.lineCap = 'butt';
    c.beginPath();
    c.arc(x, y, 13.5, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * phase.left) / phase.of);
    c.stroke();
  }

  // A light: a dot from far away. From close by the place of the lamp says it too, for everyone who can't tell red from green.
  signal(c     , x        , y        , r        , colour        ) {
    if (r <= 6) {
      disc(c, x, y, r, C.ink);
      disc(c, x, y, r - 1.3, C[colour]);
      return;
    }
    const k = r / 7.5;
    c.fillStyle = C.ink;
    c.beginPath();
    c.roundRect(x - 6.5 * k, y - 11.5 * k, 13 * k, 23 * k, 5 * k);
    c.fill();
    for (const [i, each] of ['red', 'yellow', 'green'].entries()) {
      const on = each === colour;
      disc(c, x, y + (i - 1) * 6.2 * k, (on ? 4.3 : 1.7) * k, on ? C[each] : '#5b6074');
    }
  }

  // A light that isn't for bikes that go this way: a green disc with a tick, which never changes
  past(c     , x        , y        , r        ) {
    disc(c, x, y, r + 1.5, '#fff');
    disc(c, x, y, r, '#00915f');
    if (r < 5) return;
    const k = r / 7.5;
    c.strokeStyle = '#fff';
    c.lineWidth = 2.2 * k;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(x - 3.6 * k, y + 0.2 * k);
    c.lineTo(x - 1 * k, y + 2.9 * k);
    c.lineTo(x + 3.8 * k, y - 2.8 * k);
    c.stroke();
  }

  // The lights on the way, as this rider meets them
  stops(c     , city      , route       , ride      , clock        ) {
    const lost = [];
    const waits = ride.clock ? ride.waits : ride.before;
    const r = Math.max(4, Math.min(7.5, 3 + this.s * 25));
    const free = city.groups.size && !ride.clock && route.legs.length ? foresee(route, ride.bike).free : Infinity; // for whom drew a critical mass, the lights behind it are green
    for (const [i, leg] of route.legs.entries()) {
      if (!leg.light && !(leg.pass && city.lights.has(leg.to))) continue;
      const [x, y] = [this.px(city.nodes[leg.to][0]), this.py(city.nodes[leg.to][1])];
      if (leg.pass) {
        this.past(c, x, y, r);
        continue;
      }
      if (route.greens.has(leg.to)) {
        this.lamp(c, x, y);
        continue;
      }
      const colour = i >= free || (ride.mass && leg.start + leg.length > ride.d) ? 'green' : city.signal(leg.to, leg.street, clock);
      this.signal(c, x, y, r, colour);
      const s = waits?.get(leg.to);
      if (!s) continue;
      const close = lost.find((l) => Math.abs(l.x - x) < 56 && Math.abs(l.y - y) < 24);
      if (close) close.s += s;
      else lost.push({ x, y, s });
    }
    return lost;
  }

  // The seconds lost at red lights: { x, y, s }
  losses(c     , lost, colour        ) {
    c.font = `700 14px ${FONT}`;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    for (const { x, y, s } of lost) {
      if (s < 1) continue;
      const label = `+${Math.round(s)} s`;
      const wide = c.measureText(label).width + 12;
      const box = ([u, v]       ) => [u, v - 11, u + wide, v + 10];
      const spots = [[x + 13, y], [x - 13 - wide, y], [x - wide / 2, y - 24], [x - wide / 2, y + 24], [x + 13, y + 22], [x - 13 - wide, y + 22], [x + 13, y - 22], [x - wide / 2, y + 40]];
      const [u, v] = spots.find((spot) => spot[0] > 4 && spot[0] + wide < this.w - 4 && this.room(box(spot))) ?? spots[0];
      this.taken.push(box([u, v]));
      c.fillStyle = colour;
      slant(c, u + 2, v - 11, wide - 4, 21);
      c.fill();
      c.fillStyle = '#fff';
      c.fillText(label, u + 6, v + 1);
    }
  }

  // Whether a box on the screen is still free of signs
  room([x0, y0, x1, y1]       ) {
    return !this.taken.some((t) => x0 < t[2] && x1 > t[0] && y0 < t[3] && y1 > t[1]);
  }

  // Pastries, with the seconds each takes off. One on the way is ringed, an eaten one fades.
  treats(c     , city      , route       , ride      , choosing, moving) {
    const labels = [];
    // Those on the way first: where it gets tight, the others are small and without their seconds.
    const planned = new Set(route.nodes);
    for (const [n, worth] of [...city.treats].sort(([a], [b]) => (planned.has(b)       ) - (planned.has(a)       ))) {
      const [x, y] = [this.px(city.nodes[n][0]), this.py(city.nodes[n][1])];
      if (x < -40 || y < -40 || x > this.w + 40 || y > this.h + 40) continue;
      if (moving && !planned.has(n) && !city.roam) continue;
      const r = this.room([x - 15, y - 15, x + 15, y + 15]) ? 15 : 10;
      this.taken.push([x - r, y - r, x + r, y + r]);
      c.save();
      if (choosing || ride.got.has(n)) c.globalAlpha = 0.35;
      disc(c, x, y, r + 2.5, planned.has(n) ? C.route : C.ink);
      disc(c, x, y, r, C.line);
      c.translate(x, y);
      c.scale(r * 0.72, r * 0.72);
      drawTreat(c, city.of);
      c.restore();
      if (!choosing && !ride.got.has(n) && r === 15) labels.push([n, worth, x, y]);
    }
    c.font = `700 13px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const [n, worth, x, y] of labels) {
      const box = [x - 21, y + 15, x + 21, y + 31];
      if (!this.room(box)) continue;
      this.taken.push(box);
      c.fillStyle = planned.has(n) ? C.route : C.ink;
      slant(c, x - 20, y + 13, 40, 18);
      c.fill();
      c.fillStyle = planned.has(n) ? C.onRoute : C.line;
      c.fillText(`${city.roam ? '»' : '−'} ${worthOn(ride.bike, worth)} s`.replace('− ', '−'), x, y + 23);
    }
  }

  // Where the Paris bike gets its sprints: a post with an arrow, in the bike's colour on the way
  docks(c     , city      , route       ) {
    const planned = new Set(route.nodes);
    // With a goal, only those that are no big detour
    if (!city.roam && this.near?.city !== city) {
      const from = city.distances(city.start);
      this.near = { city, docks: [...city.docks].filter((n) => from[n] + city.home[n] < city.shortest + 900) };
    }
    for (const n of city.roam ? city.docks : this.near.docks) {
      const [x, y] = [this.px(city.nodes[n][0]), this.py(city.nodes[n][1])];
      if (x < -20 || y < -20 || x > this.w + 20 || y > this.h + 20) continue;
      const on = planned.has(n);
      const r = on ? 9 : 6.5;
      if (!this.room([x - r, y - r, x + r, y + r])) continue;
      this.taken.push([x - r, y - r, x + r, y + r]);
      c.fillStyle = C.line;
      c.beginPath(); c.roundRect(x - r - 1.5, y - r - 1.5, 2 * r + 3, 2 * r + 3, 5); c.fill();
      c.fillStyle = on ? C.route : C.best;
      c.beginPath(); c.roundRect(x - r, y - r, 2 * r, 2 * r, 4); c.fill();
      c.strokeStyle = on ? C.onRoute : C.line;
      c.lineWidth = r * 0.28;
      c.lineCap = c.lineJoin = 'round';
      for (const k of [-0.45, 0.1]) { c.beginPath(); c.moveTo(x + k * r, y - 0.45 * r); c.lineTo(x + (k + 0.42) * r, y); c.lineTo(x + k * r, y + 0.45 * r); c.stroke(); }
    }
  }

  // The best ride so far, riding along
  rival(c     , ghost, clock        ) {
    const d = ghost.at(clock);
    const [p, q, at] = [ghost.route.point(d - 15), ghost.route.point(d + 30), ghost.route.point(d)];
    const k = 17;
    c.save();
    c.translate(this.px(at.x), this.py(at.y));
    c.globalAlpha = 0.6;
    c.scale(k, k);
    topRider(c, ghost.bike, d, Math.atan2(q.y - p.y, q.x - p.x));
    c.restore();
  }

  // An arrow stands for the goal when it is off the map or behind the displays, `top` and `bottom` pixels high.
  target(c, city      , [top, bottom]) {
    if (city.roam) return;
    const [gx, gy] = city.nodes[city.goal];
    let [x, y] = [this.px(gx), this.py(gy)];
    const out = x < 20 || x > this.w - 20 || y < top || y > this.h - bottom + 20;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (out) {
      // An arrow at the edge shows where the goal lies.
      const a = Math.atan2(y - this.h / 2, x - this.w / 2);
      x = Math.max(34, Math.min(this.w - 34, x));
      y = Math.max(top, Math.min(this.h - bottom, y));
      c.save();
      c.translate(x, y);
      c.rotate(a);
      disc(c, 0, 0, 19, C.line);
      disc(c, 0, 0, 16.5, C.pin);
      c.fillStyle = C.line;
      c.beginPath();
      c.moveTo(10, 0);
      c.lineTo(-5, -8);
      c.lineTo(-5, 8);
      c.fill();
      c.restore();
      return;
    }
    // A red pin, as on every map, with a flag
    c.fillStyle = 'rgba(18,17,28,.25)';
    c.beginPath();
    c.ellipse(x + 1, y, 8, 3, 0, 0, 7);
    c.fill();
    for (const [colour, r, end] of [[C.line, 19, 3], [C.pin, 16.5, 0]]         ) {
      c.fillStyle = colour;
      c.beginPath();
      c.moveTo(x, y + end);
      c.arc(x, y - 27, r, Math.PI * 0.86, Math.PI * 2.14);
      c.fill();
    }
    c.fillStyle = C.line;
    c.fillRect(x - 5.5, y - 36, 2.4, 18);
    c.beginPath();
    c.moveTo(x - 3.1, y - 36);
    c.lineTo(x + 8.5, y - 31);
    c.lineTo(x - 3.1, y - 26);
    c.fill();
    tag(c, goalText(city), x, y + 14, this.w);
  }

  // The ways on from the next junction, `turns`. The one the bike will take is filled.
  arrows(c     , city      , ride      , turns) {
    const leg = ride.route.legs[turns];
    if (!leg) return;
    const [x, y] = [this.px(city.nodes[leg.to][0]), this.py(city.nodes[leg.to][1])];
    const [top, bottom] = this.free();
    if (x < 0 || x > this.w || y < top - 20 || y > bottom + 20) return; // too far away still
    const ways = ride.ways(turns);
    // Two ways close together move apart until a finger can tell them.
    const angles = ways.map((w) => w.angle);
    const apart = 0.8;
    for (let k = 0; k < 6; k++) for (let i = 1; i < angles.length; i++) {
      const miss = apart - (ways[i].turn + angles[i] - ways[i].angle - ways[i - 1].turn - angles[i - 1] + ways[i - 1].angle);
      if (miss > 0) { angles[i - 1] -= miss / 2; angles[i] += miss / 2; }
    }
    ways.forEach((w, i) => {
      const u = Math.max(26, Math.min(this.w - 26, x + Math.cos(angles[i]) * 56));
      const v = Math.max(top + 22, Math.min(bottom - 22, y + Math.sin(angles[i]) * 56));
      this.signs.push({ to: w.to, x: u, y: v });
      disc(c, u, v, 21, C.line);
      disc(c, u, v, 18.5, w.chosen ? C.route : C.ink);
      c.save();
      c.translate(u, v);
      c.rotate(w.angle);
      c.strokeStyle = w.chosen ? C.onRoute : '#fff';
      c.lineWidth = 4;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-8, 0);
      c.lineTo(8, 0);
      c.moveTo(2, -6.5);
      c.lineTo(8.5, 0);
      c.lineTo(2, 6.5);
      c.stroke();
      c.restore();
    });
  }

  // The arrow under a fingertip
  signAt(x        , y        ) {
    const near = (s) => Math.hypot(s.x - x, s.y - y);
    const best = this.signs.reduce((a, b) => (a && near(a) <= near(b) ? a : b), null);
    return best && near(best) < 32 ? best : null;
  }

  // The start of the player's own challenge, while they look for its end
  picked(c, city      , { start, street }) {
    if (street) { // the one to choose a spot on
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      for (const { pts } of street.streets) pts.forEach((p, i) => (i ? c.lineTo : c.moveTo).call(c, this.px(p[0]), this.py(p[1])));
      for (const [colour, width] of [[C.line, 13], [C.route, 8]]) { c.strokeStyle = colour; c.lineWidth = width; c.stroke(); }
    }
    if (start === null) return;
    const [x, y] = city.nodes[start];
    disc(c, this.px(x), this.py(y), 15, C.line);
    disc(c, this.px(x), this.py(y), 11, C.route);
    tag(c, 'Start', this.px(x), this.py(y) + 28, this.w);
  }

  // From the end of the way to the fingertip
  pencil(c     , p, [x, y]) {
    c.strokeStyle = C.route;
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.setLineDash([1, 9]);
    c.beginPath();
    c.moveTo(this.px(p[0]), this.py(p[1]));
    c.lineTo(x, y);
    c.stroke();
    c.setLineDash([]);
  }

  // Where drawing carries on
  tip(c     , p, time        ) {
    const r = 13 + Math.sin(time * 4) * 3;
    disc(c, this.px(p[0]), this.py(p[1]), r + 4, C.line);
    disc(c, this.px(p[0]), this.py(p[1]), r, C.route);
  }

  hint(c     , city      , alpha, time        ) {
    const leg = city.best.map((n) => city.nodes[n]);
    const t = Math.min(1, (time % 2.6) / 2);
    let left = Math.min(110 / this.s, city.shortest * 0.2) * t;
    const pts = [leg[0]];
    for (let i = 1; i < leg.length && left > 0; i++) {
      const d = Math.hypot(leg[i][0] - leg[i - 1][0], leg[i][1] - leg[i - 1][1]);
      const k = Math.min(1, left / d);
      pts.push([leg[i - 1][0] + (leg[i][0] - leg[i - 1][0]) * k, leg[i - 1][1] + (leg[i][1] - leg[i - 1][1]) * k]);
      left -= d;
    }
    c.save();
    c.globalAlpha = alpha;
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = C.route;
    c.lineWidth = 7;
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo : c.moveTo).call(c, this.px(p[0]), this.py(p[1])));
    c.stroke();
    const [x, y] = pts.at(-1);
    disc(c, this.px(x), this.py(y), 24, 'rgba(18,17,28,.25)');
    disc(c, this.px(x), this.py(y), 13, '#fff');
    c.restore();
  }

  // The way to draw along on the first ride
  dots(c     , city      ) {
    c.save();
    c.setLineDash([0.1, 13]);
    c.lineCap = 'round';
    c.lineWidth = 7;
    c.strokeStyle = C.route;
    c.beginPath();
    for (let i = 1; i < city.best.length; i++) {
      const street = city.link(city.best[i - 1], city.best[i]);
      const pts = street.a === city.best[i - 1] ? street.pts : [...street.pts].reverse();
      for (const [k, p] of pts.entries()) (i === 1 && !k ? c.moveTo : c.lineTo).call(c, this.px(p[0]), this.py(p[1]));
    }
    c.stroke();
    c.restore();
  }

  // A ring around what the card of the first ride is about
  about(c     , route       , { id, spot }, time        ) {
    if (id === 'wind' || spot.to - spot.from > 1) return; // streets are easy enough to see
    const { x, y } = route.point(spot.from);
    c.strokeStyle = C.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(this.px(x), this.py(y), 27 + 3 * Math.sin(time * 5), 0, 7);
    c.stroke();
  }

  // The rider from above, smaller, without a plate. The bike and its light point where it rides.
  bike(c     , city      , route       , ride      , spot, time        ) {
    const [p, q] = route.legs.length ? [route.point(spot.d - 15), route.point(spot.d + 30)] : city.best.map((n) => ({ x: city.nodes[n][0], y: city.nodes[n][1] }));
    const to = Math.hypot(q.x - p.x, q.y - p.y) > 5 ? Math.atan2(q.y - p.y, q.x - p.x) : spot.angle;
    const turn = Math.atan2(Math.sin(to - this.heading), Math.cos(to - this.heading));
    this.heading = Number.isFinite(turn) && time > this.time ? this.heading + turn * (1 - Math.exp((this.time - time) * 14)) : to;
    this.time = time;
    const [x, y, k] = [this.px(spot.x), this.py(spot.y), Math.min(23, 17 + this.s * 10)];
    if (city.look === 'night') drawBeam(c, x, y, this.heading);
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    topRider(c, ride.bike, ride.travel, this.heading);
    if (ride.kilos) bundles(c, ride, this.heading);
    if (ride.parcels.length) boxes(c, ride, this.heading);
    c.restore();
  }
}

// The papers on the front of the bike, a smaller stack after each kiosk
// Parcels on the bike, in their colours
function boxes(c     , { parcels }, heading) {
  c.save();
  c.rotate(heading);
  for (const [i, colour] of parcels.entries()) {
    const at = (i - (parcels.length - 1) / 2) * 0.62;
    c.fillStyle = C.ink;
    c.fillRect(0.62, at - 0.34, 0.68, 0.68);
    c.fillStyle = colour;
    c.fillRect(0.69, at - 0.27, 0.54, 0.54);
  }
  c.restore();
}

function bundles(c     , { kilos }, heading) {
  c.save();
  c.rotate(heading);
  c.translate(0.95, 0);
  const wide = 0.4 + kilos * 0.035;
  c.fillStyle = C.ink;
  c.fillRect(-0.36, -wide / 2 - 0.07, 0.72, wide + 0.14);
  c.fillStyle = '#ffffff';
  c.fillRect(-0.29, -wide / 2, 0.58, wide);
  c.fillStyle = '#b98a5e'; // the string around them
  c.fillRect(-0.05, -wide / 2, 0.1, wide);
  c.restore();
}

const goalText = (city      ) => (city.stops.size ? `Finish · ${city.goalName}` : city.goalName);

// The sign of a joker: a green light, cobbles made flat, or wind
export function badge(c     , x        , y        , r, kind, colour        ) {
  disc(c, x, y, r + 2.5, C.ink);
  disc(c, x, y, r, colour);
  c.save();
  c.translate(x, y);
  c.scale(r / 15, r / 15);
  c.lineCap = 'round';
  if (kind === 'light') {
    c.fillStyle = C.ink;
    c.beginPath();
    c.roundRect(-5.5, -10, 11, 20, 4.5);
    c.fill();
    disc(c, 0, -4.5, 2.8, '#565b70');
    disc(c, 0, 4, 3.6, '#00c78b');
  } else if (kind === 'smooth') {
    c.fillStyle = C.cobble;
    c.beginPath();
    for (const [a, b] of [[-9, -8], [-2.5, -8], [4, -8], [-6, -1.5], [0.5, -1.5]]) c.roundRect(a, b, 5.4, 5, 1.6);
    c.fill();
    c.strokeStyle = C.ink;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-8, 7.5);
    c.lineTo(8, 7.5);
    c.stroke();
  } else {
    c.strokeStyle = '#2b3bff';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-9, -2.5);
    c.lineTo(3, -2.5);
    c.arc(3, -5.6, 3.1, Math.PI / 2, -Math.PI * 0.9, true);
    c.moveTo(-9, 2);
    c.lineTo(6, 2);
    c.arc(6, 5, 3, -Math.PI / 2, Math.PI * 0.8);
    c.moveTo(-9, 6.5);
    c.lineTo(-1, 6.5);
    c.stroke();
  }
  c.restore();
}

// A small disc, as a picture. Phones copy pictures much faster than they fill shapes.
const dots = new Map          ();
function dot(c     , x        , y        , r, colour        ) {
  if (!dots.has(colour)) dots.set(colour, canvas(48, 48, (g) => disc(g, 24, 24, 23, colour)));
  c.drawImage(dots.get(colour), x - (r * 24) / 23, y - (r * 24) / 23, (r * 48) / 23, (r * 48) / 23);
}

// A little traffic light, as a picture. All three lamps are on: it only says that there is one.
let post = null;
function signal(c     , x        , y        , k        ) {
  post ??= canvas(48, 72, (g) => {
    g.scale(4, 4);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.roundRect(1, 1, 10, 16, 3.4); g.fill();
    g.fillStyle = '#3a4152';
    g.beginPath(); g.roundRect(2, 2, 8, 14, 2.6); g.fill();
    for (const [i, colour] of ['#ff5a40', '#ffd23f', '#22c98a'].entries()) disc(g, 6, 5 + i * 4, 1.6, colour);
  });
  c.drawImage(post, x - 6 * k, y - 9 * k, 12 * k, 18 * k);
}

export function disc(c     , x        , y        , r, colour        ) {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}

// A name plate, kept inside the width `w`
export function tag(c     , text        , x        , y        , w) {
  c.font = `700 14px ${FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const wide = c.measureText(text).width;
  const at = Math.max(wide / 2 + 12, Math.min(w - wide / 2 - 12, x));
  c.fillStyle = C.ink;
  slant(c, at - wide / 2 - 7, y - 11, wide + 14, 22);
  c.fill();
  c.fillStyle = C.line;
  c.fillText(text, at, y + 1);
}

// The rider from above, about 2 units long
function topRider(c     , bike        , travel        , angle        ) {
  const paint = PAINT[bike];
  const line = (colour        , wide        , ...pts) => { c.strokeStyle = colour; c.lineWidth = wide; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo : c.moveTo).call(c, ...p)); c.stroke(); };
  const oval = (colour, x, y, a, b) => { c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };
  c.lineCap = c.lineJoin = 'round';
  // Its shadow on the street
  c.save(); c.translate(0.13, 0.2); c.rotate(angle); line('rgba(18,17,28,.28)', 0.2, [-1, 0], [1.02, 0]); oval('rgba(18,17,28,.28)', -0.05, 0, 0.5, 0.36); c.restore();
  c.rotate(angle);
  const beam = 'rgba(255,240,140,.55)';
  c.fillStyle = beam; c.beginPath(); c.moveTo(1, -0.07); c.lineTo(1.75, -0.36); c.quadraticCurveTo(1.92, 0, 1.75, 0.36); c.lineTo(1, 0.07); c.fill();
  // A white rim keeps it readable on any ground.
  line('#ffffff', 0.36, [-1, 0], [1, 0]);
  line('#ffffff', 0.3, [0.42, -0.46], [0.5, 0], [0.42, 0.46]);
  oval('#ffffff', -0.04, 0, 0.5, 0.46);
  line(paint.rear, 0.15, [-1, 0], [-0.42, 0]);
  line(paint.front, 0.15, [0.52, 0], [1, 0]);
  line(paint.dark, 0.17, [-0.5, 0], [0.56, 0]);
  line(paint.frame, 0.1, [-0.5, 0], [0.56, 0]);
  if (bike === 'berlin-cargo') { // the box ahead of the handlebar
    const box = (colour        , grow) => { c.fillStyle = colour; c.beginPath(); c.roundRect(0.6 - grow, -0.3 - grow, 0.62 + 2 * grow, 0.6 + 2 * grow, 0.08); c.fill(); };
    line('#ffffff', 0.3, [1.2, 0], [1.5, 0]);
    line(paint.front, 0.13, [1.2, 0], [1.5, 0]);
    box('#ffffff', 0.07); box(paint.frame, 0); box(paint.box, -0.06);
    for (const [x, y] of [[0.78, -0.12], [0.78, 0.12], [1.03, -0.12], [1.03, 0.12]]) { oval('#b5682a', x, y, 0.1, 0.1); oval('#ffffff', x, y, 0.045, 0.045); }
  }
  if (bike === 'amsterdam-corner') { // the basket of tulips ahead of the handlebar
    const box = (colour        , grow) => { c.fillStyle = colour; c.beginPath(); c.roundRect(0.56 - grow, -0.23 - grow, 0.4 + 2 * grow, 0.46 + 2 * grow, 0.08); c.fill(); };
    box('#ffffff', 0.07); box(paint.mark, 0); box('#009a6c', -0.06);
    for (const [x, y, colour] of [[0.67, -0.11, '#ff6db3'], [0.67, 0.12, '#ffe019'], [0.84, -0.12, '#ffe019'], [0.85, 0.11, '#ff6db3'], [0.76, 0, '#ffffff']]) oval(colour, x, y, 0.075, 0.075);
  }
  line('#12111c', 0.09, [0.38, -0.44], [0.5, -0.2], [0.5, 0.2], [0.38, 0.44]);
  if (!['berlin-cargo', 'amsterdam-corner'].includes(bike)) oval('#fff3b0', 0.66, 0, 0.09, 0.09);
  const pedal = Math.cos(travel * 1.1) * 0.15;
  for (const k of [-1, 1]) {
    line(RIDER.legs, 0.17, [-0.3, 0.12 * k], [0.08 + pedal * k, 0.2 * k]);
    line('#ffffff', 0.11, [0.09 + pedal * k, 0.2 * k], [0.19 + pedal * k, 0.2 * k]);
    line(RIDER.sleeve, 0.14, [-0.03, 0.27 * k], [0.2, 0.42 * k], [0.4, 0.38 * k]);
    oval(RIDER.skin, 0.42, 0.37 * k, 0.07, 0.07);
  }
  // Jacket, a bag in the colour of the bike's line, helmet
  c.fillStyle = RIDER.coat; c.beginPath(); c.moveTo(-0.42, -0.14); c.quadraticCurveTo(-0.24, -0.36, 0.02, -0.33); c.quadraticCurveTo(0.16, -0.18, 0.16, 0); c.quadraticCurveTo(0.16, 0.18, 0.02, 0.33); c.quadraticCurveTo(-0.24, 0.36, -0.42, 0.14); c.fill();
  c.fillStyle = 'rgba(160,60,20,.22)'; c.beginPath(); c.moveTo(-0.42, 0.02); c.lineTo(0.16, 0.02); c.quadraticCurveTo(0.14, 0.2, 0.02, 0.33); c.quadraticCurveTo(-0.24, 0.36, -0.42, 0.14); c.fill();
  c.fillStyle = LANE[bike].colour; c.beginPath(); c.roundRect(-0.4, -0.15, 0.3, 0.3, 0.08); c.fill();
  oval('#aab3c4', 0.13, 0.02, 0.215, 0.185);
  oval('#ffffff', 0.12, -0.02, 0.195, 0.165);
  line('#8d96a9', 0.035, [0.02, -0.07], [0.23, -0.05]);
  line('#8d96a9', 0.035, [0.02, 0.04], [0.23, 0.03]);
}
