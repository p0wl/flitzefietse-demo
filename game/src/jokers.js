// Where a joker (a booster) helps on a way, and how much. It tries each spot in a ride of its own.
import { BOOSTERS, Route } from './route.js';
import { Ride } from './ride.js';

export const JOKERS = {
  light: { name: 'Green light', does: 'No waiting at this light' },
  smooth: { name: 'Smooth cobbles', does: 'Cobbles don’t slow you down for 500 m' },
  wind: { name: 'Tailwind', does: '10 km/h faster for 300 m, without getting tired' },
};
const LEAST = 2; // seconds that make a joker worth showing
const EVERY = 150; // metres between tries with a tailwind

// Fills `list` with { offer, kind, d, saves } for the spots still ahead, and yields between the rides.
export function* scout(route       , bike        , from        , list) {
  if (!route.complete || route.boosts.length >= BOOSTERS) return;
  const { city, nodes, boosts, legs } = route;
  const spots = [];
  let stones = false;
  let gust = 0;
  for (const leg of legs) {
    const end = leg.start + leg.length;
    if (leg.light && !route.greens.has(leg.to)) spots.push({ d: end, offer: { kind: 'light', node: leg.to } });
    if (leg.street.stones && !stones) spots.push({ d: leg.start, offer: { kind: 'smooth', from: leg.from, to: leg.to, at: 0 } });
    stones = leg.street.stones;
    for (; gust < end; gust += EVERY) if (!stones && !leg.street.ferry && gust >= leg.start) spots.push({ d: gust, offer: { kind: 'wind', from: leg.from, to: leg.to, at: gust - leg.start } });
  }
  spots.sort((a, b) => a.d - b.d);
  // One ride without another joker. The tries set off from it, shortly before their spot.
  const plain = new Ride(new Route(city, nodes, [...boosts]), bike);
  const tries = [];
  let steps = 0;
  const work = () => ++steps % 1500 === 0;
  for (const spot of spots) {
    if (spot.d < from || plain.route.same(spot.offer)) continue;
    while (plain.mode === 'ride' && plain.d < spot.d - 60) {
      plain.step();
      if (work()) yield;
    }
    tries.push({ ...spot, ride: plain.copy(new Route(city, nodes, [...boosts, spot.offer])) });
  }
  while (plain.mode === 'ride') {
    plain.step();
    if (work()) yield;
  }
  if (plain.mode !== 'done') return;
  for (const { ride, d, offer } of tries) {
    while (ride.mode === 'ride') {
      ride.step();
      if (work()) yield;
    }
    const saves = Math.round(plain.time - ride.time);
    if (ride.mode === 'done' && saves >= LEAST) list.push({ offer, kind: offer.kind, d, saves });
  }
  list.sort((a, b) => b.saves - a.saves);
}
