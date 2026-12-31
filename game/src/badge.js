// Each city's badge: its landmarks on a plate with a shape of its own, see src/art.ts. They are our own drawings. Coats of
// arms and city logos are left out, as cities restrict their use.
import { INK, WHITE, YELLOW, badge } from './art.js';
import { paint } from './draw.js';
                                      

const NAMES = { hamburg: 'HAMBURG', berlin: 'BERLIN', paris: 'PARIS', amsterdam: 'AMSTERDAM', secret: 'TOMORROW', today: 'TODAY' };
const made = {};
const SIX             = [[-13, 0], [-6.5, -11.5], [6.5, -11.5], [13, 0], [6.5, 11.5], [-6.5, 11.5]];

// Around the middle of 270 × 270 units. `parts` tells which levels are done: each fills one of the small plates below. With
// a single one there are none.
export function drawBadge(c, id        , parts = [true]) {
  c.save();
  const row = parts.length > 1;
  if (row) c.translate(0, -16);
  c.scale(...(((row ? [1.05, 1.05] : [1.16, 1.16]))                    ));
  paint(c, (made[id] ??= badge(id === 'today' ? 'secret' : id, NAMES[id])), true); // tomorrow's city, or today's before it is revealed
  if (row) {
    const foot = 122;
    parts.forEach((won, i) => {
      const x = (i - (parts.length - 1) / 2) * 40;
      for (const [k, colour] of [[1.62, INK], [1.2, won ? YELLOW : WHITE]]) {
        c.fillStyle = colour;
        c.beginPath();
        for (const [a, b] of SIX) c.lineTo(x + a * (k          ), foot + b * (k          ));
        c.fill();
      }
      if (!won) return;
      c.strokeStyle = INK;
      c.lineWidth = 4.4;
      c.beginPath();
      c.moveTo(x - 7, foot); c.lineTo(x - 2, foot + 5.5); c.lineTo(x + 7.5, foot - 5.5);
      c.stroke();
    });
  }
  c.restore();
}
