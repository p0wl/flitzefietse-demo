// Colours and small drawing helpers that both views share.

// The city is pale with ink streets, blue water and green parks. The way of the bike being ridden is `route`.
                                             

export const C = {
  skyLow: '#f4f6fa', block: '#eef1f6', leaf: '#00a875', cobble: '#7d8598', shade: '#565b70',
  route: '#8f5bff', onRoute: '#ffffff', line: '#ffffff', ink: '#12111c', green: '#00c78b', yellow: '#ffe019', red: '#ff4326', wind: '#4be3b4', glow: '#ffe019', goal: '#ffe019', pin: '#e8361f', best: '#6a7084',
};

// Each bike's line, in a colour of the bike, and the words on it
export const LANE = {
  dance: { colour: '#8450f5', night: '#a47bff', text: '#ffffff' },
  swapfiets: { colour: '#00a9e0', text: '#12111c' },
  'berlin-cargo': { colour: '#e0286f', night: '#ff5c98', text: '#ffffff' },
  'hamburg-wave': { colour: '#2b3bff', night: '#7d8bff', text: '#ffffff' },
  'paris-station': { colour: '#9a5a1f', night: '#e0a55f', text: '#ffffff' },
  'amsterdam-corner': { colour: '#e04a08', night: '#ff7a3d', text: '#ffffff' },
};

// `night` needs a brighter line.
export function paintLane(bike        , night = false) {
  C.route = (night && LANE[bike].night) || LANE[bike].colour;
  C.onRoute = LANE[bike].text;
}

export function rand(n        ) {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
}

const parts = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};

export function mix(a, b, t) {
  const [p, q] = [parts(a), parts(b)];
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

export function poly(c     , colour        , pts         ) {
  c.fillStyle = colour;
  c.beginPath();
  for (let i = 0; i < pts.length; i++) (i ? c.lineTo : c.moveTo).call(c, pts[i][0], pts[i][1]);
  c.fill();
}

// Everything on the map's ground, by day and by night. The colours follow what people know from other maps: pale land, white
// streets with a fine edge, yellow main roads, light blue water, soft green parks. Strong colours are left for what matters in
// the game: the way, the goal, lights, bike routes and signs. `case` is the edge of a street, `thin` a small one from far away, and `far` all of them while
// they get drawn, without an edge (src/opening.ts, src/reveal/map.ts).
// `roofs` belong to all cities, `tint` to each (src/paint.ts).
export const DAY = {
  ground: '#f4f2ed', hills: ['#faf9f6', '#e6e0d4'], street: { 1: '#ffffff', 2: '#ffffff', 3: '#ffdf70' }, case: { 1: '#d8d3c8', 2: '#c6c0b3', 3: '#dfa92f' }, thin: '#dcd7cc', far: { 1: '#dcd7cc', 2: '#cbc4b5', 3: '#f3c246' },
  bikes: { lane: '#00915f', path: '#00915f', street: '#a6e6c4', route: '#008a5a', highway: '#006645', middle: '#ffffff' }, stones: ['#dccbb2', '#ab987b'], busy: { 2: '#ff9a3d', 3: '#e8361f' },
  park: '#bfe9c4', rim: '#a3d9ac', tree: ['#9bd3a8', '#b3e0bc'],
  water: '#9cd8f5', quay: '#74bbdf', wave: 'rgba(255,255,255,.75)', boat: ['rgba(30,90,130,.22)', '#ffffff', '#eef8fd', '#4d8fb5'],
  wall: '#cdc7bb', shadow: 'rgba(70,62,45,.13)', foot: 'rgba(70,62,45,.2)', lamp: '#4a5164', ferry: '#3a7fae',
  names: { place: '#262b38', mark: '#262b38', street: '#5a5f6b', water: '#1f78a8', park: '#24764a', station: '#2f55b5', rim: 'rgba(255,255,255,.94)' },
};
// Snow on roofs and small streets, grey where the city has salted, and pale ice on some canals
export const WINTER = {
  ...DAY, ground: '#fbfcfe', street: { 1: '#ffffff', 2: '#ffffff', 3: '#ffffff' }, case: { 1: '#d3dbe6', 2: '#aab4c4', 3: '#8f9bae' }, thin: '#dbe2eb', far: { 1: '#dbe2eb', 2: '#b6c0ce', 3: '#a5b0c1' }, salted: '#a5b0c1', stones: ['#d9dde4', '#a9b1bf'],
  park: '#e0f2e6', rim: '#c4e2cf', tree: ['#8fbfa1', '#ffffff'], water: '#6fb9e0', quay: '#4f9cc6', ice: '#e2f6ff', scratch: 'rgba(90,150,185,.65)', houses: ['#ffffff'], wall: '#c3ccd9', shadow: 'rgba(40,60,90,.14)',
};
// Orange roofs for King's Day
export const ORANGE = { ...DAY, houses: ['#ff9a3d', '#ffc48c', '#fff4e6'], wall: '#d08a4a', boat: null };
export const NIGHT = {
  ground: '#1a2136', hills: ['#ffffff', '#ccd5e2'], street: { 1: '#38415c', 2: '#56607f', 3: '#b39558' }, case: { 1: '#121829', 2: '#121829', 3: '#5c4a26' }, thin: '#2e3650', far: { 1: '#2e3650', 2: '#56607f', 3: '#b39558' },
  bikes: { lane: '#25b98a', path: '#25b98a', street: '#1f6e5c', route: '#2fd6a3', highway: '#8af5d2', middle: '#0d3b33' }, stones: ['#5b5a63', '#8b8780'], busy: { 2: '#ff9a3d', 3: '#e8361f' },
  park: '#17443f', rim: '#1f5750', tree: ['#1f5f54', '#28705f'],
  water: '#14528c', quay: '#0d3a66', wave: 'rgba(142,227,255,.28)', boat: ['rgba(8,8,24,.4)', '#d5dee8', '#b9c6d4', '#7f93a8'],
  foot: 'rgba(8,8,24,.4)', lamp: '#c9d2e4', ferry: '#cfe6f7',
  names: { place: '#ffffff', mark: '#ffffff', street: '#c3cbdb', water: '#8fd0f5', park: '#7fdcb0', station: '#a9c0ff', rim: 'rgba(16,20,36,.92)' },
};
export const looks = (look        ) => ({ night: NIGHT, winter: WINTER, orange: ORANGE })[look] ?? DAY;
