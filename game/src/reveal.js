// Once a day the city on the start screen is a secret. "Let's ride" swings from there into the eyes of the rider, past landmarks
// while the challenges introduce themselves at the bottom, and up into the air, where the streets of the map draw themselves. The badge
// with the name of the city comes last, and the map becomes the one to choose a challenge on (src/atlas.ts). The ride itself is drawn in src/reveal/, which loads behind the start screen.
import { CITY } from './art.js';
import { drawBadge } from './badge.js';

const file = (name        ) => new URL(`./reveal/${name}`, import.meta.url).href;
const SPAN = { berlin: [200, 383], hamburg: [178, 466], paris: [242, 401], amsterdam: [178, 466] }; // which part of the map should be seen, of its 960
const LEAVE = 12.45; // seconds after the tap: the camera is right above the landmark, and the map begins there
// Seconds after the streets are there: the map goes up, makes place for the picture, and is gone
const LAND = 0.75;
const LIFT = 0.8;
const WIPE = 2.1;
const GONE = 2.8;
const OPEN = 0.55; // seconds in which the street opens up from the rider on the start screen
const TELL = [2.9, 2.9]; // when the first challenge comes in at the bottom, and the time until the next
const clamp = (v) => Math.max(0, Math.min(1, v));
const soft = (k        ) => k * k * (3 - 2 * k);
const make = (tag, id        , words = '') => Object.assign(document.createElement(tag), { id, textContent: words });

// Handlebar, arms and lamp, as the rider sees them
function bars() {
  const p = (d, colour        , more = '') => `<path d="${d}" fill="${colour}" ${more}/>`;
  const side = (k        ) => `<g transform="translate(280 0) scale(${k} 1)">${p('M168 250 221 480 355 480 246 250 188 128 146 118 128 140z', '#ff5a1f')}${p('M168 250 221 480 288 480 206 250 152 126 136 128 128 140z', '#e03e0a')}${p('M178 194 222 199 212 178 168 170z', '#ffe019')}${p('M170 176 214 184 212 179 168 171z', '#fff')}
   ${p('M40 116 96 106 172 112 174 132 96 128 44 138z', '#12111c')}${p('M104 98 158 100 176 118 172 140 140 150 108 142 98 120z', '#f4f6fa')}${p('M110 124 126 128 126 146 112 142zM130 129 145 131 144 149 130 148zM149 131 162 131 162 143 149 147z', '#c6d0db')}${p('M84 104 100 88 132 84 134 91 104 97 92 108z', '#12111c')}</g>`;
  return `<svg viewBox="0 0 560 230" aria-hidden="true">${p('M244 480 316 480 302 250 296 150 264 150 258 250z', '#b098d6')}${p('M244 480 274 480 274 150 264 150 258 250z', '#fff', 'opacity=".35"')}${p('M256 104 304 104 304 156 256 156z', '#b098d6')}
   ${side(1)}${side(-1)}${p('M232 114 328 114 326 128 234 128z', '#12111c')}${p('M256 62 304 62 314 84 304 106 256 106 246 84z', '#c6d0db')}${p('M263 69 297 69 304 84 297 99 263 99 256 84z', '#fff6b0')}${p('M280 69 297 69 304 84 297 99 272 99z', '#ffe019')}
   ${p('M196 88 220 88 226 102 220 112 196 112 190 102z', '#ffe019')}${p('M205 82 211 82 211 90 205 90z', '#12111c')}</svg>`;
}

// `parts` are the levels done, for the badge. `tales` are the challenges, each { title, text, km }. `rider` returns the rider on
// the start screen. `began` gets the map to choose from ready, out of sight, and returns a promise. `landing` is called when the
// page below has to be there, and `done` at the end. `frame` returns where the map or picture on that page lies ([top, bottom]),
// the box of its badge, and for a map also `view`, `left` and the boxes of the challenges on it (`spots`). Returns { go, away }:
// how to begin, and how to take it away early.
export function reveal({ city, parts, tales, rider, frame }, began, landing, done) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { sky, ink, says } = CITY[city];
  const box = make('section', 'reveal');
  box.setAttribute('aria-label', 'Today’s city');
  box.className = 'wait';
  box.style.setProperty('--sky', sky);
  box.style.setProperty('--on', ink);
  const canvas = make('canvas', 'reveal-ride');
  const bar = make('div', 'reveal-bar');
  bar.innerHTML = bars();
  bar.style.transform = 'translateY(330px)';
  const map = make('canvas', 'reveal-map');
  const told = make('div', 'reveal-told');
  told.setAttribute('role', 'status');
  const badge = Object.assign(make('canvas', 'reveal-badge'), { width: 540, height: 540 });
  const cheer = make('p', 'reveal-says', says);
  box.append(canvas, bar, map, told, badge, cheer);
  document.body.append(box);

  let ride = null; // the drawing, once it is loaded
  let started = 0;
  let over = false;
  let gone = false;
  let stays = false; // the map is on the page below too
  let landed = 0; // when the start screen came in
  let last = 0;
  let gaps = [];
  let TIME = null;
  let streets = null; // the map, once it is loaded
  let LONG = 0;
  let cropped = false;
  let since = Infinity; // when it began to draw itself
  const drawn = Promise.all([import('./reveal/map.js'), fetch(file(`${city}.json`)).then((r) => r.json())]).then(([code, lines]) => {
    streets = new code.Streets(map, city, lines);
    LONG = code.LONG;
  }).catch(() => {});
  // Loads behind the sign. A phone that can't do it begins with the map.
  const ready = calm ? Promise.resolve() : Promise.all([import('./reveal/ride.js'), import('./reveal/themes.js'), drawn]).then(([code, { THEMES }]) => {
    if (gone || !streets) return;
    const it = new code.Reveal(canvas);
    if (!it.works) return;
    it.load(city, THEMES[city]);
    it.draw(-1, begin()); // so that the first picture later doesn't take long
    [ride, TIME] = [it, code.TIME];
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (ride && started) skip(); ride = null; });
  }).catch(() => { ride = null; });

  // The map, `t` seconds after it began to draw itself. At first it fills the screen, then the middle of the city goes to the
  // middle of the picture on the start screen.
  function chart(t, settled) {
    const [w, h] = [box.clientWidth, box.clientHeight];
    const wide = Math.max(w, (h * 440) / 960);
    const k = wide / 440;
    const [top, bottom] = SPAN[city].map((v) => v * k);
    const { picture: [from, to], view, left } = frame();
    const fill = Math.max(Math.min(0, streets.bottom * k - h), streets.top * k);
    if (landed && view) { // to the very place where it is on the page below
      const [a, b] = [[k, (w - wide) / 2, -fill], [view[0], view[1] + left - box.getBoundingClientRect().left, view[2] + from]];
      return streets.still(w, h, a.map((v, i) => v + (b[i] - v) * settled), true);
    }
    if (!cropped) {
      cropped = true;
      const seen = [[k, (w - wide) / 2, -fill], ...(view ? [[view[0], view[1] + left - box.getBoundingClientRect().left, view[2] + from]] : [])];
      const edge = (more, less, size        ) => less(...seen.map((v) => (size - v[more]) / v[0]));
      if (view) streets.crop([edge(1, Math.min, 0) - 4, edge(1, Math.max, w) + 4, edge(2, Math.min, 0) - 4, edge(2, Math.max, h) + 4]);
    }
    const aim = Math.max(streets.top * k, (top + bottom) / 2 - (from + to) / 2);
    streets.draw(t, w, h, k, (w - wide) / 2, fill + (aim - fill) * settled);
  }

  // The badge is stamped onto the map.
  function stamp() {
    if (badge.className) return;
    const c = badge.getContext('2d');
    c.setTransform(2, 0, 0, 2, 270, 270);
    drawBadge(c, city, parts);
    badge.className = cheer.className = 'on';
    try { navigator.vibrate?.(18); } catch { /* not allowed */ }
  }

  // The map takes its place on the page below, or becomes the picture of the start screen. So does the badge, and the numbers of
  // the challenges go to where these are.
  function land(now) {
    landed = now;
    const { spots } = frame();
    landing();
    box.classList.add('land');
    document.body.classList.add('landing');
    const { picture: [, edge], view, badge: at } = frame();
    stays = Boolean(view);
    const how = { duration: LIFT * 1000, easing: 'cubic-bezier(.6, 0, .2, 1)', fill: 'forwards' };
    const y = `${Math.round(edge) - 3}px`;
    map.animate([{ clipPath: 'polygon(0 0, 130% 0, 130% 100%, 0 100%)' }, { clipPath: `polygon(0 0, 130% 0, 130% ${y}, 0 ${y})` }], how);
    if (view) map.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, delay: LIFT * 1000 + 100, fill: 'forwards' });
    else map.animate([{ clipPath: `polygon(0 0, 130% 0, 130% ${y}, 0 ${y})` }, { clipPath: `polygon(130% 0, 130% 0, 130% ${y}, 100% ${y})` }], { ...how, delay: (WIPE - LAND) * 1000, duration: 620, easing: 'cubic-bezier(.5, 0, .4, 1)', fill: 'forwards' });
    const mine = badge.getBoundingClientRect();
    const here = box.getBoundingClientRect();
    const middle = (r) => [r.left + r.width / 2 - here.left, r.top + r.height / 2 - here.top];
    const [[x0, y0], [x1, y1]] = [middle(mine), middle(at)];
    badge.animate([{ transform: 'none' }, { transform: `translate(${x1 - x0}px, ${y1 - y0}px) rotate(${view ? 0 : 6}deg) scale(${at.size / badge.offsetWidth})` }], how);
    cheer.classList.add('off');
    told.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 340, easing: 'cubic-bezier(.5, 0, .9, .5)', fill: 'forwards' });
    [...told.children].forEach((card, i) => {
      const number = card.querySelector('i');
      const n = number.getBoundingClientRect();
      if (spots?.[i]) {
        const [[a, b], [c, d]] = [middle(n), middle(spots[i])];
        const fly = Object.assign(number.cloneNode(true), { className: 'fly' });
        fly.style.cssText = `left:${a}px;top:${b}px`;
        box.append(fly);
        const size = `translate(-50%, -50%) scale(${n.width / 50})`;
        fly.animate([{ transform: size, opacity: 1 }, { transform: `translate(${c - a}px, ${d - b}px) translate(-50%, -50%) scale(.92)`, opacity: 1, offset: 0.85 }, { transform: `translate(${c - a}px, ${d - b}px) translate(-50%, -50%) scale(.92)`, opacity: 0 }], { duration: 950, delay: 60 + i * 90, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'both' });
      }
      number.style.visibility = 'hidden';
    });
  }

  function tick(now) {
    if (gone || over) return;
    requestAnimationFrame(tick);
    const t = (now - started) / 1000;
    if (last) {
      // A phone that can't keep up gets a coarser picture, once or twice.
      gaps.push(now - last);
      if (gaps.length === 24 && ride && t < TIME.ride && ride.share > 0.5) {
        if (gaps.sort((a, b) => a - b)[12] > 24) ride.share *= 0.72;
        gaps = [];
      } else if (gaps.length > 24) gaps = [];
    }
    last = now;
    if (ride) {
      const s = ride.draw(t, from);
      if (t > OPEN) document.body.classList.add('revealing'); // nothing of the start screen shows any more
      if (shown < tales.length && t > TELL[0] + TELL[1] * shown) tell();
      lift += (shown * box.clientHeight * -0.09 - lift) * 0.06; // makes room for the challenges at the bottom
      bar.style.transform = `translate(${s.sway * 5}px, ${lift + s.climb * 620 + (1 - soft(clamp(s.close * 2.2 - 1.2))) * 330 + Math.abs(Math.sin(t * 6.8)) * 3 * s.pace}px) rotate(${s.sway * -2.2}deg)`;
      if (t < LEAVE) return;
      since = Math.min(since, now);
    }
    const on = (now - since) / 1000;
    const after = on - LONG;
    if (!landed || (now - landed) / 1000 < LIFT + 0.1) chart(on, landed ? soft(clamp((now - landed) / 1000 / LIFT)) : 0);
    if (ride && streets.full) park(); // nothing of the ride shows any more
    if (after > -0.4) stamp();
    if (after > LAND && !landed) land(now);
    if (after > (stays ? LAND + LIFT + 0.55 : GONE)) leave();
  }

  let from = null; // the rider on the start screen, as seen in here
  function begin() {
    const one = rider();
    return one && { ...one, x: Math.max(one.size, Math.min(box.clientWidth - one.size, one.x - box.getBoundingClientRect().left)) };
  }
  let lift = 0;
  // The challenges are on one plate, which comes up from the bottom by one row each time. It is painted once and only moved: with
  // cards of their own that changed colour, it flickered on a phone.
  let shown = 0;
  function tell() {
    shown++;
    told.style.setProperty('--more', tales.length - shown);
    told.classList.add('on');
    try { navigator.vibrate?.(10); } catch { /* not allowed */ }
  }
  told.append(...tales.map(({ title, text, km }, i) => {
    const row = document.createElement('p');
    for (const [tag, words] of [['i', tales.length > 1 ? i + 1 : '★'], ['b', title], ['em', km ? `${km} km` : ''], ['span', text]]) row.append(Object.assign(document.createElement(tag), { textContent: words }));
    return row;
  }));

  function park() {
    canvas.style.visibility = bar.style.visibility = 'hidden';
    ride?.free();
    ride = null;
  }

  // Straight to the start screen
  function skip() {
    if (over) return;
    over = true;
    landing();
    document.body.classList.add('revealing', 'landing');
    box.classList.add('land');
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm ? 1 : 260, fill: 'forwards' }).finished.then(leave, leave);
  }

  let asked = false;
  async function go() {
    if (asked || gone) return;
    asked = true;
    try { navigator.vibrate?.(12); } catch { /* not allowed */ }
    await Promise.race([Promise.all([ready, began()]), new Promise((then) => { setTimeout(then, 4000); })]);
    if (gone) return;
    box.className = '';
    if (!ride && (calm || !streets)) return skip();
    document.body.classList.add('leaving');
    from = begin();
    started = performance.now();
    if (ride && from) {
      const at = `at ${from.x}px ${from.y - from.size}px`;
      box.animate([{ clipPath: `circle(${from.size * 0.2}px ${at})` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px ${at})` }], { duration: OPEN * 1000, easing: 'cubic-bezier(.5, 0, .7, .6)' });
    }
    if (!ride) {
      since = started;
      document.body.classList.add('revealing');
    }
    tick(started);
  }
  box.addEventListener('click', () => { if (started && performance.now() - started > 500) skip(); });

  function away() {
    if (gone) return;
    gone = true;
    ride?.free();
    ride = null;
    document.body.classList.remove('leaving', 'revealing', 'landing');
    box.remove();
  }
  function leave() {
    if (gone) return;
    away();
    done();
  }
  return { go, away, get asked() { return asked; } };
}
