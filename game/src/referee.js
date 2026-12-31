// The referee: rides a recorded ride (Ride.log) again and says whether it counts. The server's answer is the one that
// matters. The game asks its own referee first, to find out about rides that would be refused.
import { BOOSTERS, Route, nameOf } from './route.js';
import { Ride, STEP, bikesIn } from './ride.js';
                                                 
                                      

// moves: [[tick, nodes, jokers], ...]: the whole way each time it changed, before that tick was ridden. The first is at tick 0.
export const LIMITS = { moves: 400, nodes: 1500, ticks: 2 * 3600 * 20, jokers: BOOSTERS };
const HAIR = 1e-6; // metres that rounding may add
const no = (why        )          => ({ ok: false, why });

export function referee(city      , record)          {
  const work = judge(city, record);
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}

// The same in small portions, so that a phone can draw in between
export function* judge(city      , record)                                {
  const { bike, moves } = record ?? {};
  if (!bikesIn(city.of).includes(bike)) return no('bike');
  if (!Array.isArray(moves) || !moves.length || moves.length > LIMITS.moves || !moves.every(Array.isArray) || moves[0][0] !== 0) return no('moves');
  let route, ride;
  let tick = 0;
  for (const [until, nodes, jokers] of [...moves, [LIMITS.ticks]]) {
    if (!Number.isInteger(until) || until < tick || (until >= LIMITS.ticks && nodes)) return no('order');
    while (ride && tick < until && ride.mode === 'ride') {
      ride.step(STEP);
      if (++tick % 1000 === 0) yield;
    }
    if (until === LIMITS.ticks) break;
    if (ride && ride.mode !== 'ride') return no('change after the end');
    const wrong = check(city, nodes, jokers);
    if (wrong) return no(wrong);
    if (ride) {
      if (route.nodes.slice(0, ride.locked).some((n, i) => n !== nodes[i])) return no('the past changed');
    }
    if (new Set([...(ride?.used ?? []), ...jokers.map(nameOf)]).size > LIMITS.jokers) return no('too many jokers');
    const boosts = jokers.map((b) => ({ ...b }));
    if (!ride) {
      route = new Route(city, [...nodes], boosts);
      ride = new Ride(route, bike);
    } else {
      Object.assign(route, { nodes: [...nodes], boosts });
      route.measure();
    }
    if (route.boosts.length !== jokers.length) return no('joker off the way');
    if (!route.complete) return no('way not finished'); // a bike at the end of its way would stand outside of time
  }
  return ride.mode === 'done' ? { ok: true, ms: Math.round(ride.time * 1000), jokers: new Set([...ride.used, ...route.boosts.map(nameOf)]).size } : no(`not finished: ${ride.mode}`);
}

function check(city      , nodes          , jokers         ) {
  if (!Array.isArray(nodes) || nodes.length < 2 || nodes.length > LIMITS.nodes || nodes[0] !== city.start) return 'way';
  if (!nodes.every((n, i) => Number.isInteger(n) && city.links[n] && (!i || city.link(nodes[i - 1], n)))) return 'gap in the way';
  if (!Array.isArray(jokers) || jokers.length > LIMITS.jokers) return 'too many jokers';
  for (const b of jokers         ) {
    if (b?.kind === 'light' && Number.isInteger(b.node)) continue;
    if (!['wind', 'smooth'].includes(b?.kind)) return 'joker';
    const street = Number.isInteger(b.from) && city.links[b.from] && city.link(b.from, b.to);
    if (!street || !Number.isFinite(b.at) || b.at < 0 || b.at > street.length + HAIR) return 'joker';
  }
  return new Set(jokers.map(nameOf)).size < jokers.length ? 'joker' : null;
}
