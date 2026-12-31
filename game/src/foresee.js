// Looks ahead while a way is being drawn: when a ride along it would be where. So the signs of groups, gates, bridges and places
// with a deadline can say whether the bike gets there in time.
import { Ride } from './ride.js';
                                      
                                        

// Whether time matters somewhere, apart from the medals
export const pressing = (city      ) => Boolean(city.groups.size || city.rules.exits || city.bridges || city.rules.march?.marks || city.rules.locks || city.until < Infinity || [...city.stops.values()].some(({ until }) => until));

// A little work in each picture. `times`: junction -> the second at which the bike gets there, also if it then has to wait.
const plans = new WeakMap(); // the way's state, another one after each change -> { bike, ride, times }
export function foresee(route       , bike        ) {
  let plan = plans.get(route.state);
  if (plan?.bike !== bike) {
    plan = { bike, ride: new Ride((route.constructor                ).from(route), bike), times: new Map          (), free: Infinity }; // `free`: from which leg on no light counts
    plans.set(route.state, plan);
  }
  const { ride, times } = plan;
  for (const end = performance.now() + 4; ride.mode === 'ride' && performance.now() < end; ) {
    for (let k = 0; k < 200 && ride.mode === 'ride'; k++) {
      const { now } = ride;
      ride.step();
      if (ride.mass && plan.free === Infinity) plan.free = ride.now;
      if (ride.held && !times.has(ride.red)) times.set(ride.red, ride.clock);
      if (ride.now === now && ride.mode === 'ride') continue;
      const { to } = ride.route.legs[now];
      if (!times.has(to) && !ride.late) times.set(to, ride.clock);
    }
  }
  return plan;
}

export const minute = (seconds        ) => Math.floor(seconds / 60);
// "you 13" on the sign of something that is over at `until`. Who comes too late never reads the same minute twice.
export const you = (mine, until = Infinity) => `you ${mine > until ? Math.max(minute(mine), minute(until) + 1) : minute(mine)}`;
