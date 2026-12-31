// The map as the menu: a badge where each challenge of the day ends, and a bike for the free ride. The one that is chosen shows
// where it starts. The map itself is the one of the reveal (src/reveal/map.ts).
import { dayInfo } from './days.js';
import { FIRST, LATER } from './spots.js';
                                      

const [WIDE, HIGH] = [50, 48]; // a badge
const EDGE = 5;
const file = (id        ) => new URL(`./reveal/${id}.json`, import.meta.url).href;
const maps = {};
export const linesOf = (id) => (maps[id] ??= fetch(file(id)).then((r) => r.json()).catch((error) => { delete maps[id]; throw error; }));

// Where a level starts and ends: { from, to, km }. The website's days bring it along.
export function spotOf(date        , city      , n        , event        ) {
  const { key, levels } = dayInfo(date);
  const found = levels[n]?.spot ?? (n === 1 ? FIRST[key] : LATER[`${city} ${n} ${event ?? ''}`.trim()]);
  return found && { from: found.slice(0, 2), to: found.slice(2, 4), km: found[4] };
}

// The part of the city that shows all of the challenges: [pixels per unit, x, y]
export function viewOf(spots, w, h, above, below) {
  const all = spots.flatMap(({ from, to }) => [from, to]);
  const [xs, ys] = [0, 1].map((i) => all.map((p) => p[i]));
  const [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const [side, top, bottom] = h < 620 ? [44, above + 34, below + 40] : [44, above + 44, below + Math.min(90, (h - above - below) * 0.2)]; // room for the badges, and on tall screens for the free ride in its corner
  const s = Math.min((w - side * 2) / Math.max(1, b - a), (h - top - bottom) / Math.max(1, d - c), 1.1);
  return [s, w / 2 - ((a + b) / 2) * s, (h - bottom + top) / 2 - ((c + d) / 2) * s];
}

export class Atlas {
                                                                                                                         
                                                                                    

  constructor(box, pick) {
    Object.assign(this, { box, pick, canvas: document.createElement('canvas'), lines: document.createElementNS('http://www.w3.org/2000/svg', 'svg'), marks: document.createElement('div') });
    box.append(this.canvas, this.lines, this.marks);
  }

  // `list` has { is, title, icon, spot, time, medal, closed, next } for each badge, and `free` the one for the free ride
  async show(city      , list, chosen, free, [w, h, above, below]) {
    Object.assign(this, { list, chosen });
    if (!w || !h) return;
    const spots = list.map((o) => o.spot).filter(Boolean);
    const view = viewOf(spots, w, h, above, below);
    this.view = view;
    this.signs(view, w, h, above, below, free);
    const key = [city, w, h, ...view].join();
    if (this.key === key) return;
    this.key = key;
    this.canvas.classList.toggle('late', this.city !== city);
    try {
      const [{ Streets }, lines] = await Promise.all([import('./reveal/map.js'), linesOf(city)]);
      if (this.key !== key) return;
      if (this.city !== city) this.streets = new Streets(this.canvas, city, lines);
      this.city = city;
      this.streets.still(w, h, view);
      this.canvas.classList.remove('late');
    } catch { this.key = ''; }
  }

  signs([s, x, y]       , w, h, above, below, free) {
    const on = (p) => [x + p[0] * s, y + p[1] * s];
    const all = this.list.filter((o) => o.spot).map((o) => ({ ...o, at: on(o.spot.to) }));
    if (free) all.push({ ...free, at: [w - 44, h - below - 40], loose: true });
    // Badges push each other away until all can be read and tapped.
    for (const o of all) {
      o.x = o.at[0];
      o.y = o.at[1];
    }
    const starts = this.list.filter((o) => o.spot && (o.is === this.chosen)       ).map((o) => on(o.spot.from));
    for (let i = 0; i < 160; i++) {
      for (const o of all) {
        for (const p of all) {
          if (o === p) continue;
          const [dx, dy] = [o.x - p.x, o.y - p.y];
          const [ox, oy] = [WIDE + 6 - Math.abs(dx), HIGH + 6 - Math.abs(dy)];
          if (ox <= 0 || oy <= 0) continue;
          const part = o.loose ? 0 : p.loose ? 1 : 0.5; // the free ride keeps its corner
          if (ox < oy) o.x += (dx < 0 || (!dx && o.is < p.is) ? -1 : 1) * ox * part;
          else o.y += (dy < 0 || (!dy && o.is < p.is) ? -1 : 1) * oy * part;
        }
        o.x = Math.max(WIDE / 2 + EDGE, Math.min(w - WIDE / 2 - EDGE, o.x));
        o.y = Math.max(above + 32, Math.min(h - below - 32, o.y));
      }
    }
    this.marks.replaceChildren(...all.map((o) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', className: `spot ${o.free || o.is === 'free' ? 'free' : ''} ${o.medal ?? ''}` });
      button.classList.toggle('next', Boolean(o.next));
      button.classList.toggle('closed', Boolean(o.closed));
      button.classList.toggle('done', Boolean(o.time));
      button.setAttribute('aria-pressed', (o.is === this.chosen)       );
      button.style.cssText = `left:${o.x}px;top:${o.y}px`;
      button.innerHTML = `<i>${o.icon}</i>${o.tick ? `<u>${o.tick}</u>` : ''}`; // done: its number stays
      button.setAttribute('aria-label', o.title);
      button.addEventListener('click', () => this.pick(o.is));
      return button;
    }));
    const mine = all.find((o) => o.is === this.chosen && o.spot);
    let lines = '';
    for (const o of all) if (!o.loose && Math.hypot(o.x - o.at[0], o.y - o.at[1]) > 14) lines += `<path class="lead" d="M${o.at}L${o.x} ${o.y}"/><circle class="goal" cx="${o.at[0]}" cy="${o.at[1]}" r="5"/>`;
    if (mine) lines += `<path class="under" d="M${starts[0]}L${mine.at}"/><path class="way" d="M${starts[0]}L${mine.at}"/><circle class="from" cx="${starts[0][0]}" cy="${starts[0][1]}" r="8"/>`;
    this.lines.setAttribute('viewBox', `0 0 ${w} ${h}`);
    this.lines.innerHTML = lines;
  }
}
