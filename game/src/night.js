// The city at night: dark roofs, lit windows, street lamps, and their light on the water.
import { Painter } from './paint.js';
import { blank } from './props.js';
import { DAY, NIGHT, rand } from './scenery.js';
import { OrangePainter } from './orange.js';
import { WinterPainter } from './winter.js';
                                        
                                      
                                      

const ROOFS = ['#343c5e', '#2c3352', '#3e4669'];
const WALL = '#0f1428';
const SHADOW = 'rgba(8,8,24,.55)';
const LAMP = '255,190,60';
const SHINE = [0, 0.14, 0.3, 0.42]; // light on a street by its rank
const RIM = 32; // points of light around a tile that still reach into it
const ROUGH = 4; // the light is painted that much smaller, which makes it soft and quick

export class NightPainter extends Painter {
                         

  constructor(town      ) {
    super(town, false, NIGHT       );
  }

  *paint(g, s, x0        , y0        , size        , ratio        , land) {
    this.windows = [];
    const missing = yield* super.paint(g, s, x0, y0, size, ratio, land);
    if (land) return missing;
    yield;
    yield* this.shine(g, x0, y0, size, ratio);
    return missing;
  }

  relief(g, city      , at) {
    this.shade(city);
    const { cell, columns, rows } = city.ground;
    const [x, y] = at([-cell / 2, -cell / 2]);
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.globalAlpha = 0.35;
    g.drawImage(this.hills.canvas, x, y, columns * cell * this.s, rows * cell * this.s);
    g.restore();
  }

  // From north to south, so that a house hides the windows of the one behind it
  *houses(g, at, x0        , y0        , x1        , y1        ) {
    const { s } = this;
    const side = 150;
    const houses = [];
    for (let j = Math.floor(y0 / side) - 1; j <= y1 / side + 1; j++) for (let i = Math.floor(x0 / side) - 1; i <= x1 / side + 1; i++) houses.push(...this.town.real.cell(i, j));
    const outline = (pts         , dx        , dy        ) => {
      pts.forEach((p, k) => { const [x, y] = at(p); (k ? g.lineTo : g.moveTo).call(g, x + dx, y + dy); });
      g.closePath();
    };
    g.fillStyle = SHADOW;
    g.beginPath();
    for (const { pts, tall } of houses) outline(pts, 0.32 * tall * s, 0.42 * tall * s);
    g.fill();
    yield;
    const rows = houses.map((b) => ({ ...b, low: Math.max(...b.pts.map((p) => p[1])), high: Math.min(...b.pts.map((p) => p[1])) })).sort((a, b) => a.low - b.low);
    for (const [k, { pts, tall, low, high }] of rows.entries()) {
      if (k % 40 === 39) yield;
      const up = tall * s * 0.3;
      const seed = pts[0][0] * 0.31 + pts[0][1] * 0.17;
      const lit = [];
      g.fillStyle = WALL;
      g.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
        const [p, q] = [at(a), at(b)];
        g.moveTo(...p); g.lineTo(...q); g.lineTo(q[0], q[1] - up); g.lineTo(p[0], p[1] - up); g.closePath();
        // Windows only in walls that face south
        const wide = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (wide < 6 || Math.abs(q[0] - p[0]) < wide * 0.45 || a[1] + b[1] < low + high) continue;
        const count = Math.floor((wide - 3) / 3.6);
        const floors = up > 7 ? [0.3, 0.7] : [0.48];
        floors.forEach((f, r) => {
          for (let m = 0; m < count; m++) {
            if (rand(seed + i * 3.1 + m * 1.7 + r * 9) > 0.62) continue;
            const t = (m + 0.9) / (count + 0.8);
            lit.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - up * f, rand(seed + m + i)]);
          }
        });
      }
      g.fill();
      g.fillStyle = ROOFS[Math.floor(rand(seed) * 3)];
      g.beginPath();
      outline(pts, 0, -up);
      g.fill();
      for (const [x, y, n] of lit) {
        g.fillStyle = n < 0.7 ? '#ffe019' : n < 0.9 ? '#fff3a3' : '#ff8a1f';
        g.fillRect(x - 0.95, y - 1.2, 1.9, 2.4);
      }
      this.windows.push(...lit);
    }
  }

  // Landmarks are lit from below.
  *landmarks(g, at, size        , ratio         ) {
    const paper = blank(Math.round(size * ratio), Math.round(size * ratio));
    const c = paper.getContext('2d');
    c.scale(ratio, ratio);
    yield* super.landmarks(c, at, size);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(28,24,56,.42)';
    c.fillRect(0, 0, paper.width, paper.height);
    g.save();
    g.shadowColor = `rgba(${LAMP},.75)`;
    g.shadowBlur = 26 * ratio;
    g.drawImage(paper, 0, 0, size, size);
    g.restore();
  }

  *shine(g, x0        , y0        , size        , ratio        ) {
    const { s } = this;
    const at = (p) => [(p[0] - x0) * s, (p[1] - y0) * s];
    const [x1, y1, far] = [x0 + size / s, y0 + size / s, RIM / s + 10];
    const near = ({ box }) => box[2] > x0 - far && box[0] < x1 + far && box[3] > y0 - far && box[1] < y1 + far;
    const seen = this.city.streets.filter(near);
    const all = size + 2 * RIM;
    const light = blank(all / ROUGH, all / ROUGH);
    const h = light.getContext('2d');
    h.scale(1 / ROUGH, 1 / ROUGH);
    h.translate(RIM, RIM);
    h.lineCap = h.lineJoin = 'round';
    for (const rank of [1, 2, 3]) {
      h.strokeStyle = `rgba(${LAMP},${SHINE[rank]})`;
      h.lineWidth = Math.max([0, 1, 2.5, 4][rank], [0, 9, 13, 18][rank] * s);
      h.beginPath();
      for (const st of seen) if (st.rank === rank) st.pts.forEach((p, i) => (i ? h.lineTo : h.moveTo).call(h, ...at(p)));
      h.stroke();
    }
    h.fillStyle = `rgba(${LAMP},.5)`;
    for (const [x, y] of this.windows) h.fillRect(x - 2, y, 4, 5);
    yield;
    g.save();
    g.globalCompositeOperation = 'screen';
    g.imageSmoothingQuality = 'high';
    for (const [k, alpha] of [[2, 1], [6, 0.8]]) {
      g.globalAlpha = alpha;
      g.drawImage(soft(light, k), -RIM, -RIM, all, all);
    }
    g.restore();
    yield;
    if (s > 0.28) {
      // Lamps along the bigger streets
      g.fillStyle = '#ffe9bd';
      g.beginPath();
      for (const st of seen) {
        if (st.rank < 2) continue;
        let i = 1;
        for (let d = 9; d < st.length; d += st.rank === 3 ? 24 : 32) {
          while (i < st.at.length - 1 && st.at[i] < d) i++;
          const [p, q] = [st.pts[i - 1], st.pts[i]];
          const t = (d - st.at[i - 1]) / (st.at[i] - st.at[i - 1] || 1);
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          const beside = (Math.round(d) % 2 ? 1 : -1) * (st.rank === 3 ? 9 : 7);
          const [x, y] = at([p[0] + (q[0] - p[0]) * t - ((q[1] - p[1]) / l) * beside, p[1] + (q[1] - p[1]) * t + ((q[0] - p[0]) / l) * beside]);
          g.moveTo(x + 1.25, y);
          g.arc(x, y, 1.25, 0, 7);
        }
      }
      g.fill();
      yield;
    }
    if (s > 0.2) this.mirror(g, at, this.town.water.filter(near), size, ratio);
  }

  // The water mirrors the lights of the shore.
  mirror(g, at, water, size        , ratio        ) {
    if (!water.length) return;
    const area = new Path2D();
    for (const { rings } of water) for (const r of rings) { r.forEach((p, i) => (i ? area.lineTo : area.moveTo).call(area, ...at(p))); area.closePath(); }
    g.save();
    g.clip(area, 'evenodd');
    for (const { rings } of water) for (const r of rings) for (let i = 0; i < r.length; i++) {
      const [a, b] = [r[i], r[(i + 1) % r.length]];
      const [p, q] = [at(a), at(b)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      for (let d = 4; d < l; d += 11) {
        const [x, y] = [p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l];
        if (x < -6 || y < -90 || x > size + 6 || y > size) continue;
        const n = Math.round(a[0] + ((b[0] - a[0]) * d) / l) * 1.3 + Math.round(a[1] + ((b[1] - a[1]) * d) / l) * 0.7;
        if (rand(n) > 0.76) continue;
        if (![5, 16].every((dy) => g.isPointInPath(area, x * ratio, (y + dy) * ratio, 'evenodd'))) continue;
        const [long, wide] = [26 + rand(n + 1) * 58, 1.5 + rand(n + 2) * 1.8];
        const beam = g.createLinearGradient(0, y, 0, y + long);
        for (const [k, tone] of [[0, 0.5], [0.35, 0.26], [1, 0]]) beam.addColorStop(k, `rgba(${LAMP},${tone})`);
        g.fillStyle = beam;
        g.fillRect(x - wide / 2, y + 1, wide, long);
        for (let z = 6 + rand(n + 4) * 8; z < long * 0.8; z += 7 + rand(n + z) * 9) {
          g.fillStyle = `rgba(${LAMP},${0.52 * (1 - z / long)})`;
          g.beginPath();
          g.ellipse(x + (rand(n + z * 3) - 0.5) * 2, y + z, 2 + rand(n + z) * 2.6, 0.7, 0, 0, 7);
          g.fill();
        }
      }
    }
    g.restore();
  }
}

// A picture made smaller by `k`, and halfway back up, so that it gets soft
function soft(picture, k        ) {
  let from = picture;
  for (const [w, h] of [[picture.width / k, picture.height / k], [picture.width / Math.sqrt(k), picture.height / Math.sqrt(k)]]) {
    const to = blank(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
    const c = to.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(from, 0, 0, to.width, to.height);
    from = to;
  }
  return from;
}

const CALM = { ...DAY, boat: null }; // no boats out
export const painterFor = (town      , look        ) => (look === 'night' ? new NightPainter(town) : look === 'winter' ? new WinterPainter(town) : look === 'orange' ? new OrangePainter(town) : new Painter(town, look === 'jam', look === 'calm' ? CALM : DAY));
