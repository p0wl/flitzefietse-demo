// The city in winter: snow, and ice on some of its canals. What happens on the ice is in src/skating.ts.
import { CANALS, SPOTS } from './ice.js';
import { Painter } from './paint.js';
import { WINTER, rand } from './scenery.js';
                                      

const WIDE = 34; // metres, more than any of these canals, as the shore cuts it off

const lines = CANALS.map(([, a, b, flat]) => [SPOTS[a], ...Array.from({ length: flat.length / 2 }, (_, i) => flat.slice(2 * i, 2 * i + 2)), SPOTS[b]]);

export class WinterPainter extends Painter {
  constructor(town      ) {
    super(town, false, WINTER);
  }

  relief() {} // snow hides it, and Amsterdam is flat

  // Ice instead of waves. The shape of the water has just been drawn, but the ice needs its own.
  *waves(g, at, x0        , y0        , x1        , y1        , water) {
    yield* super.waves(g, at, x0, y0, x1, y1, water);
    const near = lines.filter((pts) => pts.some(([x, y]) => x > x0 - 400 && x < x1 + 400 && y > y0 - 400 && y < y1 + 400));
    if (!near.length || !water.length || this.city.id !== 'amsterdam') return;
    g.save();
    g.beginPath();
    for (const { rings } of water) for (const ring of rings) { ring.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, ...at(p))); g.closePath(); }
    g.clip('evenodd');
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    for (const pts of near) pts.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, ...at(p)));
    g.strokeStyle = this.look.ice;
    g.lineWidth = Math.max(5, WIDE * this.s);
    g.stroke();
    // Traces of skates
    if (this.s > 0.2) {
      g.strokeStyle = this.look.scratch;
      g.lineWidth = Math.max(0.6, 0.5 * this.s);
      g.beginPath();
      for (const pts of near) for (let k = 1; k < pts.length; k++) {
        const [p, q] = [pts[k - 1], pts[k]];
        const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        const [u, v] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
        for (let d = 3; d < long - 12; d += 7) {
          const n = p[0] + p[1] * 0.7 + d;
          const [off, run, bend] = [rand(n) * 14 - 7, 8 + rand(n + 1) * 16, rand(n + 2) * 5 - 2.5];
          const spot = (t, more) => at([p[0] + u * (d + t) - v * (off + more), p[1] + v * (d + t) + u * (off + more)]);
          g.moveTo(...spot(0, 0));
          g.quadraticCurveTo(...spot(run / 2, bend), ...spot(run, bend * 0.4));
        }
      }
      g.stroke();
    }
    g.restore();
  }
}
