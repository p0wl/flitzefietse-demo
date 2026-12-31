import { BOOSTERS, Route, nameOf } from './route.js';
import { Pen } from './pen.js';
import { CITIES, City, FAR, NEAR, brief, gap, load, today } from './city.js';
import { awake } from './awake.js';
import { BIKES, RULES, Ride, STEP, bikesIn } from './ride.js';
import { MapView } from './map.js';
import { eatenOn } from './dots.js';
import { Making } from './making.js';
import { Film, fits } from './film.js';
import { HIGH, WIDE, deliver, possible, record as shoot, shares } from './video.js';
import { Opening, carve, picture } from './opening.js';
import { greet as survey } from './tiles.js';
import { MAP, Teacher, practice, setLight } from './tutorial.js';
import { Town } from './town.js';
import { drawBike, drawTreat } from './sprites.js';
import { drawBadge } from './badge.js';
import { Finder } from './find.js';
import { Ghost } from './ghost.js';
import { JOKERS, scout } from './jokers.js';
import { deal } from './cards.js';
import { FACTS } from './facts.js';
import { bestOf, cityOf, courseOf, dayInfo, give, giveTrial, eventOn, goldAt, isTrial, trialAgain, trialEvent, trialOf } from './days.js';
import { PREVIEW, VERSION } from './stored.js';
import { VERSIONS, listen, online, tell as send } from './bridge.js';
import { judge } from './referee.js';
import { golden, marks, medal } from './medals.js';
import { buildCity, EVENTS, mapsOf, levelCity, levels, planOf, specialOf } from './levels.js';
import { foresee, pressing } from './foresee.js';
import { forecast } from './moving.js';
import { sightAt } from './sights.js';
import { replay, stood } from './yesterday.js';
import { burst, fly } from './confetti.js';
import { mute, play, wake } from './sound.js';
import { Atlas, spotOf, viewOf } from './atlas.js';
import { reveal } from './reveal.js';
import { drawScene } from './scene.js';
import { Stage } from './stage.js';
import { C, LANE, paintLane } from './scenery.js';
import { beat as alive, begin, diary, note as jot } from './log.js';
import { fill, behind, portrait, poster } from './gallery.js';
import { check, collected, empty, farther, medalsOf, merge, metresOf, reached, rode, streakOf, timeOf } from './progress.js';
                                                            
import { Steps, within } from './steps.js';
import { NAME } from './name.js';
import { inkOf, postcard } from './postcard.js';
import { dated } from './profile.js';

const $ = (id        )      => document.getElementById(id);
const stage = $('stage');

// The game was once called BikeRider. What it keeps on a device stays under that name, or everyone would lose their rides.
const store = {
  get(key        ) {
    try { return localStorage.getItem(`bikerdemo.${key}`); } catch { return null; }
  },
  set(key        , value) {
    try { localStorage.setItem(`bikerdemo.${key}`, value); } catch { /* storage off or full: play on without saving */ }
  },
  drop(key        ) {
    try { localStorage.removeItem(`bikerdemo.${key}`); } catch { /* storage off */ }
  },
};

const PACE = 22; // seconds of riding in one real second
const EASY = 7; // the same while the player chooses at junctions
const SPEEDS = { play: 1, fast: 3, fastest: 8 }; // times that, one button each
const DRAW_PACE = 0.1; // drawing during a ride slows it down
const START = 40; // pixels from the end of the way where drawing can start
const GRIP = [36, 52]; // pixels beside the way where a finger still grabs it, in a pause and while the map moves

const HIDDEN = 'Blind date'; // what a city is called as long as it is hidden
const PLAN = [150, 215]; // pixels the displays take above and below while planning
const SECRET = 'Tomorrow’s city'; // its name while roaming there

let day = today(); // the website says it again, by its own clock
const map = new MapView();
let city, town, route;
let ride = { bike: 'dance' }        ; // until the first city is there, only the bike is known
let atHome = true; // the start screen is showing, or
let page = null; // the page to choose a ride on: 'today' | 'yesterday' | 'tomorrow' | 'trial'
let trial = 0; // the day of the city being tried out there, see `trialOf`
let trials = null; // for an admin on the website: the days of all cities to try out. The website's server decides who is one
let choice                  = 1; // on that page: a level or 'free'
let riding = false; // time is running
let loose = false; // no drawn way to follow: the bike finds one, and the player chooses at junctions
let speed = 'play'; // and which of the SPEEDS time runs at
let owed = 0; // seconds the ride still has to catch up on
let finger = null; // { id, kind: 'draw' | 'bend' | 'pan', x, y, moved }
let record = null; // the day's best ride
let ghost = null; // that ride, riding along
let beaten = null; // at the goal, seconds this ride was faster than the best before it
let gold = 0; // seconds, once it is known
let search = null; // for the gold time
let time = 0;
let hint = 0;
let nudge = 0;
let choosing = false; // the map shows what each joker would save
let jokers = []; // where jokers help on this way, the best first: { offer, kind, d, saves }
let scouting = null; // the search for them
let scouted = ''; // the way it was made for
let told = 0; // seconds left of explaining a joker just placed, `lesson`
let lesson = '';
let tried = ''; // the way of the last ride, while it is being improved
let onLane = false; // this ride has been on a bike street
let picking = null; // { start, street } while the player picks the start and the end of their own challenge. `street` is a long one found by its name
let finder = null; // of the city being picked in
let looking = null; // yesterday's best rides by bike, { dance, swapfiets, ... }, while the player looks at them
let borrowed = false; // riding yesterday's best way, not a line of the player's own
let teacher = null; // on the first ride, says what comes next
let lessons = false; // that ride was chosen on the start screen
const history = []; // ways to go back to with Undo
let making = null; // how this way was made, change by change, or null where that isn't kept
let film = null; // of that, while the player watches it
const touches = new Map          ();

// When the rules of riding change, record5 becomes record6, so that old times don't compete with new ones.
const key = (what) => (city.level > 1 ? levelKey(what, city.date, city.level) : `${what}.${city.id}.${city.own ? `${city.start}-` : ''}${city.goal}.${city.date ?? day}`); // a new goal starts new records
// The number after v goes up when the rules of the levels change, for new records. A special event has its own.
const NEWER = { 'berlin 3': 5, 'amsterdam 3': 4, 'paris 2': 5, 'paris 3': 4, 'hamburg 3': 4 }; // where only one level has changed
const levelName = (n        , date) => `level${n}v${NEWER[`${cityOf(date)} ${n}`] ?? 3}${eventAt(date, n) ?? ''}`;
const levelKey = (what, date, n        ) => `${what}.${cityOf(date)}.${levelName(n, date)}.${date}`;
const active = () => Boolean(finger) && finger.kind !== 'pan' && finger.moved > 10; // changing the way right now
// The bikes to pick from: Dance, Swapfiets and the city's own. A free ride or a challenge of one's own can also have a collected one.
// While tomorrow's city is a secret, its bike is too.
const owned = () => Object.keys(progress.bikes).filter((id) => BIKES[id]);
const stableOf = (id        , free, secret = false) => [...new Set([...bikesIn(secret ? '' : id), ...(free ? owned() : [])])];
const hidden = () => page === 'tomorrow' && !PREVIEW;
const bikes = () => (atHome && page ? stableOf(cityOf(dateOf(page)), choice === 'free', hidden()) : stableOf(city?.of, city?.roam || city?.own));
// Where a bike can't be ridden, the Dance or the Swapfiets takes its place, whichever was ridden last.
const fitting = (bike        , list) => (list.includes(bike) ? bike : store.get('usual') ?? 'dance');
const ridden = (bike        ) => { store.set('bike', bike); if (!BIKES[bike].city) store.set('usual', bike); };
const other = () => bikes()[(bikes().indexOf(ride.bike) + 1) % bikes().length];
const over = () => ride.mode === 'done' || ride.mode === 'spent';
const clockText = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const kilometres = (m        ) => (m > 950 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);

// The special event in the place of a level, if there is one that day
const eventAt = (date        , n        ) => dayInfo(date).levels[n]?.event;
const mapsFor = (date        , n        ) => mapsOf(cityOf(date), n, eventAt(date, n));

// Each city is built once, and its map has to be loaded before.
const built = new Map          ();

// What the page around the game says about the days. A ride under way keeps its own day, so a new one waits until the player
// is back at the start screen.
let news = null;
let arrived = null;
let begun               = online ? new Promise((go, fail) => { arrived = go; setTimeout(fail, 15000, new Error('no day')); }) : Promise.resolve();
let waited = false; // too long for the first day. It can still come, and then all goes on, a saved ride too.
begun.catch(() => { waited = true; });
let rider = null; // the player's name on the website
function turn() {
  if (!news) return;
  const { today: now, yesterday: before, player, trials: more } = news;
  news = null;
  [now, before].forEach(give);
  trials = Array.isArray(more) ? more.map(giveTrial) : null;
  if (page === 'trial' && !PREVIEW && !trials?.includes(trial)) leaveChoice();
  if (now.day !== day || !arrived.done) {
    day = now.day;
    built.clear();
    coming = null;
  }
  $('account').classList.toggle('known', Boolean(player));
  rider = player || null;
  if (!arrived.done) {
    arrived();
    begun = Promise.resolve(); // it may have been given up on
    if (waited) Promise.resolve().then(() => resume(banked()));
  }
  arrived.done = true;
}

function dawn(message) {
  news = message;
  if (!atHome && message.today.day !== day) return;
  turn();
  if (!atHome) return;
  front();
  if (page) offer(page);
}

const towns = new Map          (); // of each map and look, as only the lights and pastries change from day to day
function townOf(at) {
  const name = `${at.id} ${at.look}`;
  if (!towns.has(name)) towns.set(name, new Town(at));
  return towns.get(name);
}

function cityAt(id        , roam = false) {
  const later = id !== cityOf(day);
  const secret = later && !PREVIEW && !trials;
  const name = `${id} ${roam} ${secret}`;
  if (!built.has(name)) built.set(name, roam ? new City(id, later ? day + 1 : day, null, true, secret) : new City(id, day));
  return built.get(name);
}

// A level of the challenge of one day, with its lights and pastries
function levelAt(date, n        ) {
  const name = `${date} level ${n}`;
  if (!built.has(name)) built.set(name, Object.assign(levelCity(cityOf(date), date, n), { date, past: date < day, key: dayInfo(date).key }));
  return built.get(name);
}

// The player's best time there. On the website it may come from another phone.
function bestTime(date, n        ) {
  const id = cityOf(date);
  let time = null;
  try { time = JSON.parse(store.get(n > 1 ? levelKey('record5', date, n) : `record5.${id}.${courseOf(date).goal}.${date}`))?.time ?? null; } catch { /* broken: as if there was none */ }
  return time ?? (online ? timeOf(progress, date, n) : null);
}

// Finished once, by whatever rules it had then: enough to open the next level
function passed(date        , n        ) {
  if (bestTime(date, n) !== null) return true;
  const id = cityOf(date);
  const goal = n > 1 ? `level${n}` : `${courseOf(date).goal}.`;
  try { return Object.keys(localStorage).some((k) => /^bikerdemo\.record\d\./.test(k) && k.split('.').slice(2).join('.').startsWith(`${id}.${goal}`) && k.endsWith(`.${date}`)); } catch { return false; }
}

// What the website counts, see src/steps.ts. Watching or riding somebody else's way isn't counted, except that it was looked at.
const steps = new Steps((step) => send({ type: 'step', ...step }), VERSION);
const counted = () => city && !looking && !borrowed && !passing();
const spotNow = () => ({ city: city.of, bike: ride.bike, what: city.practice ? 'first' : city.roam ? 'free' : city.own ? 'own' : city.past ? 'past' : String(city.level) });
const did = (step        , note         ) => steps.tell(step, { ...(!atHome && city && spotNow()), note });
begun.then(() => did('shown', within(performance.now())), () => did('nothing'));

const challenge = () => city.date === day; // the day's, not one of the player's own or of another day
// On the website, nothing is kept of a city that an admin only tries out
const passing = () => online && isTrial(city.date);
const bygone = () => Boolean(city.past) && Boolean(bestOf(city.date, city.level)); // a level of yesterday is over once its best ways are known
const nextLevel = () => (city.date && !looking && ride.mode === 'done' && city.level < levels(city.of) && bestTime(city.date, city.level + 1) === null ? city.level + 1 : 0);

function open(next, bike        ) {
  town = townOf(next);
  city = next;
  route = saved();
  ride = new Ride(route, fitting(bike, stableOf(city.of, city.roam || city.own)));
  map.town = town;
  history.length = 0;
  making = notes();
  gold = 0;
  search = city.roam || looking || city.practice ? null : golden(city);
  teacher = city.practice ? new Teacher() : null;
  remember();
  map.cx = null;
  told = 0;
  [beaten, riding, fresh, loose, borrowed] = [null, false, false, city.roam, false];
  road = '';
  document.body.classList.toggle('roam', city.roam);
  document.body.classList.toggle('practice', Boolean(city.practice));
  document.body.classList.toggle('night', city.look === 'night');
  refresh();
}

const linked = (nodes          ) => nodes[0] === city.start && nodes.every((n, i) => !i || city.link(nodes[i - 1], n));

function saved() {
  if (city.practice) return new Route(city);
  try {
    const { nodes, boosts } = JSON.parse(store.get(key('way')));
    if (linked(nodes)) return new Route(city, nodes, boosts.slice(0, BOOSTERS));
  } catch { /* nothing saved for today */ }
  return new Route(city);
}

// The ride going on, as plain data. It is saved all the time, because the page can end at any moment: phones close pages
// that need too much memory, and a new version of the game loads the page again.
const KEPT = 2 * 3600e3; // milliseconds after which nobody expects to go on
const TRIES = 2; // starts in a row that may end right after going on
let resuming = false;

function trip() {
  if (atHome || !city || looking || resuming || over() || city.practice) return null;
  const free = city.roam || city.own;
  return {
    at: Date.now(), rules: RULES, key: key('record5'), lights: free ? undefined : city.key, date: city.date ?? (city.of === cityOf(day) ? day : page === 'trial' ? trial : day + 1), level: free ? 0 : city.level,
    own: city.own ? [city.start, city.goal, city.startName, city.goalName] : null,
    choice, nodes: route.nodes, boosts: route.boosts, ride: ride.pack(), speed, loose, onLane, borrowed, map: [map.cx, map.cy, map.s],
  };
}

function bank() {
  if (resuming) return;
  const now = trip();
  if (now) store.set('trip', JSON.stringify(now));
  else if (!arrived || arrived.done) store.drop('trip'); // without a day, a saved ride is still waiting
}

function banked() {
  try { return JSON.parse(store.get('trip')); } catch { return null; }
}

// Go on with a ride that was cut off, in a pause.
async function resume(from) {
  if (!from || resuming || !atHome || (page && page !== 'today')) return;
  const tries = Number(store.get('tries')) || 0;
  if (Date.now() - from.at > KEPT || tries >= TRIES || from.rules !== RULES) {
    if (tries >= TRIES) jot('Gave up going on with the ride');
    store.set('tries', '0');
    return store.drop('trip');
  }
  store.set('tries', String(tries + 1));
  unhide();
  resuming = true;
  document.body.classList.add('resuming');
  try {
    await pickUp(from);
    did('resumed');
    jot(`Went on at ${Math.round(ride.clock)} s`);
    setTimeout(() => store.set('tries', '0'), 15000);
  } catch (error) {
    jot(`Could not go on: ${error?.stack ?? error}`);
    store.set('tries', '0');
  }
  resuming = false;
  document.body.classList.remove('resuming');
  refresh();
}

async function pickUp({ key: was, lights, date, level, own: mine, choice: chosen, nodes, boosts, ride: moment, map: view, ...rest }     ) {
  await begun;
  if (isTrial(date) && PREVIEW) trial = trialAgain(date, EVENTS);
  else if (trials?.includes(date)) trial = date;
  else if (date < day - (level ? 1 : 0) || date > day + (level && !PREVIEW ? 0 : 1)) throw new Error('that day is over');
  for (let again = 2; ; again--) {
    try {
      await load(...mapsFor(date, level || 1));
      break;
    } catch (error) {
      if (!again) throw error;
      await new Promise((then) => { setTimeout(then, 2000); });
    }
  }
  let next = level ? levelAt(date, level) : cityAt(cityOf(date), true);
  if (mine) {
    next = next.challenge(mine[0], mine[1]);
    [next.startName, next.goalName] = mine.slice(2);
  }
  open(next, moment.bike);
  if (key('record5') !== was || (lights ?? next.key) !== next.key || !linked(nodes)) throw new Error('the game has changed');
  route = new Route(city, nodes, boosts);
  ride = Ride.unpack(route, moment);
  ({ speed = 'play', loose, onLane, borrowed = false } = rest);
  if (borrowed) making = null;
  [page, choice] = [pageOf(date), chosen];
  if (view[0] !== null) [map.cx, map.cy, map.s] = view;
  atHome = false;
  document.body.classList.remove('home');
  if (ride.clock) [told, lesson] = [8, 'Your ride was saved. Press play to go on'];
  say('Welcome back!', 2);
}

// The day's best ride, with either bike
function remember() {
  record = ghost = null;
  try {
    record = JSON.parse(store.get(key('record5')));
    if (record?.nodes.every((n, i) => !i || city.link(record.nodes[i - 1], n))) ghost = new Ghost(city, record);
    else record = null;
  } catch { record = ghost = null; }
}

const keep = () => {
  if (city.practice || borrowed || passing()) return; // the player's own line stays as it was
  store.set(key('way'), JSON.stringify({ nodes: route.nodes, boosts: route.boosts }));
  if (making && !looking && !bygone() && making.change(route.nodes, route.boosts, Date.now())) store.set(key('making'), JSON.stringify(making.log));
};

// The log of how the way was made. Free rides have none. Yesterday's stays as it was on its day.
function notes() {
  if (city.roam || city.practice) return null;
  let log = null;
  try { log = JSON.parse(store.get(key('making'))); } catch { /* broken: start a new one */ }
  try { if (log && !fits(city, log)) log = null; } catch { log = null; } // the map has changed
  return new Making(log);
}

function noteTry() {
  if (!making || bygone() || passing()) return;
  making.tried(ride.bike, ride.time, ride.mode === 'done');
  const level = ((city.date && dayInfo(city.date).levels[city.level]) || {})             ;
  const { roll = 0, start, goal } = level;
  const special = specialOf(level);
  Object.assign(making.log, { gold, roll, ...(start && { start, goal }), ...(Object.keys(special).length && { special }) });
  if (online) making.log.key = city.key; // the website doesn't tell it again for days long past
  store.set(key('making'), JSON.stringify(making.log));
}

// All logs by day, the latest first: { name, id, date, level, size }. Level 0 is a challenge of the player's own.
function shelf() {
  const out = [];
  try {
    for (const name of Object.keys(localStorage)) {
      const [, id, what, date] = name.match(/^bikerdemo\.making\.(\w+)\.([\w-]+)\.(\d+)$/) ?? [];
      if (!id) continue;
      const level = /^\d+$/.test(what) ? 1 : Number(what.match(/^level(\d)/)?.[1] ?? 0);
      out.push({ name: name.slice('bikerdemo.'.length), id, date: Number(date), level, size: localStorage.getItem(name).length });
    }
  } catch { /* storage off */ }
  return out.sort((a, b) => b.date - a.date || a.level - b.level);
}

// The oldest make room once all together get too big. Browsers give a page about 5 million characters.
const ROOM = 1.5e6;
let filled = 0;
for (const { name, size } of shelf()) if ((filled += size) > ROOM) store.drop(name);
const snapshot = () => history.push({ nodes: [...route.nodes], boosts: [...route.boosts] });

function fit(canvas) {
  const k = Math.min(2, devicePixelRatio || 1);
  const { clientWidth: w, clientHeight: h } = canvas;
  if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) {
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
  }
  const c = canvas.getContext('2d');
  c.setTransform(k, 0, 0, k, 0, 0);
  return [c, w, h];
}

const mainText = () => (city.practice && over() ? `Ride ${brief(cityOf(day)).name}` : looking ? 'Ride the best way' : nextLevel() ? 'Next level' : over() ? 'Try again' : 'Ride');

// The page in the colours of the bike, and its button on the page to choose a ride
function wear() {
  document.body.dataset.bike = ride.bike;
  document.body.style.setProperty('--ride', LANE[ride.bike].colour);
  document.body.style.setProperty('--on', LANE[ride.bike].text);
  const buttons = [...$('stable').children];
  buttons.forEach((button, i) => {
    const chosen = button.id === `go-${ride.bike}`;
    if (chosen) $('stable').style.setProperty('--i', i);
    if (chosen && button.getAttribute('aria-pressed') !== 'true' && buttons.length > 3) button.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    button.setAttribute('aria-pressed', chosen);
  });
  // What it is good at, and its catch
  if ($('traits').dataset.bike === ride.bike) return;
  $('traits').dataset.bike = ride.bike;
  const { good, but } = BIKES[ride.bike];
  $('traits').firstElementChild.textContent = good;
  $('traits').lastElementChild.innerHTML = but.replace('STATION', STATION);
}
// As on the map, see `docks` in src/map.ts
const STATION = '<svg class="station" viewBox="0 0 20 20" role="img" aria-label="this sign"><rect width="20" height="20" rx="4.500"/><path d="m5.500 6 4 4-4 4M10.500 6l4 4-4 4"/></svg>';

function refresh() {
  if (!city) { // only the start screen so far
    wear();
    paintLane(ride.bike);
    return drawGarage();
  }
  // One big button starts a ride. Once it is under way, there is the piece with the speed and the keys instead.
  const follows = !looking && !over() && (riding || ride.clock > 0);
  $('main').hidden = follows;
  $('pace').hidden = !follows;
  $('again').hidden = !(nextLevel() || (city.practice && over()));
  task();
  document.body.classList.toggle('looking', Boolean(looking));
  $('past').hidden = !looking;
  for (const id of ['pause', ...Object.keys(SPEEDS)]) $(id).setAttribute('aria-pressed', id === (riding ? speed : 'pause'));
  if (riding || over()) choosing = false;
  document.body.classList.toggle('choosing', choosing);
  $('boost').setAttribute('aria-pressed', choosing);
  $('reset-jokers').hidden = !choosing || !placed();
  const blank = city.own && !route.legs.length;
  document.body.classList.toggle('picking', Boolean(picking));
  if ($('find').hidden === Boolean(picking)) { // it comes and goes with picking
    $('find').hidden = !picking;
    $('found').hidden = true;
    $('find-text').value = '';
  }
  $('own').hidden = !(picking || city.roam || blank || (city.own && over()));
  $('own').textContent = picking ? 'Cancel' : city.own ? 'New challenge' : 'Own challenge';
  $('boost').hidden = over() || city.roam || blank || (city.practice && !riding);
  document.body.classList.toggle('over', over());
  $('result').hidden = !over();
  $('standing').hidden = !over() || !standing;
  $('restart').hidden = ride.clock === 0 || over() || city.roam;
  $('undo').hidden = riding || over() || !history.length;
  $('clear').hidden = riding || over() || !route.legs.length;
  $('switch').hidden = !over() || Boolean(city.practice);
  $('share').hidden = ride.mode !== 'done' || !city.date || city.date > day || borrowed || Boolean(city.practice);
  $('got').hidden = !over() || !gained;
  $('more').hidden = !over() || !hand.length || Boolean(gained);
  $('watch').hidden = !(over() || looking) || !making?.worth;
  $('bikes').hidden = !looking; // for a ride, the bike is chosen on the page before
  document.body.classList.toggle('plan', !riding && !ride.clock && !looking && !picking && !city.roam);
  if (looking) for (const button of $('bikes').children) button.setAttribute('aria-pressed', button.id === ride.bike);
  document.body.classList.toggle('moving', riding);
  document.body.classList.toggle('underway', !picking && (riding || (ride.clock > 0 && !over())));
  text('ridden', BIKES[ride.bike].name);
  wear();
  paintLane(ride.bike, city.look === 'night');
  drawGarage();
  bank();
}

function restart(go = false) {
  lift();
  if (route.complete) loose = false;
  ride.restart();
  if (fresh) remember();
  fresh = false;
  road = '';
  [owed, beaten, riding, onLane] = [0, null, go && !unready(), false];
  if (city.practice) {
    teacher = new Teacher();
    route.boosts = []; // so that every try shows all of it
    route.measure();
  }
  refresh();
}

// After a ride, the same way would take the same time. So the player gets to change it first.
function again() {
  tried = String(route.nodes);
  restart();
}

// Go back to the start while a finger already holds the line.
function rewind() {
  const held = finger;
  finger = null;
  restart();
  finger = held;
}

// A challenge starts once the line reaches the goal, past all places it has to. Free rides start without one.
const unready = () => !city.roam && !looking && !over() && !route.complete;

function main() {
  if (opening || leaving) return;
  if (looking) return retry();
  if (nextLevel()) return climb();
  if (city.practice && over()) return toToday();
  if (riding) riding = false;
  else if (over()) return again();
  else {
    if (unready()) return ride.clock ? say('Draw on to the goal') : undefined;
    // On a free ride the bike finds its own way, and the player chooses at each junction.
    if (city.roam && route.legs.length <= ride.now) loose = true;
    if (loose) ride.drift();
    if (city.practice && !ride.clock) setLight(route, ride.bike);
    riding = true;
    told = 0;
  }
  refresh();
}

// Play at one of the SPEEDS, from a pause or while riding
function run(at) {
  speed = at;
  if (!riding) main();
  else refresh();
}

// On to the next level
async function climb() {
  const n = nextLevel();
  try { await load(...mapsFor(city.date, n)); } catch { return say('No connection. Try again'); }
  if (atHome || nextLevel() !== n) return; // gone on in the meantime
  const next = levelAt(city.date, n);
  sweep(() => {
    open(next, ride.bike);
    appear();
  });
}

function undo() {
  const before = history.pop();
  if (!before) return;
  ride.replan(before);
  keep();
  refresh();
}

function clear() {
  snapshot();
  route.boosts = [];
  route.cut(1);
  loose = city.roam;
  restart();
  keep();
}

// After a ride: to the page that shows what the bikes can do, with the other one chosen, for the same level.
// The drawn way stays. A challenge of one's own has no such page, so there the bike changes at once.
function switchBike() {
  did('switched');
  const bike = other();
  if (city.own) {
    ride.bike = bike;
    ridden(bike);
    say(BIKES[bike].name);
    return again();
  }
  leaveMap(true);
  if (!borrowed) left = key('record5');
  setTimeout(() => take(bike, sweeping ? 0.35 : 0), sweeping ? 270 : 0); // under cover of the sweep, but the jump waits until it is gone
}

// Back from the map to the page where the ride was chosen
let left = null; // the ride they came back from without finishing it
function home() { leaveMap(); }

// `same` stays on the level just ridden
function leaveMap(same = false) {
  left = over() || borrowed || looking || city.roam || city.own || city.practice ? null : key('record5');
  const next = page !== 'yesterday' && nextLevel(); // a finished ride leads on to the next level
  if (riding) main();
  lift();
  sweep(() => {
    atHome = true;
    turn();
    picking = null;
    looking = null;
    document.body.classList.add('home');
    refresh();
    front();
    if (same) [page, choice] = [pageOf(city.date), city.level];
    else if (next) choice = next;
    if (page) offer(page);
  });
}

// Loading while the player still chooses: the map of the city, its houses around the start, and the picture it
// appears with. `prepare` can be called again and again.
const dateOf = (where) => (where === 'trial' ? trial : day + { yesterday: -1, today: 0, tomorrow: 1 }[where]);
const pageOf = (date) => (isTrial(date) ? 'trial' : date < day ? 'yesterday' : date > day ? 'tomorrow' : 'today');
let coming = null; // { key, ready, next, land }
const breather = () => new Promise((then) => { setTimeout(then, 30); });
function prepare() {
  if (lessons) {
    if (coming?.key === 'practice') return coming.ready;
    const mine      = (coming = { key: 'practice' });
    mine.ready = load(MAP).then(breather).then(() => { mine.next = practice(); });
    mine.ready.then(breather).then(() => polish(mine)).catch(() => { if (coming === mine) coming = null; });
    return mine.ready;
  }
  const free = choice === 'free';
  const date = dateOf(page);
  const n = (choice          ) > 1 ? choice           : 1;
  const key = `${date} ${choice}`;
  if (coming?.key === key) return coming.ready;
  const mine      = (coming = { key });
  mine.ready = begun.then(() => load(...mapsFor(date, n))).then(breather).then(() => { mine.next = free ? cityAt(cityOf(date), true) : levelAt(date, n); });
  mine.ready.then(breather).then(() => polish(mine)).catch(() => { if (coming === mine) coming = null; });
  return mine.ready;
}

// What makes it nicer, but nobody has to wait for
async function polish(mine) {
  const at = townOf(mine.next);
  survey(at);
  await at.real.ready;
  for (;;) {
    await breather();
    if (coming !== mine) return;
    const view = goalView(mine.next);
    if (quick()) return;
    mine.land ??= picture(at, mine.next, view, innerWidth, innerHeight);
    if (!carve(at, view)) return;
  }
}

const quick = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// The points the map shows at first, and the view that fits them in
function sights(at) {
  const [sx, sy] = at.nodes[at.start];
  return at.roam ? [[sx - 700, sy - 700], [sx + 700, sy + 700]] : [[sx, sy], at.nodes[at.goal], ...[...at.stops.keys(), ...at.groups.keys()].map((n) => at.nodes[n])];
}
function goalView(at) {
  [map.w, map.h] = [innerWidth, innerHeight];
  if (at.roam) return [...at.nodes[at.start], Math.max(0.42, Math.min(0.6, map.w / 900))];
  return map.fitting(sights(at), 1, PLAN);
}

// Yesterday's ways between the displays
function pastView() {
  const ways = [route, ghost?.route].flatMap((r) => r?.nodes.map((n) => city.nodes[n]) ?? []);
  return map.fitting([...sights(city), ...ways], 1, [$('top').getBoundingClientRect().bottom + 50, map.h - $('past').getBoundingClientRect().top + 25]);
}

// The city appears with its badge in front. Only once both are done, it is the player's turn, and `then` happens.
let opening = null;
let leaving = false; // the badge is on its way out
function appear(then ) {
  const view = goalView(city);
  [map.cx, map.cy, map.s] = view;
  opening = Object.assign(new Opening(city, town, view, map.w, map.h, { ready: coming?.next === city ? coming.land : null, still: quick() }), { then });
  if (coming?.next === city) coming.land = null; // it is used up
  document.body.classList.add('opening');
  greet();
}

function arrive() {
  const { then } = opening;
  opening = null;
  leaving = true;
  $('launch').classList.add('gone');
  setTimeout(() => {
    leaving = false;
    $('launch').hidden = true;
    $('launch').classList.remove('gone');
    document.body.classList.remove('opening');
    then?.();
  }, 250); // as long as in the style sheet
}

// A tap or a key skips it, and does nothing else.
const skip = (e) => {
  if (!(opening || leaving) || e.key === 'Tab' || e.ctrlKey || e.metaKey) return;
  e.stopImmediatePropagation();
  e.preventDefault();
  opening?.finish();
};
for (const name of ['pointerdown', 'keydown']) addEventListener(name, skip, true);

// From the start screen to the map
function depart(next) {
  sweep(() => {
    atHome = false;
    document.body.classList.remove('home');
    next();
  });
}

// Ride around in the city of a day.
function roam(on) {
  depart(() => {
    open(cityAt(cityOf(on), true), ride.bike);
    ride.drift();
    appear(() => {
      riding = true;
      refresh();
    });
  });
}

// What the button for the first ride says meanwhile
const wait = (words        ) => (document.body.classList.contains('newcomer') ? text('begin', words || 'Take a first ride') : say(words));

// The first ride, straight from the start screen
let calling = false; // its map is loading
async function learn() {
  if (landing) unhide();
  if (calling || !atHome) return;
  page = null;
  calling = lessons = true;
  const slow = setTimeout(() => wait('Loading'), 120);
  let next = null;
  try {
    await prepare();
    next = coming.next;
  } catch { /* told below */ }
  clearTimeout(slow);
  calling = lessons = false;
  wait(next ? '' : 'No connection. Try again');
  if (!next || !atHome || page || film || resuming) return;
  store.set('welcomed', '1');
  depart(() => {
    open(next, ride.bike);
    appear();
  });
}

// It opens by itself once, unless there is a ride to go on with or the website shows a replay or a profile.
let welcomed = false;
function welcome() {
  if (veil) return; // comes after it
  if (welcomed || store.get('welcomed') || guest || film || document.body.classList.contains('profile')) return;
  welcomed = true;
  learn();
}

// Once a day today's city stays hidden until the player rides into it, see src/reveal.ts. `veil` takes that away.
let veil = null;
let landing = false; // the start screen shows already, below it
let cyclist = null; // the rider on the start screen, as last drawn
const secret = () => !guest && store.get('revealed') !== String(day);
const unridden = () => document.body.classList.contains('newcomer');
function hide(again = false) {
  if (veil || !atHome || page || film || resuming || guest || (!again && !secret()) || document.body.classList.contains('profile')) return;
  const id = cityOf(day);
  veil = reveal({
    city: id,
    parts: levels(id) > 1 ? doneToday() : undefined,
    tales: ridesOf(day).map((o) => ({ title: o.title, text: o.text, km: o.spot?.km })),
    rider: () => cyclist,
    frame: () => { // newcomers end on the start screen, as their first ride begins there
      const sign = $(unridden() ? 'today-badge' : 'city-badge');
      const { left, top, width, height } = sign.getBoundingClientRect();
      const badge = { left, top, width, height, size: sign.offsetWidth };
      if (unridden()) return { picture: [pictureTop(), $('now').getBoundingClientRect().top], badge };
      const box = $('atlas').getBoundingClientRect();
      return { picture: [box.top, $('sheet').offsetTop], left: box.left, view: viewOf(ridesOf(day).map((o) => o.spot).filter(Boolean), ...(room()                                    )), badge, spots: [...document.querySelectorAll('.spot:not(.free)')].map((o) => o.getBoundingClientRect()) };
    },
  }, below, () => {
    landing = true;
    store.set('revealed', String(day));
    front();
    if (!unridden()) offer('today');
  }, () => {
    document.body.classList.remove('below');
    veil = null;
    landing = false;
    welcome();
  });
  // Its map and all that belongs to it get ready behind the start screen, so that nothing stutters later.
  const mine = veil;
  below().then(() => {
    if (veil !== mine || mine.asked || page !== 'today' || !document.body.classList.contains('below')) return;
    page = null;
    document.body.classList.remove('choose', 'below');
  });
}
// Opens the map with the challenges, unseen below the start screen
async function below() {
  if (unridden()) return;
  document.body.classList.add('below');
  offer('today');
  await Promise.all([prepare().catch(() => {}), new Promise((then) => { requestAnimationFrame(() => requestAnimationFrame(then)); }).then(() => atlas?.ready)]);
}
$('today-badge').addEventListener('click', (e) => { // to see it again
  e.stopPropagation();
  hide(true);
  veil?.go();
});
// The way in from the start screen: reveal the city, or go on to its map with the challenges
function otherDay(to) {
  document.body.classList.remove('below');
  offer(to);
}
function enter() {
  if (secret()) {
    hide();
    if (veil) return veil.go();
  }
  if (unridden()) learn();
  else offer('today');
}
function unhide() {
  veil?.away();
  document.body.classList.remove('below');
  veil = null;
  landing = false;
}

// From the first ride on to today's city, also before its end
function toToday() {
  sweep(() => {
    atHome = true;
    document.body.classList.add('home');
    refresh();
    front();
    offer('today');
  });
}

// A level of yesterday with the best way found for it, and the player's own best ride there.
function yesterday(date        , n        ) {
  depart(() => {
    const at = levelAt(date, n);
    const best = bestOf(date, n);
    steps.tell('best', { what: 'past', city: at.of });
    looking = Object.fromEntries(Object.keys(BIKES).map((bike) => [bike, best[bike] && replay(at, best[bike], bike)]));
    open(at, ride.bike);
    const found = Object.keys(looking).filter((id) => looking[id]);
    $('bikes').style.setProperty('--n', found.length);
    $('bikes').classList.toggle('many', found.length > 2);
    $('bikes').replaceChildren(...found.map((id) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', id, className: 'bike' });
      button.innerHTML = `<canvas data-bike="${id}"></canvas><b>${BIKES[id].name}</b><span>${{ dance: 'Steady 25 km/h', swapfiets: 'Up to 30 km/h' }[id] ?? ''}</span>`;
      button.style.setProperty('--face', LANE[id].colour);
      button.style.setProperty('--on-face', LANE[id].text);
      button.addEventListener('click', () => look(id));
      return button;
    }));
    look(ride.bike);
    appear(() => { map.goal = pastView(); });
  });
}

function look(bike        ) {
  const best = looking[bike] ?? looking[bike = Object.keys(looking).find((id) => looking[id])]; // one of them may not get there at all
  route = best.route;
  ride = new Ride(route, bike);
  if (!ghost) ride.before = best.waits; // the map shows where a ride waited, the player's own if there is one
  const how = (r, waited, saved) => [kilometres(r.length), waited < 1 ? 'no red lights' : `${Math.round(waited)} s at red lights`, saved && `−${saved} s ${city.groups.size ? 'riders' : city.dots ? 'new lanes' : 'pastries'}`].filter(Boolean).join(', ');
  text('past-best', clockText(best.time));
  text('past-best-how', how(route, best.waited, best.saved));
  text('past-mine', ghost ? clockText(ghost.time) : '');
  text('past-mine-how', ghost ? how(ghost.route, (ghost.waits = stood(ghost)).reduce((sum, [, s]) => sum + s, 0), ghost.got.reduce((sum, [, s]) => sum + s, 0)) : 'You didn’t ride this challenge');
  refresh();
  display(); // the map fits in between, so everything has to have its size
}

// Ride the best way shown, with its jokers, for fun: it takes the time shown and counts for nothing. The player's own line for
// that day stays as it is. It is on the page before, as the first level.
function retry() {
  const { bike } = ride;
  const { nodes, boosts } = looking[bike].route;
  looking = null;
  open(city, bike);
  [borrowed, making] = [true, null];
  route = new Route(city, nodes, boosts);
  ride = new Ride(route, bike);
  riding = true;
  refresh();
}

// The player taps a start and an end, and then races between them.
function own() {
  if (picking) picking = null;
  else {
    if (over()) restart();
    lift();
    riding = false;
    picking = { start: null, street: null };
    finder = null;
    const { x, y } = route.point(ride.d);
    [map.w, map.h] = [stage.clientWidth, stage.clientHeight];
    const s = map.w / 2400;
    // Not beyond the edge of the city
    const inside = (v, size        , half) => (size > 2 * half ? Math.max(half, Math.min(size - half, v)) : size / 2);
    map.goal = [inside(x, city.size[0], map.w / 2 / s), inside(y, city.size[1], map.h / 2 / s), s];
  }
  refresh();
}

// Which junction a tap means. On a street that was searched for, it stays on that street.
function pick(x        , y        ) {
  const at = map.toWorld(x, y);
  const { street } = picking;
  const on = street && city.under(...at, 44 / map.s, street.streets);
  const node = on ? finder.closest(street, ...at) : city.junction(...at);
  if (node === null) return say('Tap a street');
  settle(node, on ? street.name : undefined);
}

// `name` is what the player searched for, if anything.
function settle(node        , name = city.called(node)) {
  play('place');
  if (picking.start === null) {
    Object.assign(picking, { start: node, name, street: null, home: city.distances(node) });
    $('find-text').value = '';
    seek();
    return;
  }
  const next = city.challenge(picking.start, node);
  if (!next) return void say(gap(city.nodes[picking.start], city.nodes[node]) < 2000 ? 'A bit further away' : 'A bit closer');
  [next.startName, next.goalName] = [picking.name, name];
  picking = map.goal = null;
  open(next, ride.bike);
  say(`${kilometres(city.shortest)}. Go!`);
}

// Searching for the start or the end by name. The best hits show up while typing.
function seek() {
  const typed = $('find-text').value;
  const list = $('found');
  if (finder?.marks !== town.real.marks) finder = new Finder(city, town.real.marks); // the landmarks come in a little later
  const hits = picking ? finder.search(typed) : [];
  list.hidden = !typed.trim();
  list.replaceChildren(...hits.map((hit) => {
    const button = document.createElement('button');
    const more = document.createElement('span');
    button.type = 'button';
    // How far it is from the start, if the start is known
    const far = picking.home && hit.nodes.map((n) => picking.home[n]);
    const fits = far?.filter((m) => m >= NEAR && m <= FAR);
    button.disabled = fits?.length === 0;
    more.textContent = !far ? (hit.place ? '' : `near ${finder.near(hit)}`) : fits.length ? kilometres(Math.min(...fits)) : Math.min(...far) > FAR ? 'Too far' : 'Too close';
    button.append(hit.name, more);
    button.addEventListener('click', () => found(hit));
    const row = document.createElement('li');
    row.append(button);
    return row;
  }));
  if (hits.length || list.hidden) return;
  const none = document.createElement('p');
  none.textContent = city.secret ? 'Not on this map' : `Not on the map of ${city.name}`;
  list.append(none);
}

function found(hit) {
  const text = $('find-text');
  text.value = '';
  text.blur();
  seek();
  const node = finder.spot(hit);
  picking.street = node === null ? hit : null;
  [map.w, map.h] = [stage.clientWidth, stage.clientHeight];
  const [x, y, s] = map.fitting(node === null ? hit.streets.flatMap((e) => e.pts) : [city.nodes[node]], 0.6);
  if (node !== null) settle(node, hit.name);
  if (picking) map.goal = [x, y, s];
}

$('find-text').addEventListener('input', seek);
$('find-text').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.target.value = ''; e.target.blur(); seek(); }
});
$('find').addEventListener('submit', (e) => {
  e.preventDefault();
  $('found').querySelector('button:enabled')?.click();
});

// Text on a canvas doesn't change by itself once the typeface has arrived, so the badges are painted again then.
const badges = new Map                                          ();
document.fonts?.addEventListener('loadingdone', () => {
  for (const [canvas, of] of badges) paintBadge(canvas, ...of);
});

function paintBadge(canvas, size, id        , parts ) {
  badges.set(canvas, [size, id, parts]);
  const k = Math.min(3, devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(size * k);
  const c = canvas.getContext('2d');
  c.setTransform((k * size) / 270, 0, 0, (k * size) / 270, canvas.width / 2, canvas.height / 2);
  drawBadge(c, id, parts);
}

// The city's badge, with a word about the ride
function greet() {
  paintBadge($('badge'), 124, city.secret ? 'secret' : city.of);
  text('hello', city.secret ? 'Which city is it?' : city.levelName ?? FACTS[city.of].hello);
  text('plan-today', looking ? 'Yesterday’s best way' : city.roam ? 'Ride where you like' : `${city.when ? `${city.when}, ` : ''}${kilometres(city.shortest)} to ${city.goalName}`);
  $('launch').hidden = false;
}

// Off to what was chosen, as soon as its map is there
let waiting = false;
async function go(show = false) { // or only `show` its best way
  if (waiting) return;
  waiting = true;
  const label = $('go-text').textContent;
  const slow = setTimeout(() => { document.body.classList.add('loading'); text('go-text', 'Loading the city'); }, 120);
  const [where, on, what] = [page, dateOf(page), choice];
  let ready = true;
  const since = performance.now();
  try { await prepare(); } catch { ready = false; }
  steps.tell('loaded', { what: 'day', note: ready ? within(performance.now() - since) : 'failed' });
  clearTimeout(slow);
  waiting = false;
  document.body.classList.remove('loading');
  text('go-text', ready ? label : 'No connection. Try again');
  if (!ready || page !== where) return;
  if (choice !== what || dateOf(page) !== on) return offer(page); // they changed their mind while it loaded
  if (choice === 'free') return roam(on);
  const [date, n] = [on, choice          ];
  if (show) return yesterday(date, n);
  depart(() => {
    open(levelAt(date, n), ride.bike);
    if (key('record5') !== left) appear(); // who only changes the bike finds the way as it was, at once
  });
}

// The bike's colour rushes across the screen, and behind it the page changes.
let sweeping = false;
function sweep(change) {
  if (sweeping) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  sweeping = true;
  $('sweep').classList.add('on');
  setTimeout(change, 260);
  setTimeout(() => {
    sweeping = false;
    $('sweep').classList.remove('on');
  }, 620);
}

// The start screen: what the player has done, today's city, yesterday's, and a hint at tomorrow's
const doneToday = () => Array.from({ length: levels(cityOf(day)) }, (_, i) => bestTime(day, i + 1) !== null);
const pictureTop = () => Math.max(...['corner', 'stats'].map((id) => $(id).getBoundingClientRect().bottom)) + 8; // below what lies on the picture
function front() {
  const id = cityOf(day);
  const done = doneToday();
  const hidden = secret();
  text('today', hidden ? HIDDEN : brief(id).name);
  $('today').classList.toggle('long', hidden || brief(id).name.length > 8);
  paintBadge($('today-badge'), 104, hidden ? 'today' : id, done.length > 1 ? done : undefined);
  $('yesterday').hidden = !bestOf(day - 1, 1);
  text('was', `${brief(cityOf(day - 1)).name}, the best ways`);
  const next = cityOf(day + 1);
  text('hint', PREVIEW ? `${brief(next).name}, ${eventOn(day + 1) ? EVENTS[eventOn(day + 1).event].name : 'open early'}` : hintAt(next));
  const list = ridesOf(day);
  const first = favourite(list);
  $('levels').replaceChildren(...list.map((o) => {
    const button = rideButton(o, list);
    button.classList.toggle('next', o === first && !o.time);
    button.querySelector('span').textContent = o.text; // also of those still closed, there is something to look forward to
    if (!o.time && !o.closed) button.insertAdjacentHTML('beforeend', o === first ? ICONS.ride : o.night ? ICONS.night : '');
    button.addEventListener('click', () => { offer('today'); choice = o.is; offer('today'); });
    return button;
  }));
  // The city's own bike
  const own = Object.keys(BIKES).find((b) => BIKES[b].city === id);
  $('local').hidden = !own;
  if (own) {
    const [name, power] = ['b', 'span'].map((tag) => document.createElement(tag));
    name.textContent = BIKES[own].name;
    power.textContent = BIKES[own].power;
    $('local').replaceChildren(portrait(own, 84, 50, 3, false), name, power);
    if (progress.bikes[own]) $('local').insertAdjacentHTML('beforeend', ICONS.have);
    $('local').style.setProperty('--pale', behind(own));
    $('local').dataset.bike = own;
  }
  $('trouble').hidden = !troubled;
  newcomer();
  $('greeting').innerHTML = `${store.get('rode') ? 'Welcome back' : 'Hello'},<br>easy rider!`;
  stats();
}

// The first ride opens by itself, see `welcome`. Until it has, it is the big button. Later it is the small one in the corner.
function newcomer() {
  const fresh = !['rode', 'learned', 'welcomed'].some((name) => store.get(name));
  document.body.classList.toggle('newcomer', fresh);
  $('straight').hidden = !fresh || secret();
  text('begin', fresh && !secret() ? 'Take a first ride' : 'Let’s ride');
}

// One of the facts that hint at a city, another one at each start of the game
const dice = Math.random();
const hintAt = (id        ) => FACTS[id].hints[Math.floor(dice * FACTS[id].hints.length)];

// What the player has done so far. A streak counts from the second day in a row.
function stats() {
  const [metres, medals, streak] = [metresOf(progress), medalsOf(progress), streakOf(progress, day)];
  const bikes = Object.keys(progress.bikes).length;
  const far = metres && metres < 9950 ? (metres / 1000).toFixed(1) : Math.round(metres / 1000);
  // No more than three, so that the way to the profile fits beside them
  const list          = [[streak, 'in a row', streak > 1], [medals, medals === 1 ? 'medal' : 'medals', medals > 0], [bikes, bikes === 1 ? 'bike' : 'bikes', bikes > 0], [far, 'km', metres > 0]].filter(([, , on]) => on).slice(0, 3);
  $('stats').hidden = !list.length;
  $('stats').replaceChildren(...list.map(([value, label]) => {
    const [item, b] = ['span', 'b'].map((tag) => document.createElement(tag));
    b.textContent = value;
    item.append(b, label);
    return item;
  }));
  $('stats').insertAdjacentHTML('beforeend', '<em>Profile<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></em>');
}

// What the statistics come from, see src/progress.ts
const device = store.get('device') ?? Math.random().toString(36).slice(2, 10);
store.set('device', device);
// Best times didn't always keep their bike, but the ride they come from does.
function named(it) {
  for (const [at, best] of Object.entries(it.best)) {
    if (best[2]) continue;
    const [date, n] = at.split('.').map(Number);
    try {
      const { time, bike } = JSON.parse(store.get(n > 1 ? levelKey('record5', date, n) : `record5.${cityOf(date)}.${courseOf(date).goal}.${date}`));
      if (Math.abs(time - best[0]) < 0.02) best[2] = bike;
    } catch { /* no longer there */ }
  }
  return check(it);
}
let progress = started();
function started() {
  try {
    const it = JSON.parse(store.get('progress'));
    if (it) return named(check(it));
  } catch { /* broken: put it together again */ }
  // Before there was one, the streak and the kilometres were kept by themselves, and the medals only with the best rides.
  let [far, it] = [0, empty()];
  try {
    for (const name of Object.keys(localStorage)) {
      const [, id, goal, date] = name.match(/^bikerdemo\.record5\.(\w+)\.([\d-]+|level\d\w*)\.(\d+)$/) ?? [];
      if (!id) continue;
      const { time, trace, bike } = JSON.parse(localStorage.getItem(name));
      far += trace.at(-1);
      const n = goal === String(brief(id).goal) ? 1 : [2, 3].find((k) => goal === levelName(k, Number(date))) ?? 0; // 0 for challenges of one's own and goals of the past
      const most = n && cityOf(Number(date)) === id ? goldAt(Number(date), n) : 0;
      if (most) it = reached(it, Number(date), n, time, medal(most, time), bike);
    }
  } catch { /* storage off */ }
  const last = Number(store.get('last'));
  for (let i = 0; last && i < Number(store.get('days')); i++) it = rode(it, last - i);
  return farther(it, device, Number(store.get('metres')) || far);
}

function keepProgress(next) {
  progress = next;
  store.set('progress', JSON.stringify(progress));
  if (store.get('owner')) send({ type: 'progress', progress });
}

// The website tells what is kept with the account. `who` stands for the player, `link` is the address of their profile. If somebody else used this phone before, what
// they did stays with their account.
function catchUp({ who, progress: kept, link: address }) {
  if (typeof who !== 'string') return;
  link = typeof address === 'string' && /^https:\/\//.test(address) ? address : null;
  const theirs = check(kept);
  const next = [null, who].includes(store.get('owner')) ? merge(progress, theirs) : theirs;
  store.set('owner', who);
  if (JSON.stringify(next) === JSON.stringify(theirs)) {
    progress = next;
    store.set('progress', JSON.stringify(next));
  } else keepProgress(next);
  if (atHome) stats();
  if (atHome && page) offer(page);
}

// Choosing a ride: a challenge or a free ride, and the bike
const ICONS = {
  ride: '<svg class="ic" viewBox="0 0 24 24"><path class="fill" d="M7 5v14l12-7z"/></svg>',
  night: '<svg class="ic" viewBox="0 0 24 24" role="img" aria-label="At night"><path class="fill" d="M13 1 6 4 2 11l3 8 7 4 7-2 4-6-6 2-6-4-1-6z"/></svg>',
  have: '<svg class="ic" viewBox="0 0 24 24" role="img" aria-label="Collected"><path d="m5 12.500 5 5L19.500 7"/></svg>',
  lock: '<svg class="ic" viewBox="0 0 24 24"><path d="M8 11V8a4 4 0 0 1 8 0v3"/><rect class="fill" x="5.5" y="11" width="13" height="9" rx="2"/></svg>',
  free: '<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path class="fill" d="m15.5 8.5-2 5-5 2 2-5z"/></svg>',
  best: '<svg class="ic" viewBox="0 0 24 24"><path class="fill" d="m12 4 2.4 5.2 5.6.7-4.1 3.9 1.1 5.6-5-2.8-5 2.8 1.1-5.6L4 9.9l5.6-.7z"/></svg>',
};

// The challenges of a day, for the buttons that start them
function ridesOf(date) {
  const id = cityOf(date);
  const { startName, goalName } = courseOf(date);
  return Array.from({ length: levels(id) }, (_, i) => {
    const n = i + 1;
    const event = eventAt(date, n);
    const more = { ...planOf(id, n, event), ...specialOf(dayInfo(date).levels[n]) };
    return { is: n, spot: spotOf(date, id, n, event), event, night: more.look === 'night', story: more.story, icon: event ? ICONS.best : levels(id) > 1 ? String(n) : ICONS.best, title: more.name ?? (levels(id) > 1 ? 'Day ride' : 'The challenge'), text: more.trip ?? `${startName} to ${goalName}`, time: bestTime(date, n), gold: goldAt(date, n), closed: date === day && n > 1 && !event && !passed(date, n - 1) };
  });
}
// A special event or the first level that isn't finished yet
const favourite = (list) => list.find((o) => !o.closed && !o.time);

function rideButton(o, list) {
  const button = document.createElement('button');
  const won = o.time && o.gold ? medal(o.gold, o.time) : null;
  Object.assign(button, { type: 'button', disabled: Boolean(o.closed) });
  button.classList.toggle('event', Boolean(o.event));
  button.innerHTML = `<i>${o.closed ? ICONS.lock : o.icon}</i><b></b><span></span>${o.time ? `<em class="${won ?? ''}">${clockText(o.time)}</em>` : ''}`;
  button.querySelector('b').textContent = o.title;
  button.querySelector('span').textContent = o.closed ? `Finish ${list.find((l) => l.is === o.is - 1 && l.event)?.title ?? `level ${o.is - 1}`} first` : o.text;
  return button;
}

// The map with the challenges, and what the chosen one is about
let atlas = null;
// Its size, and how much of it lies below the name of the city and below the sheet
const room = () => [$('atlas').clientWidth, $('atlas').clientHeight, $('city-badge').getBoundingClientRect().bottom - $('atlas').getBoundingClientRect().top, $('sheet').offsetHeight];
let peek = null; // a level that is still closed, but looked at
function chart(where, list, id        ) {
  const best = favourite(list.filter((o) => o.is !== 'free'));
  const signs = list.map((o) => ({ ...o, next: o === best && where !== 'yesterday', icon: o.closed ? ICONS.lock : o.is === 'free' ? BIKE : o.icon, tick: o.time ? ICONS.have : '', medal: o.time && o.gold ? medal(o.gold, o.time) : null }));
  const o = signs.find((each) => each.is === (peek ?? choice)) ?? signs[0];
  paintBadge($('city-badge'), 52, id, list.length > 2 ? list.filter((each) => each.is !== 'free').map((each) => Boolean(each.time)) : undefined);
  const about = $('about');
  about.className = o.closed ? 'closed' : '';
  about.children[0].textContent = o.title;
  about.children[1].className = o.medal ?? '';
  about.children[1].textContent = o.time ? clockText(o.time) : o.spot?.km ? `${o.spot.km} km` : '';
  about.children[2].textContent = o.closed ? `Finish ${list.find((l) => l.is === o.is - 1 && l.event)?.title ?? `level ${o.is - 1}`} first` : o.text;
  $('share-day').hidden = !o.time || dateOf(where) > day;
  $('go').disabled = Boolean(o.closed);
  requestAnimationFrame(() => {
    if (!atHome || page !== where) return;
    atlas ??= new Atlas($('atlas'), (is) => {
      const one = atlas.list.find((l) => l.is === is);
      peek = one?.closed ? is : null;
      if (!peek) choice = is;
      offer(page);
    });
    atlas.ready = atlas.show(id, signs.filter((each) => each.is !== 'free'), peek ?? choice, signs.find((each) => each.is === 'free'), room());
  });
}
const BIKE = '<svg class="ic" viewBox="0 0 24 24"><circle cx="5.500" cy="15.500" r="4"/><circle cx="18.500" cy="15.500" r="4"/><path d="M5.500 15.500 9 8.500h6.500l-4 7zM9 8.500l2.500 7M15 5.500h2.500l1 10M7.500 6.500h3"/></svg>';

function offer(where) {
  lessons = false; // whatever loads for the first ride, this page wants its own city
  const same = page === where;
  if (!same) peek = null;
  page = where;
  const secret = where === 'tomorrow' && !PREVIEW;
  const date = dateOf(where);
  const id = cityOf(date);
  const { name } = brief(id);
  const list = secret ? [] : ridesOf(date);
  if (where !== 'yesterday') (list         ).push({ is: 'free', icon: ICONS.free, title: 'Free ride', text: secret ? 'Have a look around already' : 'Or set your own challenge' });
  // Today a special event or the first level that isn't finished yet, otherwise the first on the list
  if (!same || !list.some((o) => o.is === choice && !o.closed)) choice = (where !== 'yesterday' && favourite(list)?.is) || list[0].is;
  text('when', { yesterday: 'Yesterday', today: 'Today', tomorrow: 'Tomorrow', trial: online ? 'Trying out, not recorded' : 'Trying out' }[where]);
  text('choose-city', secret ? HIDDEN : name);
  $('choose-city').classList.toggle('long', !secret && name.length > 8);
  cities(id, where === 'trial' && eventOn(date)?.event);
  text('choose-hint', secret ? hintAt(id) : { free: 'No goal and no clock. Just ride.' }[choice] ?? list.find((o) => (o.is === choice)       )?.story ?? 'Draw the fastest way, then ride it.');
  $('options').replaceChildren(...list.map((o) => {
    const button = rideButton(o, list);
    button.setAttribute('aria-pressed', (o.is === choice)       );
    button.addEventListener('click', () => { choice = o.is; offer(where); });
    return button;
  }));
  if (!waiting) text('go-text', 'Ride');
  chart(where, list, id);
  $('show').hidden = where !== 'yesterday' || !bestOf(date, choice          );
  prepare().catch(() => { /* `go` tries again and tells */ });
  document.body.classList.add('choose');
  const stable = bikes();
  if ($('stable').dataset.list !== String(stable)) {
    $('stable').dataset.list = stable;
    $('stable').style.setProperty('--n', stable.length > 3 ? 3.3 : stable.length); // part of the fourth shows that there are more
    $('stable').classList.toggle('many', stable.length > 2);
    $('stable').replaceChildren(...stable.map((id) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', id: `go-${id}`, className: 'bike' });
      const name = document.createElement('b');
      name.textContent = BIKES[id].name;
      const picture = document.createElement('canvas');
      picture.dataset.bike = id;
      button.append(picture, name);
      button.style.setProperty('--on-face', LANE[id].text);
      button.addEventListener('click', () => take(id));
      return button;
    }));
  }
  if (stable.includes(ride.bike)) refresh();
  else take(fitting(ride.bike, stable));
  drawGarage();
}

// Until the launch, the name of the city opens a list of all of them. Another city than today's is only tried out: its times
// stay apart from those of its real days and count for nothing. The special events are there as well.
function cities(id        , event        ) {
  $('pick-city').hidden = !PREVIEW;
  if (!PREVIEW) return;
  if (!$('pick-city').options.length) {
    const special = Object.assign(document.createElement('optgroup'), { label: 'Special days' });
    special.append(...Object.keys(EVENTS).filter((each) => trialEvent(each, day, EVENTS[each])).map((each) => new Option(`${EVENTS[each].name}, ${brief(EVENTS[each].city).name}`, each)));
    $('pick-city').replaceChildren(...CITIES.map((each) => new Option(brief(each).name, each)), special);
  }
  $('pick-city').value = event || id;
}
// On the website, an admin holds down the name of the city instead, on the start screen or on the page of a city. For all others,
// nothing happens.
function openCities() {
  const today = Object.assign(document.createElement('button'), { type: 'button', textContent: `${brief(cityOf(day)).name}, today` });
  today.addEventListener('click', () => { $('cities').close(); leaveChoice(); enter(); });
  const [plain, special] = [trials.filter((date) => !eventOn(date)), trials.filter(eventOn)];
  $('city-list').replaceChildren(today, ...[...plain, ...special].map((date) => {
    const { name } = brief(cityOf(date));
    const event = eventOn(date)?.event;
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: event ? `${EVENTS[event].name}, ${name}` : name });
    button.addEventListener('click', () => {
      $('cities').close();
      page = null; // so that the first level is chosen
      trial = date;
      otherDay('trial');
    });
    return button;
  }));
  $('cities').showModal();
}
$('cities').addEventListener('click', (e) => { if (e.target === $('cities')) $('cities').close(); });
$('close-cities').addEventListener('click', () => $('cities').close());
for (const id of ['today', 'choose-city']) {
  const at = $(id);
  let hold      = 0;
  let from = null;
  let held = false;
  const stop = () => { clearTimeout(hold); };
  at.addEventListener('pointerdown', (e) => {
    stop();
    held = false;
    if (!trials || (id === 'choose-city' && !['today', 'trial'].includes(page))) return;
    from = [e.clientX, e.clientY];
    hold = setTimeout(() => { held = true; openCities(); }, 550);
  });
  at.addEventListener('pointermove', (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 12) stop(); });
  for (const end of ['pointerup', 'pointercancel', 'pointerleave']) at.addEventListener(end, stop);
  at.addEventListener('contextmenu', (e) => { if (trials) e.preventDefault(); });
  at.addEventListener('click', (e) => { if (held) { e.stopPropagation(); held = false; } }); // letting go isn't a tap on the city
}
$('pick-city').addEventListener('change', () => {
  const id = $('pick-city').value;
  page = null; // so that the first level is chosen
  if (id === cityOf(day)) return offer('today');
  trial = EVENTS[id] ? trialEvent(id, day, EVENTS[id]) : trialOf(id, day);
  offer('trial');
});

// For testing until the launch: forget what was done on the day shown, with times, medals, open levels and drawn ways.
// It can't be undone, so it takes a second tap soon after the first.
const doneOn = (date        ) => {
  try { return Object.keys(localStorage).filter((k) => /^bikerdemo\.(record\d|way|making)\./.test(k) && k.split('.')[2] === cityOf(date) && k.endsWith(`.${date}`)); } catch { return []; }
};
let sure      = 0; // timer that takes the question back
let asked = 0; // when it was asked: a double tap is no answer
function ask(on) {
  clearTimeout(sure);
  sure = on ? setTimeout(ask, 3000) : 0;
  asked = performance.now();
  $('reset').classList.toggle('sure', Boolean(on));
  const where = page ?? 'today';
  text('reset', !PREVIEW ? (on ? 'Tap again to delete them for good' : 'Reset my times of today') : on ? 'Tap again to forget them' : `Reset the rides of ${where === 'today' ? 'today' : brief(cityOf(dateOf(where))).name}`);
}

function reset() {
  if (!sure) return ask(true);
  if (performance.now() - asked < 400) return;
  if (PREVIEW) return forget();
  clearTimeout(sure); // the server first, so that the two never disagree
  sure = 0;
  $('reset').classList.remove('sure');
  $('reset').disabled = true;
  text('reset', 'Resetting');
  return send({ type: 'reset' });
}

// The website's answer to an admin's reset
function wiped({ ok }) {
  $('reset').disabled = false;
  if (!ok) return text('reset', 'That didn’t work. Tap to try again');
  $('menu').close();
  if (atHome) forget();
}

function forget() {
  const where = page ?? 'today';
  $('menu').close();
  for (const k of doneOn(dateOf(where))) store.drop(k.slice('bikerdemo.'.length));
  keepProgress({ ...progress, best: Object.fromEntries(Object.entries(progress.best).filter(([at]) => !at.startsWith(`${dateOf(where)}.`))), bikes: Object.fromEntries(Object.entries(progress.bikes).filter(([, date]) => date !== dateOf(where))) });
  left = page = null; // so that the first level is chosen again, and its map appears as new
  if (where === 'today') { // the whole day begins again, with its city a secret
    store.drop('revealed');
    leaveChoice();
    hide();
    return front();
  }
  offer(where);
}

function leaveChoice() {
  page = null;
  document.body.classList.remove('choose');
  front();
}

// The bike for the next ride
let stand = null; // shows it
function take(bike        , wait ) {
  stand ??= new Stage(ride.bike);
  stand.show(bike, wait);
  ride.bike = bike;
  ride.restart?.();
  ridden(bike);
  refresh();
}

function drawGarage() {
  for (const canvas of document.querySelectorAll                   ('.bike canvas[data-bike]')) {
    const [c, w, h] = fit(canvas);
    if (!w || !h) continue;
    c.clearRect(0, 0, w, h);
    const long = canvas.dataset.bike === 'berlin-cargo';
    const k = Math.min(h / 1.32, w / (long ? 2.24 : 2));
    c.translate(w / 2 + (long ? 0.115 * k : 0), h * 0.96);
    c.scale(k, k);
    drawBike(c, canvas.dataset.bike, 0, { rider: false, detail: true });
  }
}

// Choose at a junction. A finished way can come back with Undo.
function choose(turn) {
  const planned = route.complete;
  if (planned) snapshot();
  if (turn()) keep();
  else if (planned) history.pop();
}

// Boosters

function boost(offer) {
  if (!offer || over()) return;
  const there = route.same(offer);
  if (there) {
    // What already helped in this ride stays used.
    if (!ride.remove(there)) say('Already used');
  } else if (ride.place(offer)) {
    if (!teacher) say(JOKERS[offer.kind].name);
    [told, lesson] = [4, JOKERS[offer.kind].does];
    play('place');
    if (!ride.pocket) choosing = false;
  }
  else {
    nudge = 1;
    return;
  }
  if (finger?.base) finger.boosts = [...route.boosts]; // a finger that bends the way meanwhile keeps them
  keep();
  refresh();
}

// The joker button: while riding it helps with what lies ahead. In a pause it shows all good spots.
function press() {
  if (riding) return boost(ahead());
  if (!route.legs.length) return say('Draw your line first');
  if (!ride.pocket && !choosing && !placed()) return say('All jokers used');
  choosing = !choosing;
  refresh();
}

// Jokers on the way that haven't helped yet, so they can still come back
const placed = () => route.boosts.some((b) => !ride.used.has(nameOf(b)));

// All of them back at once. Undo puts them where they were.
function resetJokers() {
  if (riding || over() || !placed()) return;
  snapshot();
  for (const b of [...route.boosts]) ride.remove(b);
  if (finger?.base) finger.boosts = [...route.boosts];
  say('Jokers are back');
  keep();
  refresh();
}

// Look for good spots whenever the way, the bike or the jokers changed, a little in each frame.
function lookAhead() {
  if (riding || over() || active() || looking) return;
  const now = `${ride.bike} ${ride.d} ${route.nodes} ${JSON.stringify(route.boosts)}`;
  if (now !== scouted) {
    scouted = now;
    jokers = [];
    scouting = ride.pocket ? scout(route, ride.bike, ride.clock ? ride.d + 20 : 0, jokers) : null;
  }
  for (const end = performance.now() + 5; scouting && performance.now() < end; ) if (scouting.next().done) scouting = null;
}

// Those to show on the map. While riding there are none, the bike would be past them too soon.
const spots = () => (!choosing || riding || over() || active() || scouting || !ride.pocket ? [] : jokers.filter((j) => !route.same(j.offer)));

// What a joker could help with next. The faster the time, the further ahead.
const ahead = () => (riding && !city.roam && ride.pocket ? ride.ahead(loose ? 170 : 400) : null);

let said = 0;
function say(text        , long = 1.2) {
  $('call').textContent = text;
  said = long;
}

// Touch and mouse

function lift() {
  if (active()) {
    if (finger.kind === 'bend') store.set('bent', '1');
    if (!city.roam && (route.complete || !riding)) loose = false;
    if (finger.kind === 'draw' && !city.roam && !route.complete && !route.missing.length) {
      // Close to the flag is close enough. It stands above its spot.
      const [x, y] = city.nodes[city.goal];
      if (Math.abs(map.px(x) - finger.x) < 44 && Math.abs(map.py(y) - 14 - finger.y) < 52) route.extend(city.goal, ride.locked);
    }
    keep();
  }
  finger = null;
  refresh();
}

stage.addEventListener('pointerdown', (e) => {
  try { stage.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
  wake();
  const [x, y] = [e.offsetX, e.offsetY];
  if (document.activeElement === $('find-text')) return void $('find-text').blur(); // the first touch only puts the keyboard away
  const sign = map.signAt(x, y);
  if (sign) return choose(() => ride.turnTo(sign.to));
  if (over()) restart(); // the result makes way for the map
  if (e.isPrimary) touches.clear(); // a finger whose end never arrived would block all others
  touches.set(e.pointerId, [x, y]);
  if (touches.size > 1) {
    if (active()) lift();
    finger = null;
    return;
  }
  const end = city.nodes[route.end];
  const near = Math.hypot(map.px(end[0]) - x, map.py(end[1]) - y) < (route.legs.length ? START : START * 2);
  const [wx, wy] = map.toWorld(x, y);
  // Where the way crosses itself, the part still ahead counts.
  const grip = GRIP[riding ? 1 : 0] / map.s;
  let on = ride.clock && !over() ? route.closest(wx, wy, ride.d - 5) : null;
  if (!on || on.off > grip) on = route.closest(wx, wy);
  const onWay = on && on.off < grip;
  // While riding, the part behind the bike stays. In a pause, bending it goes back to the start.
  const ridden = onWay && riding && on.d < ride.d - 5;
  const kind = picking || looking ? 'pan' : near && !route.complete ? 'draw' : onWay && !ridden ? 'bend' : 'pan';
  finger = { id: e.pointerId, kind, x, y, start: [x, y], moved: 0, from: on, ridden };
});

stage.addEventListener('pointermove', (e) => {
  const before = touches.get(e.pointerId);
  if (!before) return;
  const now = [e.offsetX, e.offsetY];
  touches.set(e.pointerId, now);
  if (touches.size === 2) {
    const [a] = [...touches].filter(([id]) => id !== e.pointerId).map(([, p]) => p);
    const reach = (p) => Math.max(20, Math.hypot(p[0] - a[0], p[1] - a[1]));
    map.zoom(reach(now) / reach(before), (a[0] + now[0]) / 2, (a[1] + now[1]) / 2);
    map.pan((now[0] - before[0]) / 2, (now[1] - before[1]) / 2);
    return;
  }
  if (finger?.id !== e.pointerId) return;
  const was = finger.moved;
  finger.moved += Math.hypot(now[0] - before[0], now[1] - before[1]);
  if (finger.ridden && was <= 10 && finger.moved > 10) say('Already ridden');
  if (finger.kind === 'pan') return map.pan(now[0] - before[0], now[1] - before[1]);
  if (was <= 10 && finger.moved > 10) {
    if (finger.kind === 'bend' && finger.from.d < ride.d - 5) rewind();
    snapshot();
    if (finger.kind === 'bend') Object.assign(finger, { base: [...route.nodes], boosts: [...route.boosts], grip: route.point(finger.from.d) });
    else finger.pen = new Pen(route, ride.locked, 40 / map.s, map.s < 0.13);
  }
  [finger.x, finger.y] = now;
});

for (const type of ['pointerup', 'pointercancel']) {
  stage.addEventListener(type, (e) => {
    touches.delete(e.pointerId);
    if (finger?.id !== e.pointerId) return;
    if (type === 'pointerup' && finger.moved <= 10) tap(finger.x, finger.y);
    lift();
  });
}

// Otherwise the click that follows a tap could hit a button that the tap made appear.
stage.addEventListener('touchend', (e) => e.preventDefault(), { passive: false });
stage.addEventListener('contextmenu', (e) => e.preventDefault());
stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (over()) restart();
  map.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e.offsetX, e.offsetY);
}, { passive: false });

// Cafés, the ferry and the places to pass. The player finds the way, not the game: a tap only takes the ferry, takes a
// sign off the way again, or bends a finished way through a café. It never leads the line on.
const ASK = 'Draw a line to it';
function visit(what) {
  const ferry = what.ferry && what; // a street of its own
  if (ferry && ferry.a === city.start && ride.clock) {
    if (riding) return say('Only from the start');
    restart();
  }
  const on = ferry ? route.legs.findIndex((l) => l.street === ferry) : route.nodes.indexOf(what);
  const pier = ferry ? route.nodes.indexOf(ferry.a) : -1;
  if (ferry && ferry.a !== city.start && (pier < 0 || pier < ride.locked - 1)) return say(pier < 0 ? 'Draw a line to its pier first' : 'Too late for this ferry');
  if (!ferry && on >= 0 && on < ride.locked) return; // the bike is past it or heading there
  const stop = city.stops.has(what);
  if (!ferry && on < 0 && (stop || !route.complete)) return say(ASK);
  snapshot();
  let nodes;
  if (ferry) nodes = [...route.nodes.slice(0, pier + 1), ...(on < 0 ? [ferry.b] : [])]; // the line goes on from the pier
  else if (stop || (on >= 0 && !route.complete)) { // back to the place before it, or to shortly before the café
    nodes = route.nodes.slice(0, on);
    nodes.length = Math.max(ride.locked, stop ? nodes.findLastIndex((n) => city.stops.has(n)) + 1 : on);
  } else if (on >= 0) { // the shortest way without the café
    const at = route.legs[on - 1].start;
    const far = route.legs.findIndex((l) => l.start > at + 700);
    const [a, b] = [Math.max(ride.locked - 1, route.legs.findIndex((l) => l.start > at - 700)), far < 0 ? route.nodes.length - 1 : far];
    const past = city.way(route.nodes[a], route.nodes[b], [what]);
    nodes = [...route.nodes.slice(0, a + 1), ...past, ...route.nodes.slice(b + 1)];
  } else {
    const [x, y] = city.nodes[what];
    const { d, off } = route.closest(x, y, ride.clock ? ride.d : 0) ?? { d: ride.d, off: 0 };
    nodes = route.via(d, what, off, ride.locked);
  }
  if (!nodes) return void history.pop();
  Object.assign(route, { nodes });
  route.measure();
  play('place');
  keep();
  refresh();
}

function tap(x        , y        ) {
  if (picking) return pick(x, y);
  if (looking) return;
  const [wx, wy] = map.toWorld(x, y);
  const on = route.closest(wx, wy);
  // Tapping a pastry bends a finished way through it.
  const treat = [...city.treats.keys()].find((n) => !route.nodes.includes(n) && Math.hypot(map.px(city.nodes[n][0]) - x, map.py(city.nodes[n][1]) - y) < 22);
  const joker = map.jokerAt(x, y);
  if (joker) return boost(joker.offer);
  const sight = sightAt(map, x, y);
  if (sight) return visit(sight.what);
  if (treat !== undefined) {
    if (!route.complete) return say(ASK);
    snapshot();
    const [tx, ty] = city.nodes[treat];
    const { d, off } = route.closest(tx, ty);
    const nodes = route.via(Math.max(d, ride.d), treat, off, ride.locked);
    if (!nodes?.includes(treat)) return void history.pop();
    route.nodes = nodes;
    route.measure();
    play('place');
    return keep();
  }
  if (on && on.off * map.s < 26 && !city.roam) boost(route.offer(on.d, 24 / map.s));
}

function sketch(dt        ) {
  if (!active()) return;
  // Drawing towards an edge moves the map along.
  const { clientWidth: w, clientHeight: h } = stage;
  const [x0, y0] = finger.start; // a line taken near an edge stays put until the finger goes further out
  const push = (v, low, high) => (v < low ? (low - v) / low : v > high ? Math.min(1, (v - high) / 70) : 0);
  const [dx, dy] = [push(finger.x, Math.min(x0, w * 0.12), Math.max(x0, w * 0.86)), push(finger.y, Math.min(y0, h * 0.24), Math.max(y0, h * 0.72))];
  if (dx || dy) map.pan(-dx * w * 0.7 * dt, -dy * w * 0.7 * dt);
  const [x, y] = map.toWorld(finger.x, finger.y);
  if (finger.kind === 'draw') {
    if (!finger.warned && city.barred(x, y, 20 / map.s)) {
      finger.warned = true;
      say(city.barrier ?? 'Closed today', 2.2);
    }
    return finger.pen.to(x, y);
  }
  if (finger.at?.[0] === x && finger.at[1] === y) return;
  finger.at = [x, y];
  ride.bend(finger, x, y, 26 / map.s, map.s < 0.13);
}

const quiet = (on) => {
  mute(on);
  document.body.classList.toggle('muted', on);
};

for (const [id, act] of Object.entries({
  leave: home, now: enter, begin: enter, local: () => { offer('today'); take($('local').dataset.bike); },
  learn: () => { $('menu').close(); if (page) leaveChoice(); learn(); }, straight: () => offer('today'),
  ranking: () => send({ type: 'open', what: 'ranking', day, level: 1 }), account: () => { $('menu').close(); send({ type: 'open', what: 'account' }); },
  standing: () => send({ type: 'open', what: standing.open, day: standing.day, level: standing.level }),
  back: leaveChoice, reset, go, show: () => go(true), stand: () => take(other()),
  sound: () => {
    const on = !document.body.classList.contains('muted');
    store.set('muted', on ? '1' : '');
    quiet(on);
  },
  trouble: () => tellUs(true), tell: () => handOver(() => tellUs(false)), 'my-profile': () => handOver(() => openProfile()), 'close-menu': () => $('menu').close(), explain: () => handOver(explain), 'close-key': () => $('key').close(), 'skip-first': () => { did('skipped'); toToday(); }, 'close-log': () => $('log').close(), 'tell-send': pass,
  stats: () => openProfile(), got: () => openProfile(), 'leave-profile': closeProfile, 'share-profile': shareProfile,
  more, 'next-fact': nextFact, 'close-facts': () => $('facts').close(),
  main, again, switch: switchBike, watch, unwatch, rewatch, 'put-back': putBack, 'share-film': shareFilm, share, 'share-day': shareDay, 'close-card': () => $('card').close(), 'card-send': sendCard, 'card-words': copyCard, undo, clear, yesterday: () => otherDay('yesterday'), roam: () => otherDay('tomorrow'), own,
  play: () => run('play'), fast: () => run('fast'), fastest: () => run('fastest'),
  pause: () => { if (riding) main(); },
  restart: () => restart(riding), boost: press, 'reset-jokers': resetJokers, gust: () => boost(ride.gust()),
})) $(id).addEventListener('click', () => { wake(); act(); });
for (const button of document.querySelectorAll('.menu')) button.addEventListener('click', () => { wake(); openMenu(); });

addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || atHome || resuming || picking || looking || film || $('facts').open || $('log').open || $('menu').open || $('key').open || $('card').open || document.body.classList.contains('profile')) return;
  if (e.key === 'z' && !riding) return undo();
  if (e.ctrlKey || e.metaKey) return;
  const steer = (way) => () => { if (loose && riding) choose(() => ride.steer(way)); };
  const act = {
    r: () => restart(riding), f: () => run({ play: 'fast', fast: 'fastest', fastest: 'play' }[speed]), ' ': main,
    ArrowLeft: steer(-1), ArrowRight: steer(1), ArrowUp: () => boost(ahead()), t: () => { if (!$('gust').hidden) boost(ride.gust()); },
  }[e.key];
  if (!act || (e.key === ' ' && (e.target           ).tagName === 'BUTTON')) return;
  e.preventDefault();
  act();
});

// The game loop

// In a challenge, time only runs while the way leads all the way to the goal, also while a line is being drawn on.
const held = () => riding && !city.roam && (!route.complete || (active() && finger.kind === 'draw'));

function update(dt        ) {
  time += dt;
  said = Math.max(0, said - dt);
  nudge = Math.max(0, nudge - dt * 2);
  told = Math.max(0, told - dt);
  sketch(dt);
  const blank = !route.legs.length && !finger && !city.roam;
  hint += ((blank ? 1 : 0) - hint) * Math.min(1, dt * 6);
  if (loose && riding) ride.drift();
  if (!riding) {
    if (ride.mode === 'spent') ride.step(dt);
    return;
  }
  if (gold && ride.clock > 40 && !store.get('chased')) {
    store.set('chased', '1');
    [told, lesson] = [6, 'Stay ahead of the gold dot'];
  }
  // Waiting at a red light passes more quickly than riding.
  const pace = (teacher ? teacher.flow : loose ? EASY : PACE) * SPEEDS[speed] * ride.idles(loose, teacher) * (active() ? DRAW_PACE : 1);
  if (held()) owed = 0;
  else for (owed += dt * pace; owed >= STEP && riding; owed -= STEP) {
    if (!city.roam) ride.record();
    ride.step();
    if (ride.mode !== 'ride') finish();
  }
  tell();
  if (teacher) teacher.look(ride, dt);
  else if (!onLane && route.legs[ride.now]?.street.lane === 'street' && ride.v > 5) {
    onLane = true;
    if (!store.get('lane')) say('Bike street!');
    store.set('lane', '1');
  }
}

// Sounds and words for what just happened on the ride
const explained = new Set     (); // powers explained since the page was loaded
function tell() {
  for (const [name, value] of ride.news.splice(0)) {
    play(name, value);
    if (name === 'dots') say(`−${eatenOn(city, ride, value)} s`, 0.7);
    if (name === 'treat' && !teacher) say(city.roam ? `${city.treatName}! ${value} s of push` : `${city.treatName}! −${value} s`);
    if (['push', 'dock', 'corner'].includes(name) && !explained.has(name)) {
      explained.add(name);
      say(BIKES[ride.bike].power);
    }
    if (name === 'wave') say(`Green wave ×${value}!`);
    if (name === 'stop') say(city.kilos ? `${value}! ${ride.kilos ? `Only ${ride.kilos} kg left` : 'No more load'}` : `${value}!`);
    if (name === 'join') say(`${value}!`);
    if (name === 'gone') say(`${value} has left already`);
    if (name === 'mass') say('Critical mass! No more red lights', 2.5);
    if (name === 'cafe') say(`${city.cafeName ?? 'Coffee'}! +${Math.round(value * 100)}%`);
    if (!['treat', 'wave', 'stop', 'join', 'mass', 'push', 'dock', 'corner'].includes(name)) continue;
    const p = route.point(ride.d);
    burst(map.px(p.x), map.py(p.y), name === 'corner' || name === 'push' ? 7 : 16, 0.5);
  }
}

let fresh = false; // a new best, not yet the ghost

// The card after a ride
function result() {
  const done = ride.mode === 'done';
  if (city.practice) return passedPractice(done);
  while (search && done) dig();
  const won = done && !borrowed ? medal(gold, ride.time) : null;
  const next = marks(gold).filter((m) => m.time < ride.time).at(-1);
  $('result').className = won ?? '';
  text('prize-name', ride.late ? 'Too late' : !done ? 'Out of strength' : won ? `${won}!` : 'You made it!');
  text('prize-best', ride.late ? city.sorry ?? `${ride.late} is under water` : !done ? `${kilometres(ride.left)} before the goal` : bygone() ? againstBest() : !record ? `${clockText(ride.time)}, your first time` : beaten > 0.05 ? `New best, ${seconds(beaten)} faster` : beaten > -0.5 ? 'Exactly your best time' : `${seconds(-beaten)} behind your best`);
  text('prize-next', done && borrowed ? 'Just for fun, it doesn’t count' : ride.late ? city.advice ?? 'Try another order' : !done ? (city.cafes.size ? `A ${city.cafeName ?? 'café'} gives you new strength` : 'Try a shorter way') : next ? `${next.name} is ${seconds(ride.time - next.time)} away${spare()}` : `${seconds(gold - ride.time)} under gold`);
  play(done ? won ?? 'home' : 'spent');
  if (won || beaten > 0.05) burst(stage.clientWidth / 2, stage.clientHeight * 0.55, won === 'Gold' ? 160 : 80);
}

// Two things about cycling in the city and how to get a bike there, for who wants to know. The row under the result says what it is and shows the first one's title.
let hand = [];
const seenCards = () => { try { return JSON.parse(store.get('cards')) ?? {}; } catch { return {}; } };
function dealCards() {
  const about = FACTS[city.of];
  hand = ride.mode === 'done' && !city.practice && !city.secret && about?.cards ? deal(about, seenCards()[city.of]) : [];
  if (!hand.length) return;
  text('more-city', city.name);
  text('more-title', hand[0].title);
}

const make = (tag, words        , to         ) => {
  const el = Object.assign(document.createElement(tag), { textContent: words });
  if (to) Object.assign(el, { href: to, target: '_blank', rel: 'noopener' });
  return el;
};
function sheet(card) {
  const el = make('article', '');
  el.append(Object.assign(make('i', card.list ? 'Bike services' : 'Bike fact'), { className: 'badge' }));
  if (card.list) {
    const list = make('ul', '');
    for (const { name, what, url } of card.list) {
      const link = make('a', '', url);
      link.append(make('b', name), make('span', what));
      list.append(make('li', ''));
      list.lastChild.append(link);
    }
    const day = new Date(`${card.checked}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    el.append(make('h3', `Get a bike in ${city.name}`), list, make('small', `Checked on ${day}. This game is made by someone who works for Dance and Swapfiets.`));
    return el;
  }
  const learn = Object.assign(make('a', 'Learn more', card.url), { className: 'learn' });
  learn.insertAdjacentHTML('beforeend', '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16 17 7M9.500 7H17v7.500"/></svg>'); // it leaves the game
  const from = make('small', `Source: ${card.source}`);
  if (card.also) from.append(', ', make('a', card.also.source, card.also.url));
  const foot = make('div', '');
  foot.append(learn, from);
  el.append(make('strong', card.big), make('h3', card.title), make('p', card.text), foot);
  return el;
}

function more() {
  did('facts');
  text('facts-title', `Cycling in ${city.name}`);
  $('deal').replaceChildren(...hand.map(sheet));
  $('dots').replaceChildren(...hand.map(() => make('i', '')));
  $('facts').showModal();
  $('deal').scrollLeft = 0;
  turned();
}

const cardNow = () => Math.round($('deal').scrollLeft / Math.max(1, $('deal').clientWidth));
function turned() {
  if (!$('facts').open) return;
  const n = Math.min(cardNow(), hand.length - 1);
  [...$('dots').children].forEach((dot, i) => dot.classList.toggle('on', i === n));
  text('next-fact', n < hand.length - 1 ? 'Next' : 'Done');
  const all = seenCards();
  const seen = (all[city.of] ??= []);
  if (seen.at(-1) === hand[n].id) return;
  all[city.of] = [...seen.filter((id) => id !== hand[n].id), hand[n].id]; // the latest is last
  store.set('cards', JSON.stringify(all));
}

function nextFact() {
  if (cardNow() >= hand.length - 1) return $('facts').close();
  $('deal').scrollTo({ left: (cardNow() + 1) * $('deal').clientWidth, behavior: quick() ? 'auto' : 'smooth' });
}
$('deal').addEventListener('scroll', turned, { passive: true });
$('facts').addEventListener('click', (e) => { if (e.target === $('facts')) $('facts').close(); }); // beside the cards

// After the first ride: what the game is about
function passedPractice(done) {
  store.set('learned', '1');
  $('result').className = 'Gold';
  text('prize-name', done ? 'You’ve got it!' : 'Out of strength');
  text('prize-best', 'The stronger the green, the faster.');
  text('prize-next', 'You get 3 jokers for each challenge.');
  play(done ? 'home' : 'spent');
  if (done) burst(stage.clientWidth / 2, stage.clientHeight * 0.55, 80);
}

// What could still help to win it
function spare() {
  if (city.suits && city.suits !== ride.bike) return ', maybe with another bike';
  const left = ride.pocket;
  return left ? `, and you had ${left} joker${left > 1 ? 's' : ''} left` : '';
}

// On the website, a ride of the day goes to the page around the game, which has it checked and knows the ranking.
let standing = null; // what became of it: { id, day, level, open }, `open` is what a tap opens
const LATER = {
  login: ({ place, riders }) => [place ? `You’d be about ${nth(place)} of ${riders}. Keep your place` : 'Keep your place in the ranking', 'account'],
  name: () => ['Choose a name for the ranking', 'account'],
  offline: () => ['Saved. We’ll hand it in when you’re back online'],
  'slow down': () => ['Saved. It counts in a minute'],
  closed: () => ['This city is closed. Your time stays on this phone'],
  reload: () => ['There is a new version. Tap to load it', 'reload'],
  refused: () => ['We couldn’t check this ride'],
};
const nth = (n        ) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

function tellStanding(words, open ) {
  Object.assign(standing, { open });
  text('standing', words);
  $('standing').disabled = !open;
  refresh();
}

async function handIn() {
  standing = null;
  if (ride.mode !== 'done' || !city.date || city.past || city.date > day) return;
  const at = city;
  const record = { day: at.date, level: at.level, bike: ride.bike, rules: RULES, shownMs: Math.round(ride.time * 1000), moves: ride.log, making: making && JSON.parse(JSON.stringify(making.log)) };
  const mine = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, day: at.date, level: at.level };
  if (online) {
    standing = mine;
    tellStanding('Checking your ride');
  }
  // The game's own referee comes first. If it disagrees, the rules have a gap, which the diary tells.
  const work = judge(at, record);
  let verdict = work.next();
  while (!verdict.done) {
    await breather();
    verdict = work.next();
  }
  const { ok, ms, why } = verdict.value           ;
  if (!ok || ms !== record.shownMs) jot(`The referee says ${ok ? ms : why}, the game ${record.shownMs}, level ${at.level}, ${record.moves.length} changes`);
  if (ok) send({ type: 'ride', id: mine.id, ride: record });
  else if (standing === mine) tellStanding(...(LATER.refused()              ));
}

// The result as a text to send, without giving the way away: the time, the medal and the jokers used
const CUPS = { Gold: '🥇 ', Silver: '🥈 ', Bronze: '🥉 ' };
const SIGNS = { light: '🚦', smooth: '🪨', wind: '💨' };
function brag() {
  const cup = CUPS[medal(gold, ride.time)] ?? '';
  const used = Object.keys(SIGNS).map((kind)        => [kind, [...ride.used].filter((name) => name.startsWith(kind)).length]).filter(([, n]) => n);
  const jokers = used.map(([kind, n]) => `${SIGNS[kind]} ${JOKERS[kind].name}${n > 1 ? ` ×${n}` : ''}`).join(', ');
  return `${NAME} ${city.name}, level ${city.level}${city.levelName ? `: ${city.levelName}` : ''}\n${cup}${clockText(ride.time)} on the ${BIKES[ride.bike].name}\n${jokers ? `Jokers: ${jokers}` : 'Without jokers'}${invite()}`;
}

function answer({ id, ms, best, place, riders }) {
  if (standing?.id === id) tellStanding(best < ms ? `Your best is ${nth(place)} of ${riders}` : `${nth(place)} of ${riders} today`, 'ranking');
}

function putOff({ id, why, ...rest }) {
  if (standing?.id === id && Object.hasOwn(LATER, why)) tellStanding(...(LATER[why](rest)                    ));
}

// A message to whoever makes the game, with the diary if the player agrees. The website keeps it, elsewhere it can be copied.
// A ride waits meanwhile and goes on afterwards.
function tellUs(broken) {
  if (opening || leaving || $('log').open) return;
  troubled = false;
  halt();
  spotted = whereabouts();
  text('tell-where', spotted && `We add where you are: ${spotted}`);
  text('log-title', broken ? 'What happened?' : 'Tell us');
  text('diary', diary());
  text('tell-send', online ? 'Send' : 'Copy');
  text('tell-note', online ? '' : 'There is no connection to us yet. Copy it and paste it into a message.');
  $('tell-diary').checked = broken;
  $('tell-send').disabled = false;
  $('log').showModal();
}

$('log').addEventListener('close', carryOn);

// A ride waits while the menu, the profile or a message is open, and goes on afterwards.
let waits = false;
function halt() {
  if (!riding) return;
  riding = false;
  waits = true;
  refresh();
}
function carryOn() {
  if (!waits) return;
  waits = false;
  if (atHome || over() || resuming) return;
  riding = true;
  refresh();
}

// The menu: everything that isn't needed for the next ride, behind the same button in the same corner of every screen
function openMenu() {
  if (opening || leaving || veil?.asked || $('menu').open) return;
  halt();
  $('learn').hidden = !atHome; // it would end the ride
  $('explain').hidden = atHome;
  $('reset').hidden = !atHome || !(PREVIEW || (trials && [null, 'today'].includes(page)));
  if (atHome) ask(false);
  $('menu').showModal();
}
// The key to the map
function explain() {
  $('key-jam').hidden = city.look !== 'jam';
  $('key-group').hidden = !city.groups.size;
  $('key-dots').hidden = !city.dots;
  const c = $('key-treat').getContext('2d');
  c.setTransform(3, 0, 0, 3, 72, 39);
  c.clearRect(-24, -13, 48, 26);
  c.fillStyle = C.ink; c.beginPath(); c.arc(0, 0, 12.5, 0, 7); c.fill();
  c.fillStyle = C.line; c.beginPath(); c.arc(0, 0, 10.8, 0, 7); c.fill();
  c.scale(7.6, 7.6);
  drawTreat(c, city.of);
  $('key').showModal();
}
$('key').addEventListener('close', carryOn);
$('key').addEventListener('click', (e) => { if (e.target === $('key')) $('key').close(); });
let handing = false; // on to something else for which the ride keeps waiting
function handOver(next) {
  handing = true;
  $('menu').close();
  next();
}
$('menu').addEventListener('close', () => { // comes a moment after close()
  if (!handing) carryOn();
  handing = false;
});
$('menu').addEventListener('click', (e) => { if (e.target === $('menu')) $('menu').close(); }); // beside it

// Where in the game that is, for the message
let spotted = '';
function whereabouts() {
  if (atHome || !city) return '';
  const what = city.practice ? 'first ride' : city.roam ? 'free ride' : city.own ? 'own challenge' : `level ${city.level}`;
  const when = looking ? 'watching yesterday’s best way' : over() ? `after the ride, ${clockText(ride.time)}` : ride.clock ? `${clockText(ride.time)} into the ride` : 'before the ride';
  const street = !looking && !over() && ride.clock ? route.legAt(ride.d)?.street.name : '';
  return [city.name, what, BIKES[ride.bike].name, when, street].filter(Boolean).join(', ');
}

async function pass() {
  const words = $('tell-words').value.trim();
  const log = $('tell-diary').checked ? diary().slice(-19000) : '';
  const report = [VERSIONS, spotted, log].filter(Boolean).join('\n');
  if (!words && !log) return $('tell-words').focus();
  $('tell-send').disabled = true;
  if (online) {
    text('tell-note', 'Sending');
    return send({ type: 'feedback', text: words.slice(0, 2000), report });
  }
  const done = await copy([words, report].filter(Boolean).join('\n\n'));
  text('tell-note', done ? 'Copied' : 'Can’t copy here. A screenshot helps too');
  $('tell-send').disabled = false;
}

function thank({ ok }) {
  text('tell-note', ok ? 'Thank you! We read every message' : 'That didn’t work. Your words are still here, so try again later');
  $('tell-send').disabled = false;
  if (ok) $('tell-words').value = '';
}

// All times of the day chosen on the map, for whoever comes back to share them later
function bragDay() {
  const date = dateOf(page);
  const done = ridesOf(date).filter((o) => o.time);
  const all = levels(cityOf(date));
  const lines = done.map((o) => {
    const bike = BIKES[progress.best[`${date}.${o.is}`]?.[2]]?.name;
    return `${CUPS[o.gold && medal(o.gold, o.time)] ?? ''}${clockText(o.time)} ${o.title}${bike ? ` on the ${bike}` : ''}`;
  });
  return [`${NAME} ${brief(cityOf(date)).name}${all > 1 ? `, ${done.length} of ${all} challenges` : ''}`, ...lines].join('\n') + invite();
}

const invite = () => (online ? '' : ''); // where to play, once there is an address
const where = () => (online ? 'Demo' : '');
const handful = (n        ) => (n ? `${n} joker${n > 1 ? 's' : ''}` : 'no jokers');

function share() {
  const { of, level, date } = city;
  const title = ridesOf(date).find((o) => o.is === level)?.title ?? city.levelName ?? city.name;
  const one = { level, title, time: clockText(ride.time), medal: medal(gold, ride.time), bike: BIKES[ride.bike].name, colour: inkOf(ride.bike), jokers: handful(ride.used.size) };
  hold({ of, city: city.name, date: dated(date), night: city.look === 'night', bike: ride.bike, rides: [one], levels: levels(of), where: where() }, brag(), `${of}-level-${level}`, 'time');
}

function shareDay() {
  const date = dateOf(page);
  const of = cityOf(date);
  const bikeOn = (o) => progress.best[`${date}.${o.is}`]?.[2];
  const done = ridesOf(date).filter((o) => o.time);
  const rides = done.map((o) => ({ level: o.is, title: o.title, time: clockText(o.time), medal: o.gold ? medal(o.gold, o.time) : null, bike: BIKES[bikeOn(o)]?.name, colour: inkOf(bikeOn(o)) }));
  hold({ of, city: brief(of).name, date: dated(date), night: done.every((o) => o.night), bike: done.map(bikeOn).findLast((id) => BIKES[id]) ?? 'dance', rides, levels: levels(of), where: where() }, bragDay(), of, 'day');
}

// The picture, looked at before it goes anywhere. Making it ahead leaves the tap on "Share" to the share menu.
let parcel      = null; // { file, words, src, kind }. Without `kind` it has been counted
async function hold(what                                , words        , name        , kind        ) {
  try {
    const blob = await new Promise      ((then, fail) => { (postcard(what)                     ).toBlob((b) => (b ? then(b) : fail(new Error('no picture'))), 'image/jpeg', 0.92); });
    const file = new File([blob], `${NAME.toLowerCase()}-${name}.jpg`, { type: 'image/jpeg' });
    parcel = { file, words, src: URL.createObjectURL(blob), kind };
  } catch (error) { // better the words alone than nothing
    jot(`No picture: ${error?.stack ?? error}`);
    did('shared', kind);
    return sendWords(words);
  }
  $('card-picture').src = parcel.src;
  $('card-picture').alt = words;
  text('card-send', shares(parcel.file) ? 'Share' : 'Save picture');
  text('card-words', 'Copy as text');
  $('card').showModal();
}
const counting = () => { if (parcel.kind) did('shared', parcel.kind); parcel.kind = null; }; // once, however it goes
async function sendCard() {
  const button = $('card-send');
  if (button.disabled) return;
  const { file, words } = parcel;
  counting();
  button.disabled = true;
  try {
    const how = await deliver(file, file.name, words);
    if (parcel?.file === file) text('card-send', { tap: 'Tap again', shared: 'Share again', saved: 'Saved', declined: shares(file) ? 'Share' : 'Save picture' }[how]);
  } catch (error) {
    jot(`Picture not saved: ${error?.stack ?? error?.code ?? error}`);
    text('card-send', 'Can’t save here');
  }
  button.disabled = false;
}
async function copyCard() { counting(); text('card-words', await copy(parcel.words) ? 'Copied' : 'Can’t copy here'); }
$('card').addEventListener('close', () => {
  URL.revokeObjectURL(parcel?.src);
  parcel = null;
  $('card-picture').removeAttribute('src');
});
$('card').addEventListener('click', (e) => { if (e.target === $('card')) $('card').close(); });

async function sendWords(words        ) {
  try {
    return await navigator.share({ text: words });
  } catch (error) {
    if (error.name === 'AbortError') return; // they changed their mind
  }
  say(await copy(words) ? 'Copied!' : 'Can’t copy here'); // the frame around the game may not allow sharing
}

// If need be the old way. While a dialog is open, only what is in it can be selected.
async function copy(words        ) {
  try { await navigator.clipboard.writeText(words); } catch {
    const area = Object.assign(document.createElement('textarea'), { value: words, readOnly: true });
    (document.querySelector('dialog[open]') ?? document.body).append(area);
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    return done;
  }
  return true;
}

// How the way was made, as a short film to watch and to share

let clip = null; // the video of it: { blob } once it is made, { stop } before
let reel = null; // what it is about: { city, town, log, gold }

function watch() {
  did('replay');
  while (search) dig();
  screen({ city, town, log: making.log, gold });
}

async function screen(what) {
  reel = what;
  document.body.classList.add('watching');
  $('replay').hidden = false;
  const { clientWidth: w, clientHeight: h } = $('film');
  const foot = $('unwatch').parentElement.offsetHeight; // the buttons stand on the film's sheet
  film = new Film(reel.city, reel.town, reel.log, w, h, { gold: reel.gold, who: reel.who, foot, ratio: Math.min(2, devicePixelRatio || 1) });
  // On the day itself others still have to find their way.
  const early = reel.city.date >= day;
  text('film-note', early ? 'You can share it from tomorrow on' : '');
  text('share-film', 'Share video');
  $('share-film').hidden = true;
  $('share-film').hidden = early || Boolean(reel.who) || !(await possible()); // nobody shares the way of somebody else
}

// The replays of past days
let fetching = '';
const past = () => shelf().filter((s) => s.date < day && s.level && cityOf(s.date) === s.id && worth(s.name));
function worth(name        ) {
  try { return new Making(JSON.parse(store.get(name))).worth; } catch { return false; }
}

function replays() {
  document.body.classList.add('shelf');
  $('shelf-list').replaceChildren(...past().map(({ name, id, date, level }) => {
    const { tries, gold: goal, start, goal: end, special } = JSON.parse(store.get(name));
    const best = Math.min(...tries.filter(([, , , done]) => done).map(([, , ms]) => ms)) / 1000;
    const won = goal ? medal(goal, best) : null;
    const button = document.createElement('button');
    const [i, b, span, em] = ['i', 'b', 'span', 'em'].map((tag) => document.createElement(tag));
    const when = date === day - 1 ? 'Yesterday' : new Date(date * 864e5).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
    i.textContent = level;
    b.textContent = brief(id).name;
    const about = `${when}, ${special?.name ?? planOf(id, level, special?.event)?.name ?? (start ? `${start[0]} to ${end[0]}` : 'Day ride')}`;
    span.textContent = about;
    em.textContent = clockText(best);
    em.className = won ?? '';
    button.type = 'button';
    button.append(i, b, span, em);
    button.addEventListener('click', async () => {
      if (fetching) return;
      fetching = name;
      span.textContent = 'Loading the city';
      try {
        await load(...mapsOf(id, level, special?.event));
        const log = JSON.parse(store.get(name));
        const at = Object.assign(buildCity({ ...log.special, city: id, key: log.key ?? date, level, roll: log.roll, start: log.start, goal: log.goal }), { date });
        if (!fits(at, log)) span.textContent = 'The map has changed since then';
        else {
          span.textContent = about;
          if (document.body.classList.contains('shelf')) screen({ city: at, town: townOf(at), log, gold: log.gold ?? 0 });
        }
      } catch { span.textContent = 'No connection. Try again'; }
      fetching = '';
    });
    return button;
  }));
}

// The profile: what the player has collected and ridden, over the start screen or the map
let link = null; // its address on the website, if the player shares it there
const signed = () => rider ?? store.get('name') ?? '';
function openProfile(theirs ) {
  const own = !theirs?.progress;
  $('profile-name').value = own ? signed() : String(theirs.name ?? '').slice(0, 16);
  $('profile-name').readOnly = !own || Boolean(rider);
  $('share-profile').hidden = !own || !(Object.keys(progress.best).length || Object.keys(progress.bikes).length); // nothing to show yet
  text('share-profile', 'Share as a picture');
  fill($('profile-body'), { progress: own ? progress : check(theirs.progress), today: day, cityOf, ride: own ? borrowBike : null, replays: own && atHome && past().length ? replays : null });
  document.body.classList.add('profile');
  $('profile').scrollTop = 0;
}

function closeProfile() {
  document.body.classList.remove('profile');
  carryOn();
}

// A collected bike on a free ride in today's city
function borrowBike(id        ) {
  if (!atHome) leaveMap(true);
  setTimeout(() => {
    choice = 'free';
    page = 'today';
    offer('today');
    take(id);
    closeProfile();
  }, atHome ? 0 : 300);
}

async function shareProfile() {
  const button = $('share-profile');
  if (button.disabled) return;
  did('shared', 'profile');
  button.disabled = true;
  try {
    const paper      = poster({ progress, today: day, cityOf, name: signed(), link });
    const blob = await new Promise((then, fail) => { paper.toBlob((b) => (b ? then(b) : fail(new Error('no picture'))), 'image/png'); });
    const how = await deliver(blob, `${NAME.toLowerCase()}-profile.png`, `My bike rides on ${NAME}${link ? `: ${link}` : ''}`);
    text('share-profile', { tap: 'Ready. Tap to share', shared: 'Share again', saved: 'Saved', declined: 'Share as a picture' }[how]);
  } catch (error) {
    jot(`No picture: ${error?.stack ?? error?.code ?? error}`);
    text('share-profile', 'That didn’t work. Try again');
  }
  button.disabled = false;
}
$('profile-name').addEventListener('change', () => { store.set('name', $('profile-name').value.trim().slice(0, 16)); });
$('profile-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('profile-name').blur(); });

function putBack() { document.body.classList.remove('shelf'); }

// The website shows how another player built a way. That comes from their device, so it can hold anything.
let guest = false;
async function showReplay(message) {
  guest = true;
  const { day: on, level, replay } = message;
  const back = { day: on.day, level };
  try {
    const { gold: goal } = on.levels[level];
    await load(...mapsOf(on.city, level, on.levels[level].event));
    if (film || riding) return;
    const at = Object.assign(buildCity({ ...on.levels[level], city: on.city, key: on.key, level }), { date: on.day });
    if (!fits(at, replay.making)) throw new Error('it does not fit the map');
    await screen({ city: at, town: townOf(at), log: replay.making, gold: goal, who: String(replay.username), back });
  } catch (error) {
    jot(`No replay: ${error?.message ?? error}`);
    send({ type: 'unplayed', ...back });
  }
}

function rewatch() { film.t = 0; }

function unwatch() {
  film.close();
  film = null;
  if (reel.back) send({ type: 'open', what: 'ranking', ...reel.back });
  if (clip) clip.stop = true;
  clip = null;
  $('replay').hidden = true;
  $('film').width = 0;
  document.body.classList.remove('watching');
  refresh(); // the film had colours of its own
}

function project(dt        ) {
  if (clip && !clip.blob) return; // all power to the video
  const [c] = fit($('film'));
  if (film.ready()) film.t = Math.min(film.long, film.t + dt);
  film.draw(c);
}

async function shareFilm() {
  if (clip && !clip.blob) return; // being made
  const button = $('share-film');
  const mine = (clip ??= { blob: null, stop: false });
  const label = (words        ) => { if (clip === mine) button.textContent = words; };
  try {
    if (!mine.blob) {
      did('shared', 'film');
      label('Making it, 0%');
      const copy = new Film(reel.city, reel.town, reel.log, WIDE / 2, HIGH / 2, { gold: reel.gold, mark: true, ratio: 2 });
      mine.blob = await shoot(copy, (k) => label(`Making it, ${Math.round(k * 100)}%`), () => mine.stop);
      if (!mine.blob || clip !== mine) return;
    }
    const how = await deliver(mine.blob, `${NAME.toLowerCase()}-${reel.city.of}-level-${reel.city.level}.mp4`, `${reel.city.levelName ?? reel.city.name} on ${NAME}`);
    label({ tap: 'Ready. Tap to share', shared: 'Share again', saved: 'Saved', declined: 'Share video' }[how]);
  } catch (error) {
    jot(`No video: ${error?.stack ?? error?.code ?? error}`);
    if (!mine.blob && clip === mine) clip = null;
    button.textContent = mine.blob ? 'Can’t save here' : 'That didn’t work. Try again';
  }
}

// A ride in yesterday's city, next to the best one found for that bike
function againstBest() {
  const late = ride.time - (bestOf(city.date, city.level)[ride.bike]?.time ?? Infinity);
  return late < -0.5 ? `You beat the best way found by ${seconds(-late)}!` : `${late < 0.5 ? 'As fast as' : `${seconds(late)} behind`} the best way found`;
}

// Look a little further for the gold time.
function dig() {
  const { done, value } = search.next();
  if (done) [gold, search] = [value, null];
}

const seconds = (s) => (s < 99.5 ? `${Math.max(1, Math.round(s))} s` : `${clockText(Math.round(s))} min`);

function finish() {
  if (counted()) steps.look(ride, route, spotNow());
  if (counted() && ride.mode === 'spent') did('spent', ride.late ? 'late' : 'tired');
  if (!city.practice) store.set('rode', '1');
  riding = false;
  owed = 0;
  if (ride.mode === 'done' && !city.practice) {
    beaten = record ? record.time - ride.time : 0;
    if (!bygone() && !passing() && (!record || beaten > 0.05)) {
      store.set(key('record5'), JSON.stringify({ time: ride.time, bike: ride.bike, nodes: route.nodes, trace: ride.trace, got: [...ride.got.values()] }));
      fresh = true;
    }
  }
  gained = null;
  dealCards();
  if (over()) result();
  if (counted() && ride.mode === 'done') did('finished', ((!city.practice && gold && medal(gold, ride.time)) || 'none').toLowerCase());
  count();
  keep();
  if (over()) noteTry();
  handIn();
  if (over()) lift();
  refresh();
}

// A city's own bike is collected by finishing one of the city's challenges with it, today's or yesterday's. The best way of
// yesterday doesn't count, as the game drew it, and neither do cities that are only tried out.
const earns = () => Boolean(city.date) && !isTrial(city.date) && !borrowed && BIKES[ride.bike].city === city.of;
let gained = null; // the bike just collected

function boast() {
  $('got').style.setProperty('--pale', behind(gained));
  text('got-name', `The ${BIKES[gained].name} is yours`);
  $('got-bike').replaceWith(Object.assign(portrait(gained, 92, 58, Math.min(3, devicePixelRatio || 1)), { id: 'got-bike' }));
}

// Add a ride that reached the goal to what the player has done. `result` has found the gold time by now.
function count() {
  if (ride.mode !== 'done' || city.practice || page === 'trial') return;
  let next = farther(progress, device, route.length);
  if (challenge()) next = rode(next, day);
  if (city.date && !bygone()) next = reached(next, city.date, city.level, ride.time, medal(gold, ride.time), ride.bike);
  if (earns() && !(ride.bike in next.bikes)) {
    gained = ride.bike;
    next = collected(next, gained, city.date);
    boast();
  }
  keepProgress(next);
}

// A clock whose digits all take the same room, as those of the typeface don't
function digits(id        , words        ) {
  const at = $(id);
  if (at.dataset.words === words) return;
  at.dataset.words = words;
  at.innerHTML = [...words].map((l) => (l >= '0' && l <= '9' ? `<i>${l}</i>` : l)).join('');
}

const text = (id        , value) => $(id).textContent !== value && ($(id).textContent = value);

// The line under the time
function note() {
  if (over()) {
    const n = ride.waits.size;
    const lost = n ? `${Math.round(ride.waited)} s at ${n} red light${n > 1 ? 's' : ''}` : 'No red lights';
    if (city.groups.size) return `${ride.crew} riders, −${ride.saved} s, ${lost.toLowerCase()}`;
    return ride.saved ? `${lost}, −${ride.saved} s from ${city.dots ? 'new lanes' : 'pastries'}` : lost;
  }
  if (held()) return 'Draw on to the goal to ride on';
  if (told > 0 && !teacher) return lesson;
  if (choosing) return !ride.pocket ? 'All jokers are on your line' : !route.complete ? 'Finish your line to see the joker spots' : scouting ? 'Looking for the best spots' : spots().length ? 'Tap a spot to save that much time' : 'No joker saves time on this line';
  if (looking) return `${city.levelName ?? 'Day ride'}: ${city.startName} to ${city.goalName}`;
  if (picking?.street) return `Tap your ${picking.start === null ? 'start' : 'goal'} on ${picking.street.name}`;
  if (picking) return picking.start === null ? 'Tap your start, or search for it' : 'Now your goal';
  if (city.roam && (!riding || ride.clock < 12)) return 'Ride where you like';
  if (!route.legs.length) return city.practice ? 'First ride' : 'Times to beat'; // the task is below
  if (riding && loose && ride.clock < 40) return 'Tap an arrow to choose the way';
  if (riding) {
    if (city.groups.size) return ride.mass ? `Critical mass: ${ride.crew} riders` : `${ride.crew} of ${city.mass} riders`;
    if (city.kilos && ride.kilos) return `${ride.kilos} kg of papers on the bike`;
    if (ride.parcels.length) return `${ride.parcels.length} parcel${ride.parcels.length > 1 ? 's' : ''} on the bike`;
    if (ride.rest) return 'A short break';
    if (ride.held) return ride.held === 'bridge' ? city.queue ?? 'Waiting for the boat to pass' : city.queue ?? 'Waiting for a gap in the demo';
    if (city.rules.march?.marks && ride.route.legs[ride.now] && city.flow(ride.route.legs[ride.now].street, ride.clock) === city.rules.march.pace) return 'The racers are here. Turn off!';
    if (ride.aboard) return ride.clock < ride.sails ? 'Waiting for the ferry' : 'On the ferry';
    return ghost ? versus() : '';
  }
  if (!route.complete && city.stops.size && route.missing.length) return city.spare ? (city.stops.size - city.spare === 1 ? `Pick ${route.missing.map((n) => city.stops.get(n).name).join(' or ')}` : 'Pick one more') : `Still missing: ${route.missing.map((n) => city.stops.get(n).name).join(', ')}`;
  if (!route.complete) return ride.mode === 'end' ? 'Draw on from the end of your line' : city.groups.size ? `${kilometres(route.length)}, ${outlook()}` : `${kilometres(route.length)} so far`;
  if (!ride.clock && ride.before?.size && String(route.nodes) === tried) return 'Avoid the red lights';
  if (city.groups.size && !ride.clock) return `${kilometres(route.length)}, ${outlook()}`;
  const late = !ride.clock && pressing(city) && foresee(route, ride.bike).ride.late;
  if (late) return `${kilometres(route.length)}, too late for ${late}`;
  const means = ride.clock ? '' : forecast(city, route, ride.bike);
  if (means) return `${kilometres(route.length)}, ${means}`;
  if (!store.get('bent')) return `${kilometres(route.length)}. Drag your line to change it`;
  return kilometres(route.length);
}

// How many riders the way that is drawn brings together
function outlook() {
  const { ride: ahead } = foresee(route, ride.bike);
  return ahead.mode === 'ride' ? 'counting riders' : `${ahead.mass ? `critical mass of ${ahead.crew}` : `${ahead.crew} of ${city.mass} riders`}${ahead.saved ? `, −${ahead.saved} s` : ''}`;
}

// How the ride compares to the best one. The row always says something and only changes when the gap really did,
// at most once a second, so that it doesn't flicker.
let gapShown = 0;
let gapAt = 0; // `time` of the last look
function versus() {
  const now = ride.clock > 5 ? ghost.gap(ride) : 0;
  if (ride.clock <= 5) gapShown = 0;
  else if (Math.abs(time - gapAt) > 1) {
    gapAt = time;
    if (Math.abs(now - gapShown) > 0.8) gapShown = Math.round(now);
  }
  return gapShown ? `${Math.abs(gapShown)} s ${gapShown > 0 ? 'behind' : 'ahead of'} your best` : 'Level with your best';
}

// The street the bike is on. Bits between two streets, as on big crossings, don't count, and no name shows only for a moment.
let road = '';
let roadAt = 0; // `time` of the last change
function here() {
  const { legs } = route;
  const name = legs[ride.now]?.street.name;
  if (!name || name === road || (road && Math.abs(time - roadAt) < 0.7)) return road || (city.secret ? SECRET : city.name);
  let [a, b] = [ride.now, ride.now];
  while (legs[a - 1]?.street.name === name) a--;
  while (legs[b + 1]?.street.name === name) b++;
  if (!road || legs[b].start + legs[b].length - legs[a].start > 40) [road, roadAt] = [name, time];
  return road;
}

// What the street under the bike offers to bikes, beside its name: the number of the route and the km/h more it gives
let perkAt = 0; // `time` of the last change
function perk() {
  const street = document.body.classList.contains('underway') ? route.legs[ride.now]?.street : null;
  const label = street?.extra ? `${street.route ? `${street.routes[0].name}  ` : ''}+${street.extra}` : '';
  if (label === $('perk').textContent || (street && Math.abs(time - perkAt) < 0.7)) return;
  perkAt = time;
  text('perk', label);
  $('perk').hidden = !label;
  $('perk').className = ['', 'path', 'route', 'highway'][street?.extra ?? 0];
}

const MEDAL = ['Bronze', 'Silver', 'Gold'];
let shownMedals = '';

// The hills along the way, above the progress bar. Climbs are red, descents green.
let profile = null;
function hills() {
  $('hills').hidden = !route.complete; // nothing to show yet
  const { clientWidth } = $('hills');
  if (!clientWidth) return;
  if (profile?.nodes === route.nodes && profile.length === route.length && profile.width === clientWidth) return;
  profile = { nodes: route.nodes, length: route.length, width: clientWidth };
  const [c, w, h] = fit($('hills'));
  c.clearRect(0, 0, w, h);
  if (!route.complete) return;
  const spots = Array.from({ length: Math.floor(w / 3) + 1 }, (_, i) => route.point((i / Math.floor(w / 3)) * route.length)).map((p) => city.height(p.x, p.y));
  const low = Math.min(...spots);
  const span = Math.max(25, Math.max(...spots) - low);
  const y = (v) => h - 1 - ((v - low) / span) * (h - 3);
  const step = w / (spots.length - 1);
  for (let i = 1; i < spots.length; i++) {
    const slope = (spots[i] - spots[i - 1]) / (route.length / (spots.length - 1));
    c.fillStyle = slope > 0.018 ? '#ff4326' : slope < -0.018 ? '#00c78b' : '#c6d0db';
    c.beginPath();
    c.moveTo((i - 1) * step, h);
    c.lineTo((i - 1) * step, y(spots[i - 1]));
    c.lineTo(i * step + 0.5, y(spots[i]));
    c.lineTo(i * step + 0.5, h);
    c.fill();
  }
}

// The medals ride along on the progress bar, each as fast as its time asks for. Who stays ahead of one wins it.
function chase(progress) {
  for (const { name, time: goal } of gold ? marks(gold) : []) {
    const at = ride.time / goal;
    const mark = $(`mark-${name}`);
    mark.hidden = at >= 1 || over() || ride.clock === 0;
    mark.style.left = `${Math.max(0, at) * 100}%`;
    mark.classList.toggle('behind', at < progress);
  }
}

// What to do in this challenge, until there is a line. After that, whether it is ready to ride.
function task() {
  const blank = !city.roam && !looking && !picking && !over() && !ride.clock && !route.legs.length;
  $('task').hidden = !blank;
  document.body.classList.toggle('blank', blank);
  if (blank) {
    text('task-do', city.practice ? 'Draw a line to the flag' : city.groups.size ? city.ask : city.dots ? `Eat your way to ${city.goalName}` : city.stops.size ? city.ask ?? 'Draw through all three places, in any order' : `Draw the fastest way to ${city.goalName}`);
    text('task-how', city.practice ? 'Drag from your bike along the dots. Just for practice, nothing counts.' : city.tip ?? 'Drag from your bike to the flag. Green bike routes are faster. Red lights, hills and cobbles cost time, pastries save some.');
  }
  const wait = unready();
  $('main').disabled = wait;
  if (wait) text('main-text', route.missing.length ? 'Places still missing' : 'Draw on to the flag');
  else text('main-text', mainText());
}

// The card of the first ride, and the button it is about
const PICTURES = {
  ...Object.fromEntries(['path', 'street', 'route', 'highway'].map((kind) => [kind, `<svg class="${kind}" viewBox="0 0 32 32"><path class="edge" d="M4 27 28 5"/><path class="lane" d="M4 27 28 5"/><path class="middle" d="M4 27 28 5"/></svg>`])),
  light: document.querySelector('#legend .k-light').outerHTML, smooth: document.querySelector('#legend .k-smooth').outerHTML, wind: document.querySelector('#legend .k-wind').outerHTML,
  treat: '<canvas></canvas>',
};
let pictured = '';
function lessonCard() {
  const card = riding || ride.clock ? teacher?.card : null;
  const on = Boolean(card) && !over();
  $('lesson').classList.toggle('on', on);
  for (const id of ['boost', 'gust']) $(id).classList.toggle('press', on && card.press === id);
  if (teacher) { // each button comes with the card that explains it
    document.body.classList.toggle('no-boost', !teacher.seen.has('light') && !teacher.seen.has('smooth'));
    document.body.classList.toggle('no-gust', !teacher.seen.has('wind'));
  }
  if (!on) return;
  text('lesson-title', card.title);
  text('lesson-text', card.text);
  if (pictured === card.icon) return;
  pictured = card.icon;
  $('lesson-icon').innerHTML = PICTURES[pictured];
  const canvas = $('lesson-icon').querySelector('canvas');
  if (!canvas) return;
  const [c, w, h] = fit(canvas);
  c.translate(w / 2, h / 2);
  c.scale(w / 2.3, w / 2.3);
  drawTreat(c, city.of);
}

// How much is left of the battery or of the rider's strength, 0 to 1
const shownEnergy = {};
function energy(id        , share        ) {
  const left = Math.ceil(share * 200) / 200;
  if (shownEnergy[id] === left) return;
  shownEnergy[id] = left;
  $(id).style.setProperty('--left', left);
  $(id).parentElement.classList.toggle('low', left < 0.2);
}

let kind = 'light'; // the last thing ahead that a joker helps with
function display() {
  digits('time', city.roam ? '' : clockText(ride.time));
  const best = Math.min(record?.time ?? Infinity, fresh ? ride.time : Infinity);
  const top = gold ? medal(gold, best) : null;
  const list = gold ? marks(gold).reverse().map((m) => ({ ...m, won: Boolean(top) && MEDAL.indexOf(m.name) <= MEDAL.indexOf(top), missed: ride.time > m.time })) : [];
  const html = list.map((m) => `<span class="${m.name}${m.won ? ' won' : ''}${m.missed && !over() ? ' missed' : ''}">${clockText(m.time)}</span>`).join('');
  if (html !== shownMedals) $('medals').innerHTML = shownMedals = html;
  text('best', best < Infinity ? `Best ${clockText(best)}` : '');
  text('city', document.body.classList.contains('underway') ? here() : city.secret ? SECRET : city.name);
  $('city').classList.toggle('road', Boolean(road) && document.body.classList.contains('underway'));
  perk();
  text('note', note());
  hills();
  const progress = route.complete ? Math.min(1, ride.d / route.length) : ride.progress;
  $('done').style.transform = `scaleX(${progress})`;
  $('dot').style.left = `${progress * 100}%`;
  chase(progress);
  task();
  const slope = ride.v > 1 ? Math.round(ride.slope * 100) : 0;
  text('unit', Math.abs(slope) < 2 ? 'km/h' : `${slope > 0 ? '▲' : '▼'} ${Math.abs(slope)}%`);
  $('unit').className = Math.abs(slope) < 2 ? '' : slope > 0 ? 'up' : 'down';
  text('speed', String(Math.round(ride.v * 3.6)));
  energy('battery', ride.charge);
  energy('legs', ride.strength);
  $('gauge').classList.toggle('shove', ride.surf > 0);
  const left = ride.pocket;
  const offer = ahead();
  if (offer) kind = offer.kind;
  // While riding, both joker buttons stay as long as there is a joker. Without a use for it, one turns pale.
  const windy = Boolean(route.legs.length) && route.windy(ride.d);
  $('gust').hidden = !riding || city.roam || (!left && !windy);
  $('gust').classList.toggle('on', windy);
  if ($('left').childElementCount !== left) $('left').replaceChildren(...Array.from({ length: left }, () => document.createElement('i')));
  $('boost').dataset.kind = riding ? kind : 'all';
  $('boost').classList.toggle('idle', riding && !offer);
  text('offer', riding && left ? JOKERS[kind].name : choosing ? 'Done' : `${left || 'No'} joker${left === 1 ? '' : 's'}`);
  $('boost').classList.toggle('used', !left);
  $('boost').classList.toggle('ready', !riding && route.complete && left > 0);
  $('boost').classList.toggle('nudge', nudge > 0);
  $('call').classList.toggle('on', said > 0);
  lessonCard();
}

let last = 0;
let beat = 16; // milliseconds between two pictures the screen can show
let shot = 0; // pictures so far

let failed = 0; // pictures in a row that went wrong

// An error in one picture must not stop the game.
function frame(now) {
  requestAnimationFrame(frame);
  try {
    show(now);
    failed = 0;
  } catch (error) {
    jot(`Error in the game: ${error?.stack ?? error}`);
    steps.trouble(error);
    troubled = true;
    stage.width = 0; // a canvas left in the middle of something starts afresh
    if (opening) arrive();
    if (++failed === 30 && riding) {
      riding = false;
      refresh();
    }
  }
}

const PULSE = 2000; // milliseconds between two savings
let pulsed = 0;
function pulse(now) {
  if (now - pulsed < PULSE) return;
  pulsed = now;
  const heap = (performance       ).memory ? `, ${Math.round((performance       ).memory.usedJSHeapSize / 1e6)} MB` : '';
  alive(atHome ? `on the start pages${heap}` : `${city.of} ${city.roam ? 'free ride' : city.own ? 'own challenge' : `level ${city.level}`}, ${riding ? 'riding' : 'pause'} at ${Math.round(ride.clock)} s, ${map.tiles?.sheet?.tiles.size ?? 0} tiles${heap}`);
  if (riding) bank();
}

function show(now) {
  // 60 pictures a second are plenty. Screens with 120 show every second one.
  beat += (Math.min(40, now - ((frame       ).before ?? now)) - beat) * 0.1;
  (frame       ).before = now;
  if (beat < 10 && now - last < 13) return;
  pulse(now);
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  awake(riding && !atHome);
  if (film) return project(dt);
  if (['leaving', 'revealing'].some((one) => document.body.classList.contains(one)) && !landing) return;
  if (atHome) {
    time += dt;
    said = Math.max(0, said - dt);
    $('call').classList.toggle('on', said > 0);
    if (page && (landing || !document.body.classList.contains('below'))) {
      steps.once('chose', { what: { yesterday: 'past', tomorrow: 'next' }[page] ?? 'day' });
      const [c, w, h] = fit($('stand'));
      if (w && h) (stand ??= new Stage(ride.bike)).draw(c, w, h, page === 'tomorrow' && !PREVIEW ? null : cityOf(dateOf(page)), dt);
      const power = $('power');
      const world = stand?.world;
      if (world && power.dataset.bike !== world) {
        power.classList.toggle('new', Boolean(power.dataset.bike));
        power.dataset.bike = world;
        const { sign, line } = BIKES[world];
        power.firstElementChild.innerHTML = `${sign[0]}<small>${sign[1]}</small>`;
        power.lastElementChild.innerHTML = line;
      }
      return;
    }
    const [c, w, h] = fit($('scene'));
    const card = $('now').getBoundingClientRect();
    const hidden = secret();
    cyclist = drawScene(c, w, h, hidden ? 'secret' : cityOf(day), time, { top: card.top, clear: pictureTop(), bikes: ['dance', 'swapfiets', ...Object.keys(BIKES).filter((id) => !hidden && BIKES[id].city === cityOf(day))] });
    return;
  }
  const was = riding;
  const early = ride.clock === 0;
  update(dt);
  if (was !== riding || (early && ride.clock > 0)) refresh();
  const d = Math.min(route.length, ride.d + (riding ? ride.v * owed : 0));
  const spot = { ...route.point(d), d };
  const scene = { city, picking, looking: looking && { waits: ghost?.waits ?? [] }, route, ride, spot, clock: ride.clock, time, hint, jokers: spots(), choosing, turns: riding && loose && !finger ? ride.fork() : -1, planning: !riding && !over() && !looking, record: ghost, ghost: ride.clock > 0 && !over() ? ghost : null, card: riding ? teacher?.card : null, pen: active() && finger.kind === 'draw' ? [finger.x, finger.y] : null, grab: active() && finger.kind === 'bend' ? [finger.x, finger.y] : null };
  const [c, w, h] = fit(stage);
  const ends = sights(city);
  const mode = over() ? 'whole' : riding && !finger && touches.size === 0 ? 'follow' : 'free';
  if (map.cx === null) [map.cx, map.cy, map.s] = (map.w = w, map.h = h, looking ? pastView() : map.fitting(ends, 1, PLAN));
  if (opening && !opening.step(dt, map, now)) arrive();
  if (opening) {
    [map.w, map.h] = [w, h];
    map.draw(c, { ...scene, opening });
    if (++shot % 4 === 0) display();
    return;
  }
  if (shot % 4 === 0 && counted()) steps.look(ride, route, spotNow());
  map.close = !loose ? null : scene.turns < 0 ? [spot.x, spot.y] : city.nodes[route.legs[scene.turns].to];
  map.far = speed === 'fastest';
  map.ahead = route.legs.length ? route.point(Math.min(route.length, d + 260)) : spot;
  map.aim(mode, spot, mode === 'whole' ? [...ends, ...route.nodes.map((n) => city.nodes[n])] : ends, w, h, dt);
  map.draw(c, scene);
  fly(c, dt);
  if (search) dig();
  else lookAhead();
  shot++;
  if (shot % 4 === 0) display();
}

let troubled = begin() === 'stopped'; // something went wrong, now or last time
const cut = banked(); // before anything here saves
quiet(Boolean(store.get('muted')));
if (BIKES[store.get('bike')]) ride.bike = store.get('bike');
refresh();
front();
if (!cut && !online) hide(); // before the city shows for a moment
addEventListener('resize', refresh);
for (const id of ['ranking', 'account', 'legal']) $(id).hidden = !online; // the website has these pages
listen({ day: dawn, progress: catchUp, result: answer, waiting: putOff, replay: showReplay, profile: openProfile, told: thank, wiped });
send({ type: 'ready', rules: RULES });
document.fonts?.addEventListener('loadingdone', () => { map.names = null; });
addEventListener('error', (e) => steps.trouble(e.error));
addEventListener('unhandledrejection', (e) => steps.trouble(e.reason));
requestAnimationFrame(frame);
resume(cut);

// The page can go away any time. Where there is no storage, the frame around the game may keep the ride for a new version.
addEventListener('pagehide', bank);
document.addEventListener('visibilitychange', () => { if (document.hidden) bank(); });
const hot = globalThis.claude?.hot;
hot?.snapshot?.(() => ({ trip: trip(), welcomed: Boolean(store.get('welcomed') || welcomed) }));
const goOn = (data) => {
  welcomed ||= Boolean(data?.welcomed);
  resume(data?.trip);
  const start = () => { hide(); welcome(); };
  if (online) begun.then(start, start); // a replay to show comes first
  else start();
};
if (hot?.ready) hot.ready(goOn);
else goOn(hot?.data);

// For tests and for tuning in the console
globalThis.bikerider = { map, get city() { return city; }, get route() { return route; }, get ride() { return ride; }, get town() { return town; }, get riding() { return riding; }, get opening() { return opening; } };
