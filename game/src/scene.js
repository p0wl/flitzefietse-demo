// The picture on the start screen: the city of the day with its landmarks, in its own colours, and a bike lane in front
// where the city's bikes come by.
import { INK, PAPER, WHITE, flat, marks, skyline } from './art.js';
import { paint } from './draw.js';
import { canvas } from './props.js';
import { drawBike } from './sprites.js';
                                      
                                      

const STAY = 11; // seconds until the next bike comes
const SWAP = 1.5; // seconds to ride in or out
let still = null; // all that doesn't move, painted once for a city and a size

const soft = (t) => t * t * (3 - 2 * t);

// `top` is where the picture ends and the words begin, `clear` where the sky is free of text, both in pixels.
// Returns where the rider is, for src/reveal.ts to go on from there.
export function drawScene(c     , w, h, city      , time        , { top, clear, bikes }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = calm ? STAY / 2 : time;
  const high = Math.max(38, Math.min(62, top * 0.13)); // of the lane
  const ground = top - high;
  const ratio = Math.min(3, devicePixelRatio || 1);
  const key = [city, w, h, top, clear].map((v) => (typeof v === 'number' ? Math.round(v) : v)).join(' ');
  if (still?.key !== key) {
    still = { key, picture: canvas(Math.round(w * ratio), Math.round(top * ratio), (g) => {
      g.scale(ratio, ratio);
      paint(g, skyline(city, w, ground, { top: Math.min(clear, ground - 120) }) + flat(INK, 0, top, w, high) + flat(WHITE, 0, ground + 5, w, 5));
    }) };
  }
  c.fillStyle = PAPER;
  c.fillRect(0, top - 1, w, h - top + 1);
  c.drawImage(still.picture, 0, 0, w, top);
  paint(c, marks(w, ground + high * 0.6, high * 0.13, calm ? 0 : t * 74));
  c.fillStyle = INK;
  c.fillRect(0, top - 3, w, 3);

  // One bike after the other, each stays for a while
  const turn = Math.floor(t / STAY);
  const at = t % STAY;
  const size = Math.max(52, Math.min(96, (ground - clear) * 0.36));
  const spot = w * 0.68;
  const from = turn || calm ? -size * 1.6 : spot; // the first one is there already
  const x = at < SWAP ? from + (spot - from) * (1 - (1 - at / SWAP) ** 3) : at > STAY - SWAP ? spot + (w + size * 1.6 - spot) * soft((at - STAY + SWAP) / SWAP) : spot;
  c.save();
  const rider = { x: x + (calm ? 0 : Math.sin(t * 0.8) * 5), y: ground + high * 0.42, size, bike: bikes[turn % bikes.length], travel: calm ? 0 : t * 6.500 };
  c.translate(rider.x, rider.y);
  c.scale(size, size);
  drawBike(c, rider.bike, rider.travel, { detail: true });
  c.restore();
  return rider;
}

