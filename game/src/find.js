// Finds streets and landmarks of a city by name, for challenges of one's own. It only knows the map the game has, so
// nothing leaves the device.
import { gap } from './city.js';
                                      

// Landmarks among the buildings, by the names in data/, and what people call the places
export const MARKS = {
  michel: ['Michel', 'St. Michaelis'], townhall: ['Rathaus', 'Town Hall'], elphi: ['Elbphilharmonie', 'Elphi'],
  sacre: ['Sacré-Cœur'], notredame: ['Notre-Dame'], arc: ['Arc de Triomphe'], dome: ['Dôme des Invalides'], pantheon: ['Panthéon'],
  opera: ['Opéra Garnier'], madeleine: ['La Madeleine'], vincent: ['Saint-Vincent-de-Paul'], montparnasse: ['Tour Montparnasse'], eiffel: ['Tour Eiffel', 'Eiffel Tower'],
  gate: ['Brandenburger Tor', 'Brandenburg Gate'], victory: ['Siegessäule', 'Victory Column'], cathedral: ['Berliner Dom', 'Cathedral'],
  reichstag: ['Reichstag', 'Bundestag'], redhall: ['Rotes Rathaus', 'Town Hall'], palace: ['Berliner Schloss', 'Humboldt Forum'], tvberlin: ['Fernsehturm', 'TV Tower'], tvhamburg: ['Fernsehturm', 'TV Tower'],
  central: ['Centraal Station'], rijks: ['Rijksmuseum'], westertoren: ['Westertoren'], royal: ['Koninklijk Paleis', 'Royal Palace'], oudekerk: ['Oude Kerk'], zuiderkerk: ['Zuiderkerk'], munttoren: ['Munttoren'], montelbaan: ['Montelbaanstoren'], mill: ['De Gooyer', 'Windmill'],
};
const ALSO = { Hauptbahnhof: 'Hbf Central Station', Fernsehturm: 'TV Tower', Außenalster: 'Alster', Alexanderplatz: 'Alex', 'Kottbusser Tor': 'Kotti', 'Tempelhofer Feld': 'Tempelhof Airport', Zoo: 'Bahnhof Zoologischer Garten' };
const LONG = 400; // metres from which on a street has more than one spot to choose
const APART = 500; // metres between two streets that only share their name

// Lower case without accents. Umlauts may be typed as they sound, and usual short forms are known.
export function plain(text        ) {
  return text.toLowerCase().replace(/ß/g, 'ss').replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/([aou])e/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim().replace(/str(?= |$)/g, 'strasse')
    .replace(/\b(bd|bvd|blvd)\b/g, 'boulevard').replace(/\bave?\b/g, 'avenue');
}

// Everything that can be found: { name, words, place, nodes }, `nodes` are the junctions it stands for.
export class Finder {
                                                             

  constructor(city      , marks = []) {
    this.city = city;
    this.marks = marks;
    this.list = [];
    const named = new Map          ();
    for (const s of city.streets) if (s.name) named.set(s.name, [...(named.get(s.name) ?? []), s]);
    const add = (name        , also, x        , y        ) => {
      if (named.has(name)) return; // the street says it all
      const node = city.junction(x, y);
      const words = plain(`${name} ${also}`);
      const twin = this.list.find((e) => e.place && plain(e.name) === plain(name) && gap(city.nodes[e.nodes[0]], [x, y]) < 1000);
      if (twin) twin.words += ` ${words}`;
      else if (node !== null) this.list.push({ name, words, place: true, nodes: [node] });
    };
    for (const m of marks) if (MARKS[m.kind]) add(MARKS[m.kind][0], MARKS[m.kind].slice(1).join(' '), m.x, m.y);
    for (const [name, x, y] of city.places) add(name, ALSO[name] ?? '', x, y);
    for (const [name, all] of named) for (const streets of groups(all)) {
      const nodes = [...new Set(streets.flatMap((s) => [s.a, s.b]))];
      this.list.push({ name, words: plain(`${name} ${ALSO[name] ?? ''}`), place: false, streets, nodes, length: streets.reduce((sum, s) => sum + s.length, 0) });
    }
  }

  // The best few for what was typed. Whole beginnings come first, then landmarks, then long streets.
  search(text        , most = 4) {
    const typed = plain(text);
    if (!typed) return [];
    const parts = typed.split(' ');
    const rate = ({ name, words }) => {
      if (words.startsWith(typed)) return [typed, `${typed}strasse`].includes(plain(name)) ? 0 : 1;
      const all = words.split(' ');
      if (parts.every((p) => all.some((w) => w.startsWith(p)))) return 2;
      const joined = words.replaceAll(' ', '');
      return typed.length > 2 && joined.includes(typed.replaceAll(' ', '')) ? 3 : Infinity;
    };
    let hits = this.list.map((e) => [rate(e), e]).filter(([r]) => r < 4);
    if (!hits.length && typed.length > 4) hits = this.list.map((e) => [typo(typed, e.words), e]).filter(([r]) => r < 3); // a letter or two wrong
    return hits.sort(([a, d], [b, e]) => a - b || e.place - d.place || (e.length ?? 0) - (d.length ?? 0)).slice(0, most).map(([, e]) => e);
  }

  // The one junction meant, or null if a long street leaves a choice
  spot(entry) {
    const { nodes, streets, length } = entry;
    if (!streets) return nodes[0];
    if (length > LONG) return null;
    const [x, y] = [0, 1].map((i) => nodes.reduce((sum, n) => sum + this.city.nodes[n][i], 0) / nodes.length);
    return this.closest(entry, x, y);
  }

  closest({ nodes }, x        , y        ) {
    const off = (n        ) => gap(this.city.nodes[n], [x, y]);
    return nodes.reduce((a, b) => (off(b) < off(a) ? b : a));
  }

  // The place next to it, to tell two streets of one name apart
  near({ name, nodes }) {
    const [x, y] = this.city.nodes[nodes[nodes.length >> 1]];
    const off = (p) => gap(p.slice(1), [x, y]);
    return this.city.places.filter((p) => p[0] !== name).reduce((a, b) => (off(b) < off(a) ? b : a))[0];
  }
}

// Streets of one name, split where they lie far apart
function groups(all) {
  const left = new Set     (all);
  const out = [];
  while (left.size) {
    const crew        = [left.values().next().value];
    left.delete(crew[0]);
    for (let i = 0; i < crew.length; i++) for (const s of left) {
      if (![crew[i].pts[0], crew[i].pts.at(-1)].some((p) => [s.pts[0], s.pts.at(-1)].some((q) => gap(p, q) < APART))) continue;
      crew.push(s);
      left.delete(s);
    }
    out.push(crew);
  }
  return out;
}

// How many letters differ between what was typed and the beginning of a name
function typo(typed, name        ) {
  let row = Array.from({ length: name.length + 1 }, (_, j) => j);
  for (let i = 1; i <= typed.length; i++) {
    const next = [i];
    for (let j = 1; j <= name.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (typed[i - 1] === name[j - 1] ? 0 : 1));
    row = next;
  }
  return Math.min(...row) + (typed.length < 8 ? 1 : 0);
}
