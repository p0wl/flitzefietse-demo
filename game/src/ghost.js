// The best ride of the day so far, riding along again.
import { Route } from './route.js';
                                      
                                      

export class Ghost {
                                       
                                          

  // The saved record: { time, bike, nodes, trace, got }
  constructor(city      , { time, bike, nodes, trace, got }) {
    Object.assign(this, { time, bike, trace, got });
    this.route = new Route(city, nodes);
    let least = Infinity;
    this.left = trace.map((d) => (least = Math.min(least, this.route.left(d))));
  }

  // How far along its way it is at that second
  at(clock        ) {
    const i = Math.min(this.trace.length - 1, Math.floor(clock));
    const next = this.trace[i + 1] ?? this.trace[i];
    return this.trace[i] + (next - this.trace[i]) * Math.min(1, clock - i);
  }

  // Seconds the ride is behind the ghost. Below zero it is ahead.
  gap(ride      ) {
    // It was around this spot from second `from` to second `to`, longer at a red light. A few metres don't count.
    const last = this.left.length - 1;
    let from = this.left.findIndex((m) => m <= ride.left + 4);
    if (from < 0) from = last;
    const past = this.left.findIndex((m) => m < ride.left - 4);
    const to = Math.max(from, past < 0 ? last : past - 1);
    const i = Math.max(from - 1, Math.min(to + 1, ride.clock)); // the trace has full seconds only
    const saved = this.got.reduce((sum, [clock, s]) => sum + (clock <= i ? s : 0), 0);
    return ride.time - (i - saved);
  }
}
