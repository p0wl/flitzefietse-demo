// The chosen bike on the page to choose a ride: big, ridden, in its own colour, with the city passing behind it.
import { BLUE, GREEN, INK, ORANGE, PINK, RED, SKY, WHITE, YELLOW, skyline } from './art.js';
import { paint } from './draw.js';
import { canvas } from './props.js';
import { drawBike, drawRider } from './sprites.js';
                                      
                                      

// `sky` is what lies behind, with a leaning band and a corner on top of it. `pace` is in metres per second.
const LOOK = {
  dance: { sky: PINK, band: BLUE, corner: YELLOW, pace: 1.7 },
  swapfiets: { sky: YELLOW, band: PINK, corner: RED, pace: 1.95 },
  'berlin-cargo': { sky: BLUE, band: YELLOW, corner: RED, pace: 1.4 },
  'hamburg-wave': { sky: RED, band: ORANGE, corner: YELLOW, pace: 1.8 },
  'paris-station': { sky: GREEN, band: YELLOW, corner: PINK, pace: 1.8 },
  'amsterdam-corner': { sky: SKY, band: BLUE, corner: PINK, pace: 1.7 },
};
// Changing bikes, in seconds: the rider jumps off, turns once in the air and lands on the next bike, which has rolled in under
// them. From there the world of that bike opens like a ring.
const JUMP = 0.12;
const LAND = 0.74;
const OPEN = 0.5; // how long the ring takes
const END = 1.3;
const HIGH = 0.62; // metres of the jump
const NEAR = 0.7; // everything gets smaller meanwhile, so that jump and both bikes fit
const TALL = 1.98; // metres from the road to the top of the helmet, with some air

const part = (t, from        , to        ) => Math.max(0, Math.min(1, (t - from) / (to - from)));
const soft = (t) => t * t * (3 - 2 * t);
const luck = (n        ) => {
  const s = Math.sin(n * 91.7 + 4.1) * 9871.3;
  return s - Math.floor(s);
};

export class Stage {
                                                                                                                                                                

  constructor(bike        ) {
    this.bike = bike;
    this.last = null; // the bike the rider jumps off
    this.next = bike; // the one chosen, which waits for a jump that is going on
    this.since = 0; // seconds since the jump began
    this.travel = 0;
    this.pictures = new Map          ();
  }

  // `wait` seconds pass before the jump.
  show(bike        , wait = 0) {
    this.next = bike;
    this.wait = wait;
  }

  // The bike whose world is to be seen
  get world() { return this.last && this.since < LAND ? this.last : this.bike; }

  // `city` is null as long as its name is a secret.
  draw(c     , w, h, city      , dt        ) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Whoever taps again meanwhile doesn't want to wait.
    if (this.last) this.since += dt * (this.next === this.bike ? 1 : 2.2);
    if (this.since >= END) [this.last, this.since] = [null, 0];
    if (!this.last && this.next !== this.bike && (calm || (this.wait -= dt) <= 0)) {
      if (!calm) this.last = this.bike;
      this.bike = this.next;
    }
    if (!calm) this.travel += LOOK[this.world].pace * dt;
    const { last, bike, since: t } = this;
    const road = Math.max(12, h * 0.085);
    const k = Math.min((h - road) / TALL, w * 0.36); // points per metre
    // Right of the middle, as the speed stands on the left
    const spot = Math.max(w * 0.6, Math.min(w - k * 1.02, w * 0.72));
    const y = h - road;
    this.scene(c, w, h, k, road, this.world, city);
    if (!last) return this.rider(c, spot, y, k, bike, true);

    const opened = part(t, LAND, LAND + OPEN);
    if (t >= LAND && opened < 1) {
      // Still the last world outside the ring
      this.scene(c, w, h, k, road, last, city);
      const r = Math.hypot(Math.max(spot, w - spot), h) * (1 - (1 - opened) ** 2.2);
      c.save();
      c.beginPath();
      c.arc(spot, y, r, 0, 7);
      c.clip();
      this.scene(c, w, h, k, road, bike, city);
      c.restore();
      c.strokeStyle = INK;
      c.lineWidth = k * 0.09 * (1 - opened);
      c.beginPath();
      c.arc(spot, y, r, 0, 7);
      c.stroke();
    }

    const small = k * (1 - (1 - NEAR) * soft(part(t, 0, 0.24)) * (1 - soft(part(t, LAND + 0.06, END))));
    // Both bikes roll on by the same way, so they never touch.
    const roll = soft(part(t, JUMP + 0.02, LAND - 0.06));
    const way = Math.max(spot, w - spot) + small * 1.1;
    const crouch = Math.sin(part(t, 0, JUMP) * Math.PI) * 0.07;
    const after = t - LAND;
    const bounce = after > 0 ? 0.13 * Math.exp(-after * 9) * Math.cos(after * 26) : 0;
    if (roll < 1) this.rider(c, spot + way * roll, y, small, last, t < JUMP, crouch);
    if (roll > 0) this.rider(c, spot - way * (1 - roll), y, small, bike, t >= LAND, bounce);
    if (t >= JUMP && t < LAND) {
      const f = part(t, JUMP, LAND);
      const air = Math.min(1, Math.sin(f * Math.PI) * 1.6);
      c.save();
      c.translate(spot, y + small * 0.02);
      c.scale(small, small);
      c.translate(0, -4 * HIGH * f * (1 - f));
      // One turn backwards, around the belly
      c.translate(-0.15, -1.15);
      c.rotate(-2 * Math.PI * soft(part(f, 0.08, 0.92)));
      c.translate(0.15, 1.15);
      drawRider(c, last, bike, f, air, this.travel);
      c.restore();
    }
    if (after > 0 && after < 0.34) this.dust(c, spot, y, small, after / 0.34);
  }

  // What flies up where the wheels hit the road
  dust(c     , x        , y        , k        , f) {
    c.fillStyle = '#fff';
    c.globalAlpha = 1 - f;
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;
      const far = (0.55 + (0.35 + luck(i) * 0.6) * (1 - (1 - f) ** 2)) * side;
      c.beginPath();
      c.arc(x + far * k, y - k * (0.02 + luck(i + 20) * 0.45 * Math.sin(f * 2.6)), k * (0.035 + luck(i + 9) * 0.045) * (1 - f * 0.5), 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  // A bike on the road, with or without its rider. `press` pushes it down a little.
  rider(c     , x        , y        , k        , bike        , ridden, press = 0) {
    c.save();
    c.translate(x, y + k * 0.02);
    c.scale(k * (1 + press * 0.4), k * (1 - press));
    c.fillStyle = 'rgba(18, 17, 28, .3)';
    c.beginPath();
    c.ellipse(0, 0, 0.98, 0.045, 0, 0, 7);
    c.fill();
    drawBike(c, bike, this.travel, { rider: ridden, detail: true });
    c.restore();
  }

  scene(c     , w, h, k        , road, bike        , city      ) {
    const { sky, band, corner } = LOOK[bike];
    const base = h - road;
    const shape = (colour        , ...pts) => {
      c.fillStyle = colour;
      c.beginPath();
      for (const [x, y] of pts) c.lineTo(x, y);
      c.fill();
    };
    const lean = h * 0.34;
    shape(sky, [0, 0], [w, 0], [w, h], [0, h]);
    shape(band, [w * 0.36 + lean / 2, 0], [w * 0.84 + lean / 2, 0], [w * 0.84 - lean / 2, base], [w * 0.36 - lean / 2, base]);
    shape(corner, [w * 0.84 + lean / 2, 0], [w, 0], [w, base * 0.6]);
    this.row(c, this.houses(city, k), w, base + 1, this.travel * k * 0.12);
    c.fillStyle = INK;
    c.fillRect(0, base, w, road);
    c.fillStyle = WHITE;
    c.fillRect(0, base + 3, w, Math.max(2, road * 0.09));
    // The marks on the lane pass as fast as the wheels turn.
    c.fillStyle = YELLOW;
    const thick = Math.max(2.5, road * 0.18);
    for (let x = -((this.travel * k) % k); x < w; x += k) shape(YELLOW, [x, base + road * 0.52], [x + k * 0.44, base + road * 0.52], [x + k * 0.4, base + road * 0.52 + thick], [x - k * 0.04, base + road * 0.52 + thick]);
  }

  // A picture over and over again, side by side, standing on y
  row(c     , { picture, wide, tall }, w, y        , shift) {
    for (let x = -(shift % wide); x < w; x += wide) c.drawImage(picture, x, y - tall, wide + 0.5, tall);
  }

  // Painted once for each bike, city and size
  once(key        , wide        , tall        , paint) {
    if (!this.pictures.has(key)) {
      if (this.pictures.size > 12) this.pictures.clear();
      this.pictures.set(key, { picture: canvas(Math.round(wide * 2), Math.round(tall * 2), (g) => { g.scale(2, 2); paint(g); }), wide, tall });
    }
    return this.pictures.get(key);
  }

  // The city's landmarks as one shape, a shade darker than what lies behind
  houses(city      , k        ) {
    const [wide, tall] = [Math.round(k * 4.6), Math.round(k * 1.5)];
    return this.once(`houses ${city} ${wide}`, wide, tall, (g) => {
      if (city) paint(g, skyline(city, wide, tall, { top: 0, still: true }));
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = 'rgba(18, 17, 28, .15)';
      g.fillRect(0, 0, wide, tall);
    });
  }
}
