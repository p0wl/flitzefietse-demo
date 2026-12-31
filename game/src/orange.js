// Paints Amsterdam on King's Day: warm roofs, and orange flags across the small streets. The people are in src/party.ts.
import { Painter } from './paint.js';
import { ORANGE, rand } from './scenery.js';
                                      

const FLAGS = ['#ff7a00', '#ff9a2e', '#ffffff', '#ff7a00', '#d8262f', '#ffffff', '#27509b']; // orange, and now and then the Dutch flag
const APART = 46; // metres between two strings
const HIGH = 0.3; // points per metre from which they show

export class OrangePainter extends Painter {
  constructor(town      ) {
    super(town, false, ORANGE);
  }

  *houses(g, at, x0        , y0        , x1        , y1        ) {
    yield* super.houses(g, at, x0, y0, x1, y1);
    if (this.s < HIGH) return;
    const size = Math.max(3, 3.6 * this.s);
    const flags = FLAGS.map(() => new Path2D());
    const strings = new Path2D();
    for (const { i, pts, at: far, length, box, rank } of this.city.streets) {
      if (rank > 2 || length < 40 || box[2] < x0 || box[0] > x1 || box[3] < y0 || box[1] > y1) continue;
      for (let d = 18 + rand(i) * 12, k = 1; d < length - 14; d += APART) {
        while (k < far.length - 1 && far[k] < d) k++;
        const [p, q] = [pts[k - 1], pts[k]];
        const long = far[k] - far[k - 1] || 1;
        const [u, v] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
        const [x, y] = [p[0] + u * (d - far[k - 1]), p[1] + v * (d - far[k - 1])];
        const [a, b] = [at([x - v * 9, y + u * 9]), at([x + v * 9, y - u * 9])];
        const sag = 5 * this.s;
        strings.moveTo(...(a                    ));
        strings.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * 2, ...(b                    ));
        for (let f = 0; f < 6; f++) {
          const t = (f + 0.5) / 6;
          const [px, py] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * sag * t * (1 - t)];
          const flag = flags[(f + i) % FLAGS.length];
          flag.moveTo(px - size / 2, py);
          flag.lineTo(px + size / 2, py);
          flag.lineTo(px, py + size * 1.2);
          flag.closePath();
        }
      }
    }
    g.lineWidth = 0.8;
    g.strokeStyle = 'rgba(120,70,40,.6)';
    g.stroke(strings);
    flags.forEach((flag, k) => { g.fillStyle = FLAGS[k]; g.fill(flag); });
  }
}
