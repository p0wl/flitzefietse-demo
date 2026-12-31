// Yesterday's best ways, found ahead of time by tools/best.ts, and how the player's own ride compares.
import { Ride } from './ride.js';
import { Route } from './route.js';
                                      

// A way as short text: at each junction, which of its streets to take. Jokers as [kind, junction or leg, metres into it].
export function wrap(city      , { nodes, boosts }) {
  const way = nodes.slice(1).map((to, i) => city.links[nodes[i]].findIndex((l) => l.to === to).toString(36)).join('');
  const { legs } = new Route(city, nodes);
  const jokers = boosts.map((b) => (b.kind === 'light' ? ['light', b.node] : [b.kind, legs.findIndex((l) => l.from === b.from && l.to === b.to), Math.round(b.at)]));
  return { way, jokers };
}

function unwrap(city      , { way, jokers }) {
  const nodes = [city.start];
  for (const c of way) nodes.push(city.links[nodes.at(-1)]?.[parseInt(c, 36)]?.to);
  if (nodes.includes(undefined)) return null; // made for another map
  const boosts = jokers.map(([kind, n, at]) => (kind === 'light' ? { kind, node: n } : { kind, from: nodes[n], to: nodes[n + 1], at }));
  return new Route(city, nodes, boosts);
}

// The finished ride along a stored way, or null if it doesn't lead to the goal (any more)
export function replay(city      , stored, bike        ) {
  const route = unwrap(city, stored);
  if (!route?.complete) return null;
  const ride = new Ride(route, bike);
  while (ride.mode === 'ride') ride.step();
  return ride.mode === 'done' ? ride : null;
}

// Where a ghost stood at red lights: [junction, seconds]. Its trace has a distance for each second.
export function stood({ route, trace }     ) {
  const waits = [];
  let still = 0;
  for (let i = 1; i <= trace.length; i++) {
    if (trace[i] - trace[i - 1] < 0.2) {
      still++;
      continue;
    }
    if (still > 1) {
      const leg = route.legs.find((l) => l.light && Math.abs(l.start + l.length - trace[i - 1]) < 3);
      if (leg) waits.push([leg.to, still]);
    }
    still = 0;
  }
  return waits;
}
