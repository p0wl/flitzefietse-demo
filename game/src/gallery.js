// The profile as a page, and as a picture to share (`poster`). What is in it comes from src/profile.ts.
import { INK as DARK, PAPER, YELLOW, medal as plate } from './art.js';
import { BODY, HEAD, card, paint } from './draw.js';
import { drawBadge } from './badge.js';
import { brief } from './city.js';
import { dated, days, garage, sums } from './profile.js';
import { blank } from './props.js';
import { BIKES } from './ride.js';
import { LANE } from './scenery.js';
import { drawBike } from './sprites.js';
import { drawLogo } from './logo.js';
import { WIDE_ON_LIGHT } from './logo-art.js';

const [INK, SOFT] = [DARK, '#565b70'];
const PALE = '#e3e8f0'; // a level without a medal
const FEW = 12; // days shown at once

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const far = (metres) => (metres < 9950 ? (metres / 1000).toFixed(1) : String(Math.round(metres / 1000)));
const nameOf = (id        ) => brief(id).name;

// A bike without its rider, or only its outline as long as it is missing
export function portrait(id        , w, h, k        , missing ) {
  const paper = blank(Math.round(w * k), Math.round(h * k));
  const c = paper.getContext('2d');
  c.scale(k, k);
  c.save();
  c.translate(w / 2, h * 0.97);
  const size = Math.min(h / 1.32, w / 2.4);
  c.scale(size, size);
  drawBike(c, id, 0, { rider: false, detail: !missing });
  c.restore();
  if (missing) {
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#aab3c4';
    c.fillRect(0, 0, w, h);
  }
  return paper;
}

// What lies behind each bike: a strong colour that its frame stands out from
const BEHIND = { dance: '#ffe019', swapfiets: '#ff6db3', 'berlin-cargo': '#8ee3ff', 'hamburg-wave': '#ff7a63', 'paris-station': '#ffe019', 'amsterdam-corner': '#8ee3ff' };
export const behind = (id        ) => BEHIND[id];

const make = (tag, words = '', name = '') => Object.assign(document.createElement(tag), { textContent: words, className: name });
const ratio = () => Math.min(3, devicePixelRatio || 1);
function shown(paper, w) {
  paper.style.width = `${w}px`;
  paper.setAttribute('aria-hidden', 'true');
  return paper;
}

function sticker(day, size        , k        ) {
  const paper = blank(Math.round(size * k), Math.round(size * k));
  const c = paper.getContext('2d');
  c.setTransform((k * size) / 270, 0, 0, (k * size) / 270, paper.width / 2, paper.height / 2);
  drawBadge(c, day.city, [1, 2, 3].map((n) => day.levels.some((l) => l.level === n)));
  return paper;
}

// Fills the page. `ride(id)` starts a free ride with a bike and `replays()` opens the films of past days. Both are missing when
// the profile is somebody else's.
export function fill(page, all, count = FEW) {
  const { progress, today, cityOf, ride, replays } = all;
  const { metres, streak, medals, won } = sums(progress, today);
  const [bikes, line] = [garage(progress, BIKES), days(progress, BIKES, cityOf)];
  const owned = bikes.filter((b) => b.day !== null).length;
  const cities = new Set(line.map((d) => d.city)).size;

  const numbers = make('dl', '', 'sums');
  for (const [value, label] of [[far(metres), 'km ridden'], cities && [cities, cities === 1 ? 'city' : 'cities'], streak > 1 && [streak, 'days in a row']].filter(Boolean)         ) {
    const one = make('div');
    one.append(make('dd', String(value)), make('dt', label));
    numbers.append(one);
  }
  const cups = make('div', '', 'cups');
  for (const [name, n] of Object.entries(medals)) {
    const cup = make('span', String(n), name);
    cup.setAttribute('aria-label', `${n} ${name.toLowerCase()}`);
    cups.append(cup);
  }
  cups.hidden = !won;
  const parts = [numbers, cups];

  if (bikes.length) {
    const title = make('h3', 'Bikes');
    title.append(make('small', `${owned} of ${bikes.length}`));
    const shelf = make('ul', '', 'garage');
    for (const { id, name, city, power, day } of bikes) {
      const item = make('li', '', day === null ? 'missing' : '');
      const tile = make(day !== null && ride ? 'button' : 'div', '', 'tile');
      if (day !== null) item.style.setProperty('--pale', behind(id));
      tile.append(shown(portrait(id, 76, 48, ratio(), day === null), 76), make('b', day === null ? nameOf(city) : name));
      if (tile.tagName === 'BUTTON') {
        tile.type = 'button';
        tile.setAttribute('aria-label', `${name}, ${power}. Take it for a free ride`);
        tile.append(make('span', 'Free ride'));
        tile.addEventListener('click', () => ride(id));
      }
      item.append(tile);
      shelf.append(item);
    }
    parts.push(title, shelf);
    if (ride && owned < bikes.length) parts.push(make('p', 'Finish a challenge on a city’s bike to keep it.', 'none')); // once for all of them
  }

  if (line.length) {
    const title = make('h3', 'Cities');
    if (replays) {
      const films = make('button', 'Replays', 'films');
      films.type = 'button';
      films.insertAdjacentHTML('afterbegin', '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path class="fill" d="M10 8.500v7l5.500-3.500z"/></svg>');
      films.addEventListener('click', replays);
      title.append(films);
    }
    parts.push(title);
    const list = make('ol', '', 'line');
    for (const day of line.slice(0, count)) list.append(stop(day, today));
    parts.push(list);
    if (line.length > count) {
      const more = make('button', 'Show earlier days', 'earlier');
      more.type = 'button';
      more.addEventListener('click', () => fill(page, all, count + FEW * 2));
      parts.push(more);
    }
  }
  page.replaceChildren(...parts);
}

const when = (day        , today        ) => (day === today ? 'Today' : day === today - 1 ? 'Yesterday' : day === today + 1 ? 'Tomorrow' : dated(day, { weekday: 'short', ...(today - day > 300 && { year: 'numeric' }) }));

function stop(day, today        ) {
  const item = make('li');
  item.append(shown(sticker(day, 84, ratio()), 84));
  const card = make('div', '', 'card');
  const head = make('h4', nameOf(day.city));
  head.append(make('small', when(day.day, today)));
  card.append(head);
  for (const { level, name, time, medal, bike } of day.levels) {
    const row = make('p');
    const cup = make('i', String(level), medal ?? '');
    cup.setAttribute('aria-label', `Level ${level}${medal ? `, ${medal}` : ''}`);
    const what = make('span', name);
    if (bike) {
      const by = make('small', BIKES[bike].name);
      by.style.setProperty('--bike', LANE[bike].colour);
      what.append(by);
    }
    row.append(cup, what, make('b', clock(time)));
    card.append(row);
  }
  for (const id of day.bikes) {
    const won = make('div', '', 'won');
    won.style.setProperty('--pale', behind(id));
    const words = make('span', BIKES[id].name);
    words.append(make('small', 'Collected'));
    won.append(shown(portrait(id, 70, 44, ratio()), 70), words);
    card.append(won);
  }
  item.append(card);
  return item;
}

// The picture to share: 1080 points wide, and as tall as it needs to be. Drawn on 540 units.
const WIDE = 540;
const EDGE = 28;
export function poster({ progress, today, cityOf, name, link }) {
  const { metres, medals, won } = sums(progress, today);
  const [bikes, line] = [garage(progress, BIKES), days(progress, BIKES, cityOf)];
  const latest = line.slice(0, 4);
  const cities = new Set(line.map((d) => d.city)).size;
  const [TOP, NUMBERS, SHELF, ROW] = [116, won ? 122 : 78, bikes.length ? 196 : 0, 124];
  const high = TOP + NUMBERS + SHELF + latest.length * ROW + 74;
  const paper = blank(WIDE * 2, high * 2);
  const c = paper.getContext('2d', { alpha: false });
  c.scale(2, 2);
  const words = (text, x        , y        , size        , { colour = INK, big = true, align = 'left', room = Infinity } = {}) => {
    const font = (s) => { c.font = big ? `900 ${s * 1.12}px ${HEAD}` : `700 ${s}px ${BODY}`; };
    if (big) text = text.toUpperCase();
    font(size);
    const width = c.measureText(text).width;
    if (width > room) font((size * room) / width);
    c.fillStyle = colour;
    c.textAlign = align                   ;
    c.fillText(text, x, y);
    return Math.min(width, room);
  };
  const box = (colour        , x, y, w, h) => { // with an ink edge and two corners cut off
    for (const [fill, by] of [[INK, 0], [colour, 2.5]]         ) { c.fillStyle = fill; card(c, x + by, y + by, w - 2 * by, h - 2 * by, 14 - by * 0.5); c.fill(); }
  };
  const cup = (medal, x        , y        , size        ) => { // around x, y
    c.save(); c.translate(x, y); c.scale(size / 96, size / 96);
    if (medal) paint(c, plate(medal.toLowerCase()));
    else { c.fillStyle = PALE; c.beginPath(); for (const [u, v] of [[-42, 0], [-22, -38], [22, -38], [42, 0], [22, 38], [-22, 38]]) c.lineTo(u, v); c.fill(); }
    c.restore();
  };

  c.fillStyle = PAPER;
  c.fillRect(0, 0, WIDE, high);

  words(name || 'My rides', EDGE, 70, 58, { room: WIDE - 2 * EDGE });
  words('A new city to ride every day', EDGE, 97, 18, { big: false, colour: SOFT });

  let x = EDGE;
  const owned = bikes.filter((b) => b.day !== null).length;
  for (const [value, label] of [[far(metres), 'km'], [cities, cities === 1 ? 'city' : 'cities'], bikes.length && [`${owned}/${bikes.length}`, 'local bikes']].filter(Boolean)) {
    x += words(String(value), x, TOP + 50, 46) + 7;
    x += words(label, x, TOP + 50, 18, { big: false }) + 24;
  }
  if (won) {
    x = EDGE;
    for (const [kind, n] of Object.entries(medals)) {
      cup(kind, x + 15, TOP + 84, 34);
      x += 38;
      x += words(String(n), x, TOP + 92, 24) + 6;
      x += words(kind, x, TOP + 91, 16, { big: false, colour: SOFT }) + 22;
    }
  }

  let y = TOP + NUMBERS;
  const four = bikes.slice(0, 4);
  const w = (WIDE - 2 * EDGE - 3 * 10) / 4;
  four.forEach(({ id, name: called, city, day }, i) => {
    const left = EDGE + i * (w + 10);
    box('#fff', left, y, w, 164);
    c.save(); card(c, left + 2.5, y + 2.5, w - 5, 159, 13); c.clip();
    c.fillStyle = day === null ? PALE : behind(id); c.fillRect(left, y, w, 104); c.fillStyle = INK; c.fillRect(left, y + 103, w, 2.5); c.restore();
    c.drawImage(portrait(id, w - 8, 88, 2, day === null), left + 4, y + 10, w - 8, 88);
    words(day === null ? '?' : called, left + w / 2, y + 130, 20, { align: 'center', room: w - 14, colour: day === null ? SOFT : INK });
    words(nameOf(city), left + w / 2, y + 150, 14, { align: 'center', big: false, colour: SOFT });
  });
  y += SHELF;

  const middle = EDGE + 50;
  if (latest.length > 1) {
    c.strokeStyle = INK;
    c.lineWidth = 9;
    c.beginPath(); c.moveTo(middle, y + ROW / 2); c.lineTo(middle, y + ROW * (latest.length - 0.5)); c.stroke();
  }
  for (const day of latest) {
    box('#fff', middle, y + 5, WIDE - EDGE - middle, ROW - 10);
    c.drawImage(sticker(day, 112, 2), middle - 56, y + 6, 112, 112);
    const from = middle + 68;
    const named = words(nameOf(day.city), from, y + 42, 27);
    words(dated(day.day), from + named + 10, y + 41, 16, { big: false, colour: SOFT });
    if (day.bikes.length) c.drawImage(portrait(day.bikes[0], 78, 46, 2), WIDE - EDGE - 88, y + 10, 78, 46);
    if (!day.levels.length) words(`${BIKES[day.bikes[0]].name} collected`, from, y + 86, 19, { room: WIDE - EDGE - from - 14 });
    day.levels.forEach(({ level, time, medal }, i) => {
      const at = from + i * 112;
      cup(medal, at + 14, y + 80, 34);
      if (!medal) words(String(level), at + 14, y + 86, 15, { align: 'center', colour: SOFT });
      words(clock(time), at + 34, y + 87, 21, { room: 72 });
    });
    y += ROW;
  }
  const logo = drawLogo(c, WIDE_ON_LIGHT, EDGE, high - 58, 40);
  words(link ? link.replace(/^https?:\/\//, '') : 'Which way would you ride?', WIDE - EDGE, high - 30, 16, { big: false, align: 'right', colour: SOFT, room: WIDE - 2 * EDGE - logo - 16 });
  return paper;
}
