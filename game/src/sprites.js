// Bikes and riders, drawn in metres with the origin on the ground between the wheels. Straight lines, flat colours, light from
// the right and above: every body has a lit and a dark side.
import { INK, WHITE, YELLOW, RED, PINK, STEEL, ORANGE, mix, dark } from './art.js';
                                             
                                      

// The Dance bike's paint is called Prism (paint code YS3060): purple that turns blue where it faces away. The hue comes from
// the sunlit bike and the lightness from the studio pictures on dance.co (2026-12-28), as the studio alone looks grey next to
// the purple around it. Change the colour of the bike only here.
export const PAINT = {
  dance: { frame: '#b098d6', shade: '#93afdc', dark: INK, front: INK, rear: INK },
  swapfiets: { frame: INK, dark: INK, front: '#00a9e0', rear: INK },
  'berlin-cargo': { frame: '#d42a6b', dark: INK, front: INK, rear: INK, box: '#e2b87a', plank: '#b98645' },
  'hamburg-wave': { frame: '#f4f6fb', dark: '#1b2a63', front: '#243f9a', rear: '#243f9a', mark: '#243f9a' },
  'paris-station': { frame: '#a8713a', dark: '#3b2917', front: INK, rear: INK, mark: '#f3d9a4' },
  'amsterdam-corner': { frame: '#1f2320', dark: '#1f2320', front: '#d4460c', rear: '#d4460c', mark: '#d4460c' },
};

// The same person rides all bikes
export const RIDER = { coat: '#ff5a1f', sleeve: '#ff7a3d', legs: '#35344c', farLeg: '#1f1e2e', skin: '#c98d68', hat: WHITE, hair: '#4a2f2a', bag: '#26253b', scarf: YELLOW, shoe: PINK };

export const SEAT = {
  dance: { hip: [-0.24, -0.98], neck: [0.06, -1.47], grip: [0.42, -0.98] },
  swapfiets: { hip: [-0.3, -1.0], neck: [-0.2, -1.55], grip: [0.24, -1.08] },
  'berlin-cargo': { hip: [-0.3, -1.0], neck: [-0.13, -1.54], grip: [0.2, -1.05] },
  'hamburg-wave': { hip: [-0.24, -0.98], neck: [0.02, -1.48], grip: [0.4, -1.0] },
  'paris-station': { hip: [-0.29, -0.99], neck: [-0.14, -1.53], grip: [0.26, -1.06] },
  'amsterdam-corner': { hip: [-0.32, -1.02], neck: [-0.26, -1.57], grip: [0.17, -1.1] },
};

const R = 0.35;
const REAR = [-0.55, -R];
const FRONT = [0.55, -R];
const CRANK = [-0.08, -0.32];

// For the 3D ride, which makes solid shapes of these drawings: what follows reaches so far to both sides of a place `across` the
// bike, in metres. A canvas has no use for it. See src/reveal/rider.ts
const deep = (c, half, across , round ) => c.deep?.(half, across ?? 0, round);

const sharp = (c     ) => { c.lineCap = 'butt'; c.lineJoin = 'miter'; c.miterLimit = 5; };

function stroke(c     , colour        , width, ...pts) {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(...(p                    )) : c.moveTo(...(p                    ))));
  c.stroke();
}

function fill(c     , colour, ...pts) {
  c.fillStyle = colour;
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(...(p                    )) : c.moveTo(...(p                    ))));
  c.fill();
}

const ring = (x        , y        , r, n = 8, ry = r, turn = Math.PI / n) => Array.from({ length: n }, (_, i) => [x + Math.cos(turn + (i * 2 * Math.PI) / n) * r, y + Math.sin(turn + (i * 2 * Math.PI) / n) * ry]);
const gem = (c     , colour        , [x, y]       , r, n = 6, turn         ) => fill(c, colour, ...ring(x, y, r, n, r, turn));

function wheel(c     , [x, y]       , colour        , turn        , detail, r = R) {
  const circle = (tone        , radius, width        ) => { c.strokeStyle = tone; c.lineWidth = width; c.beginPath(); c.arc(x, y, radius, 0, 7); c.stroke(); };
  const n = detail ? 14 : 8;
  deep(c, 0.012);
  c.strokeStyle = detail ? '#8d98a8' : STEEL;
  c.lineWidth = detail ? 0.009 : 0.014;
  c.beginPath();
  for (let i = 0; i < n; i++) { // laced: each spoke leaves the hub at a slant
    const a = turn + (i * 2 * Math.PI) / n, b = a + (i % 2 ? 0.9 : -0.9);
    c.moveTo(x + Math.cos(b) * 0.045, y + Math.sin(b) * 0.045);
    c.lineTo(x + Math.cos(a) * (r - 0.08), y + Math.sin(a) * (r - 0.08));
  }
  c.stroke();
  deep(c, 0.024);
  circle(colour, r - 0.032, 0.064);
  circle(WHITE, r - 0.08, 0.034); // the ring that reflects
  deep(c, 0.05);
  gem(c, INK, [x, y], 0.055, 6, turn);
  gem(c, STEEL, [x, y], 0.026, 6, turn);
  deep(c, 0.016);
  if (detail) { // two reflectors show how it turns
    for (const side of [0, Math.PI]) { const a = turn + side + 0.2, [u, v] = [Math.cos(a), Math.sin(a)], at = (d, w) => [x + u * d - v * w, y + v * d + u * w]; fill(c, side ? YELLOW : ORANGE, at(r * 0.46, -0.026), at(r * 0.64, -0.026), at(r * 0.64, 0.026), at(r * 0.46, 0.026)); }
  }
}

// The knee, given hip and foot. Knees bend forward.
function knee(h, f, a = 0.43, b = 0.45) {
  const dx = f[0] - h[0];
  const dy = f[1] - h[1];
  const d = Math.min(a + b - 0.001, Math.hypot(dx, dy));
  const t = Math.atan2(dy, dx) - Math.acos((a * a + d * d - b * b) / (2 * a * d));
  return [h[0] + Math.cos(t) * a, h[1] + Math.sin(t) * a];
}


const between = (a, b, k        ) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// An arm or a leg that gets thinner from `a` to `b`, with its lower side in the shade
function limb(c     , colour        , a, b, from        , to        , shade = 0.22) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [x, y] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  const at = (p, w) => [p[0] + x * w, p[1] + y * w];
  fill(c, colour, at(a, from / 2), at(b, to / 2), at(b, -to / 2), at(a, -from / 2));
  gem(c, colour, a, from * 0.52, 8);
  gem(c, colour, b, to * 0.52, 8);
  const s = y > 0 ? 1 : -1; // the side that looks down
  if (shade) fill(c, dark(colour, shade), at(a, (s * from) / 2), at(b, (s * to) / 2), at(b, (s * to) / 9), at(a, (s * from) / 9));
}

// Trousers rolled up over a bright sock, and a trainer that tips with the pedal
function leg(c     , hip, turn        , colour        , tuck = 0) {
  const far = colour === RIDER.farLeg;
  deep(c, 0.052, far ? -0.11 : 0.11);
  const pedal = [CRANK[0] + Math.cos(turn) * 0.16, CRANK[1] + Math.sin(turn) * 0.16];
  const foot = between(pedal, [hip[0] + 0.2 + Math.cos(turn) * 0.05, hip[1] + 0.42 + Math.sin(turn) * 0.05], tuck);
  if (!tuck) {
    stroke(c, STEEL, 0.03, CRANK, foot);
    stroke(c, INK, 0.034, [foot[0] - 0.06, foot[1] + 0.035], [foot[0] + 0.07, foot[1] + 0.035]);
  }
  const ankle = [foot[0] - 0.04, foot[1] - 0.07];
  const bend = knee(hip, ankle, 0.42, 0.42);
  limb(c, far ? dark(RIDER.scarf) : RIDER.scarf, bend, ankle, 0.1, 0.066);
  limb(c, colour, bend, between(bend, ankle, 0.74), 0.13, 0.098);
  limb(c, colour, hip, bend, 0.19, 0.13);
  c.save();
  c.translate(...(foot                    ));
  c.rotate(Math.cos(turn) * 0.18 + 0.05);
  fill(c, far ? dark(RIDER.shoe) : RIDER.shoe, [-0.095, 0.004], [-0.09, -0.085], [-0.005, -0.075], [0.05, -0.045], [0.12, -0.028], [0.13, 0.004]);
  fill(c, WHITE, [-0.095, 0.004], [0.13, 0.004], [0.125, 0.03], [-0.09, 0.03]);
  c.restore();
}

// What the wind plays with: a ribbon with sharp folds from a point backwards
function ribbon(c     , colour        , [x, y]       , long, thick, wave, lift = 0) {
  const at = (k        , side        ) => [x - long * k, y + lift * k + Math.sin(k * 5 - wave) * 0.055 * k + side * (thick / 2) * (1 - k * 0.3)];
  const steps = [0, 0.33, 0.66, 1];
  for (let i = 0; i < 3; i++) fill(c, i % 2 ? dark(colour, 0.2) : colour, at(steps[i], -1), at(steps[i + 1], -1), at(steps[i + 1], 1), at(steps[i], 1));
}

// Jacket, backpack, scarf and helmet
function body(c     , hip, neck, hand, wave) {
  const tilt = Math.atan2(neck[0] - hip[0], hip[1] - neck[1]);
  const long = Math.hypot(neck[0] - hip[0], neck[1] - hip[1]);
  const elbow = [(neck[0] + hand[0]) / 2 - 0.02, (neck[1] + hand[1]) / 2 + 0.11];
  const { coat, bag, scarf, skin, hat, hair } = RIDER;
  c.save();
  c.translate(...(hip                    ));
  c.rotate(tilt); // from here on up is towards the neck
  const at = (x        , k        ) => [x, -long * k];
  deep(c, 0.15);
  fill(c, bag, at(-0.1, 0.96), at(-0.25, 0.96), at(-0.31, 0.84), at(-0.31, 0.26), at(-0.27, 0.18), at(-0.1, 0.18));
  fill(c, dark(bag, 0.34), at(-0.31, 0.5), at(-0.31, 0.26), at(-0.27, 0.18), at(-0.1, 0.18), at(-0.1, 0.42));
  fill(c, WHITE, at(-0.31, 0.7), at(-0.1, 0.7), at(-0.1, 0.63), at(-0.31, 0.63)); // it reflects
  deep(c, 0.185);
  const flap = Math.sin(wave * 1.3) * 0.015; // the jacket's hem in the wind
  fill(c, coat, [-0.17 + flap, 0.085], at(-0.165, 0.42), at(-0.125, 0.95), at(-0.02, 1.05), at(0.085, 0.99), at(0.155, 0.6), [0.13, -0.01], [0.02, 0.06]);
  fill(c, dark(coat), [-0.17 + flap, 0.085], at(-0.165, 0.42), at(-0.125, 0.95), at(-0.07, 0.99), at(-0.045, 0.45), [0.02, 0.06]);
  fill(c, WHITE, at(-0.166, 0.43), at(0.148, 0.43), at(0.152, 0.52), at(-0.158, 0.52)); // so does this
  fill(c, scarf, at(-0.17, 0.36), at(0.143, 0.36), at(0.148, 0.43), at(-0.166, 0.43));
  c.restore();

  const [x, y] = [neck[0] + 0.1, neck[1] - 0.22];
  const p = (a, b) => [x + a, y + b];
  deep(c, 0.07);
  ribbon(c, hair, p(-0.09, 0.055), 0.26, 0.12, wave, 0.05);
  limb(c, dark(skin), neck, [x - 0.01, y + 0.02], 0.1, 0.1, 0);
  fill(c, skin, p(-0.1, -0.07), p(0.1, -0.07), p(0.112, 0.005), p(0.15, 0.045), p(0.112, 0.06), p(0.11, 0.115), p(0.05, 0.145), p(-0.03, 0.12), p(-0.1, 0.05));
  fill(c, dark(skin, 0.16), p(-0.1, -0.07), p(-0.02, -0.07), p(0.005, 0.132), p(-0.03, 0.12), p(-0.1, 0.05));
  stroke(c, '#7a3b28', 0.016, p(0.055, 0.082), p(0.108, 0.082));
  fill(c, hair, p(-0.13, -0.06), p(-0.055, -0.06), p(-0.045, 0.03), p(-0.075, 0.085), p(-0.13, 0.06));
  deep(c, 0.08);
  // Sunglasses with a flash of light
  fill(c, INK, p(-0.06, -0.035), p(0.135, -0.05), p(0.125, 0.015), p(0.05, 0.022), p(0.02, -0.012), p(-0.06, -0.012));
  fill(c, '#8ee3ff', p(0.06, -0.034), p(0.09, -0.037), p(0.07, 0.006), p(0.05, 0.006));
  deep(c, 0.12, 0, true);
  // A road helmet: long at the back, with dark vents
  const h = [p(-0.215, -0.035), p(-0.19, -0.13), p(-0.11, -0.2), p(0.02, -0.225), p(0.115, -0.175), p(0.15, -0.075), p(0.04, -0.085), p(-0.07, -0.045), p(-0.16, -0.005)];
  fill(c, hat, ...h);
  fill(c, dark(hat, 0.2), p(-0.215, -0.035), p(-0.19, -0.13), p(-0.15, -0.165), p(-0.06, -0.049), p(-0.16, -0.005));
  deep(c, 0.12);
  for (const [a, b] of [[-0.135, -0.095], [-0.05, -0.125], [0.04, -0.14]]) fill(c, INK, p(a, b), p(a + 0.035, b - 0.034), p(a + 0.075, b - 0.03), p(a + 0.04, b + 0.006));
  deep(c, 0.115);
  fill(c, RED, p(-0.16, -0.005), p(-0.07, -0.045), p(0.04, -0.085), p(0.15, -0.075), p(0.146, -0.1), p(0.035, -0.11), p(-0.08, -0.07), p(-0.19, -0.02));
  deep(c, 0.13);
  // The scarf, wound once around the neck
  ribbon(c, scarf, [neck[0] - 0.02, neck[1] - 0.03], 0.42, 0.085, wave + 0.6, -0.07);
  fill(c, scarf, [neck[0] - 0.1, neck[1] - 0.065], [neck[0] + 0.085, neck[1] - 0.085], [neck[0] + 0.1, neck[1] - 0.01], [neck[0] - 0.08, neck[1] + 0.02]);

  deep(c, 0.045, 0.215);
  const shoulder = [neck[0] + 0.005, neck[1] + 0.09];
  const cuff = between(elbow, hand, 0.84);
  limb(c, RIDER.sleeve, shoulder, elbow, 0.13, 0.1);
  limb(c, RIDER.sleeve, elbow, cuff, 0.1, 0.075);
  limb(c, WHITE, between(elbow, cuff, 0.62), between(elbow, cuff, 0.84), 0.09, 0.084, 0);
  gem(c, skin, hand, 0.05, 6, 0.3);
}

// A tube with light along its upper side
function pipes(c     , colour        , detail, list) {
  deep(c, 0.03);
  const light = mix(colour, WHITE, colour === INK ? 0.3 : 0.6);
  for (const [width, ...pts] of list) stroke(c, colour, width, ...pts);
  if (detail) for (const [width, ...pts] of list) stroke(c, light, width * 0.2, ...pts.map(([x, y]) => [x - width * 0.08, y - width * 0.24]));
}

const chain = (c     ) => { deep(c, 0.036); for (const side of [-0.05, 0.05]) stroke(c, '#77717f', 0.013, [CRANK[0], CRANK[1] + side * 1.3], [REAR[0], REAR[1] + side * 0.7]); };
const crank = (c     ) => { deep(c, 0.045); gem(c, INK, CRANK, 0.088, 8); gem(c, STEEL, CRANK, 0.05, 8); gem(c, INK, CRANK, 0.02, 6); };
const saddle = (c     , colour        , x = 0, y = 0) => { deep(c, 0.07); fill(c, colour, [-0.38 + x, -0.945 + y], [-0.26 + x, -0.925 + y], [-0.1 + x, -0.925 + y], [-0.1 + x, -0.895 + y], [-0.24 + x, -0.875 + y], [-0.36 + x, -0.885 + y]); };
const lamp = (c     , x        , y        , glow = '#fff6b0') => { deep(c, 0.045); fill(c, STEEL, [x - 0.045, y - 0.04], [x, y - 0.05], [x, y + 0.05], [x - 0.045, y + 0.04]); fill(c, glow, [x, y - 0.05], [x + 0.034, y - 0.034], [x + 0.034, y + 0.034], [x, y + 0.05]); };
const rear = (c     , x        , y        ) => { deep(c, 0.03); fill(c, RED, [x - 0.03, y - 0.036], [x + 0.022, y - 0.036], [x + 0.022, y + 0.036], [x - 0.03, y + 0.036]); };
const curve = (from, by, to, steps = 6) => Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps; return [0, 1].map((k) => (1 - t) ** 2 * from[k] + 2 * t * (1 - t) * by[k] + t * t * to[k]); });
function guards(c     , colour        ) { // mudguards over both wheels
  deep(c, 0.035);
  for (const [x, y] of [REAR, FRONT]) stroke(c, colour, 0.032, ...Array.from({ length: 9 }, (_, i) => { const a = -2.95 + i * 0.29; return [x + Math.cos(a) * (R + 0.045), y + Math.sin(a) * (R + 0.045)]; }));
}
const wheels = (c     , p, travel        , detail) => { wheel(c, REAR, p.rear, travel / R, detail); wheel(c, FRONT, p.front, travel / R, detail); };

const BIKES = {
  dance(c     , p, travel        , detail) {
    const head = [0.4, -0.86];
    wheels(c, p, travel, detail);
    if (detail) chain(c);
    pipes(c, p.frame, detail, [[0.05, REAR, [-0.2, -0.78], [0.38, -0.8]], [0.045, REAR, CRANK, [-0.24, -0.88]], [0.052, FRONT, head]]);
    // The battery sits in the thick tube. The paint shimmers blue along its lower side and along the fork.
    pipes(c, p.frame, false, [[0.108, CRANK, [0.392, -0.752]]]);
    stroke(c, p.shade, 0.034, [-0.055, -0.295], [0.415, -0.725]);
    if (detail) stroke(c, mix(p.frame, WHITE, 0.6), 0.02, [-0.09, -0.354], [0.35, -0.757]);
    pipes(c, p.frame, false, [[0.075, [0.372, -0.7], [0.408, -0.88]]]); // the head tube, in the same purple
    stroke(c, p.dark, 0.036, head, [0.375, -0.985], SEAT.dance.grip);
    crank(c);
    saddle(c, p.dark);
    lamp(c, 0.475, -0.83);
    rear(c, -0.27, -0.81);
  },
  swapfiets(c     , p, travel        , detail) {
    const head = [0.38, -0.86];
    wheels(c, p, travel, detail);
    guards(c, p.dark);
    if (detail) chain(c);
    deep(c, 0.08);
    stroke(c, '#8b8f99', 0.03, [-0.84, -0.76], [-0.24, -0.76]);
    stroke(c, '#8b8f99', 0.022, REAR, [-0.76, -0.76]);
    pipes(c, p.frame, detail, [[0.045, REAR, CRANK, [-0.24, -0.88]], [0.055, CRANK, [0.36, -0.7]], [0.05, [-0.17, -0.62], [0.37, -0.78]], [0.04, REAR, [-0.19, -0.7]], [0.05, FRONT, head, [0.34, -1.08], SEAT.swapfiets.grip]]);
    crank(c);
    saddle(c, p.dark);
    lamp(c, 0.45, -0.83);
    rear(c, -0.84, -0.71);
  },
  // Berlin's pack donkey: two wheels, a big wooden box with the baker's round between them, and a small wheel far ahead
  'berlin-cargo'(c     , p, travel        , detail) {
    const neck = [0.12, -0.86], small = 0.23, ahead = [0.98, -small];
    wheel(c, REAR, p.rear, travel / R, detail);
    wheel(c, ahead, p.front, travel / small, detail, small);
    if (detail) chain(c);
    deep(c, 0.2);
    // The pastries look out over the rim: Pfannkuchen, with sugar on top
    for (const [x, y] of [[0.36, -0.77], [0.53, -0.79], [0.7, -0.77], [0.45, -0.86], [0.62, -0.87]]) {
      fill(c, '#d9742a', ...ring(x, y, 0.1, 8, 0.075));
      fill(c, ORANGE, ...ring(x + 0.012, y - 0.006, 0.084, 8, 0.062));
      fill(c, WHITE, [x - 0.06, y - 0.03], [x - 0.035, y - 0.066], [x + 0.04, y - 0.066], [x + 0.065, y - 0.03], [x + 0.03, y - 0.018], [x - 0.02, y - 0.034]);
    }
    pipes(c, p.frame, detail, [[0.05, REAR, CRANK, [-0.24, -0.88]], [0.055, REAR, [-0.18, -0.62], neck], [0.07, neck, [0.17, -0.27], [0.76, -0.27], [0.86, -0.52]], [0.06, CRANK, [0.17, -0.27]], [0.05, ahead, [0.86, -0.55]]]);
    deep(c, 0.3);
    fill(c, p.box, [0.19, -0.75], [0.88, -0.75], [0.8, -0.3], [0.23, -0.3]);
    fill(c, dark(p.box, 0.2), [0.19, -0.75], [0.36, -0.75], [0.37, -0.3], [0.23, -0.3]);
    for (const [y, a, b] of [[-0.6, 0.2, 0.853], [-0.45, 0.215, 0.827]]) stroke(c, p.plank, 0.016, [a, y], [b, y]);
    stroke(c, p.frame, 0.045, [0.18, -0.75], [0.89, -0.75]);
    deep(c, 0.03);
    stroke(c, p.dark, 0.038, neck, [0.08, -1.02], SEAT['berlin-cargo'].grip);
    crank(c);
    saddle(c, p.dark);
    lamp(c, 0.93, -0.62);
    rear(c, -0.3, -0.81);
  },
  // Hamburg's gull: white and quick, with wings in the frame
  'hamburg-wave'(c     , p, travel        , detail) {
    const head = [0.39, -0.87];
    wheels(c, p, travel, detail);
    if (detail) chain(c);
    pipes(c, p.frame, false, [[0.045, REAR, CRANK, [-0.24, -0.88]], [0.045, REAR, [-0.2, -0.75]], [0.07, CRANK, [0.37, -0.72]], [0.055, [-0.2, -0.76], [0.38, -0.79]], [0.05, FRONT, head]]);
    if (detail) for (const [w, ...pts] of [[0.02, [-0.06, -0.3], [0.385, -0.697]], [0.014, [-0.2, -0.742], [0.38, -0.772]], [0.014, [0.53, -0.36], [0.378, -0.86]]]) stroke(c, STEEL, w, ...pts);
    fill(c, p.mark, [0.1, -0.55], [0.02, -0.67], [-0.16, -0.69], [-0.02, -0.62], [0.1, -0.46], [0.17, -0.63], [0.31, -0.74], [0.17, -0.69]); // the gull
    fill(c, dark(p.mark, 0.35), [0.1, -0.55], [0.02, -0.67], [-0.16, -0.69], [0.1, -0.505]);
    stroke(c, p.dark, 0.038, head, [0.37, -0.98], SEAT['hamburg-wave'].grip);
    crank(c);
    saddle(c, p.dark);
    lamp(c, 0.47, -0.83, '#5cffb0'); // a green lamp
    rear(c, -0.27, -0.81);
  },
  // Paris' sparrow: small, sturdy and low to step through, with the morning's bread
  'paris-station'(c     , p, travel        , detail) {
    const head = [0.36, -0.86];
    wheels(c, p, travel, detail);
    guards(c, p.mark);
    if (detail) chain(c);
    deep(c, 0.05);
    // Baguettes stand in the basket
    for (const [x, lean] of [[0.55, 0.1], [0.67, 0.16]]) {
      const at = (k        , w) => [x + lean * k + w, -0.8 - 0.42 * k + w * 0.25];
      fill(c, ORANGE, at(0, -0.04), at(0.92, -0.04), at(1.04, 0), at(0.92, 0.042), at(0, 0.042));
      fill(c, '#d9742a', at(0, -0.04), at(0.92, -0.04), at(1.04, 0), at(0.9, -0.008), at(0, -0.008));
      for (const k of [0.42, 0.62, 0.82]) stroke(c, '#ffe9a8', 0.018, at(k, -0.026), at(k + 0.09, 0.03));
    }
    pipes(c, p.frame, detail, [[0.05, REAR, CRANK, [-0.24, -0.88]], [0.115, CRANK, ...curve([0.02, -0.36], [0.3, -0.34], [0.35, -0.76])], [0.055, FRONT, head]]);
    deep(c, 0.17);
    fill(c, p.dark, [0.45, -0.92], [0.86, -0.92], [0.79, -0.65], [0.5, -0.65]);
    for (const [y, a, b] of [[-0.85, 0.485, 0.82], [-0.78, 0.5, 0.803], [-0.71, 0.512, 0.785]]) stroke(c, p.mark, 0.014, [a, y], [b, y]);
    deep(c, 0.03);
    stroke(c, p.dark, 0.042, head, [0.32, -1.04], SEAT['paris-station'].grip);
    crank(c);
    saddle(c, p.dark);
    lamp(c, 0.5, -0.58);
    rear(c, -0.94, -0.62);
  },
  // Amsterdam's heron: tall, with a neck like a swan and a basket of tulips at the front
  'amsterdam-corner'(c     , p, travel        , detail) {
    const head = [0.37, -0.9];
    wheels(c, p, travel, detail);
    guards(c, p.dark);
    deep(c, 0.08);
    stroke(c, '#8b8f99', 0.03, [-0.87, -0.76], [-0.24, -0.76]);
    stroke(c, '#8b8f99', 0.022, REAR, [-0.76, -0.76]);
    deep(c, 0.05);
    // The tulips stand in the basket
    for (const [x, y, colour] of [[0.45, -1.19, PINK], [0.57, -1.27, YELLOW], [0.69, -1.23, WHITE], [0.8, -1.29, PINK], [0.91, -1.18, YELLOW]]         ) {
      stroke(c, '#009a6c', 0.022, [0.67 + (x - 0.67) * 0.5, -0.9], [x, y + 0.05]);
      fill(c, colour, [x - 0.055, y - 0.066], [x - 0.022, y - 0.033], [x, y - 0.083], [x + 0.022, y - 0.033], [x + 0.055, y - 0.066], [x + 0.05, y + 0.039], [x, y + 0.072], [x - 0.05, y + 0.039]);
      fill(c, dark(colour, 0.18), [x - 0.055, y - 0.066], [x - 0.022, y - 0.033], [x, y - 0.083], [x, y + 0.072], [x - 0.05, y + 0.039]);
    }
    for (const [x, lean] of [[0.53, -0.09], [0.68, 0.05], [0.8, 0.1]]) fill(c, '#00b57f', [x - 0.035, -0.9], [x + lean, -1.09], [x + 0.035, -0.9]); // leaves
    deep(c, 0.03);
    stroke(c, p.dark, 0.026, head, [0.62, -0.68]); // what carries it
    pipes(c, p.frame, detail, [[0.045, REAR, CRANK, [-0.24, -0.9]], [0.05, CRANK, ...curve(CRANK, [0.24, -0.36], [0.35, -0.72])], [0.045, ...curve([-0.15, -0.5], [0.22, -0.46], [0.36, -0.84])], [0.05, FRONT, head, [0.33, -1.12], ...curve([0.33, -1.12], [0.27, -1.18], SEAT['amsterdam-corner'].grip, 4)]]);
    deep(c, 0.04);
    fill(c, p.frame, [-0.56, -0.41], [-0.08, -0.4], [-0.02, -0.33], [-0.08, -0.26], [-0.56, -0.29], [-0.6, -0.35]); // the case of the chain
    if (detail) stroke(c, mix(p.frame, WHITE, 0.3), 0.012, [-0.55, -0.385], [-0.12, -0.375]);
    crank(c);
    saddle(c, '#8a4a22', 0, -0.02);
    deep(c, 0.17);
    fill(c, p.mark, [0.46, -0.95], [0.9, -0.95], [0.83, -0.67], [0.53, -0.67]);
    fill(c, dark(p.mark, 0.24), [0.46, -0.95], [0.6, -0.95], [0.63, -0.67], [0.53, -0.67]);
    for (const [y, a, b] of [[-0.88, 0.478, 0.883], [-0.81, 0.495, 0.865], [-0.74, 0.512, 0.848]]) stroke(c, YELLOW, 0.014, [a, y], [b, y]);
    lamp(c, 0.5, -0.59);
    rear(c, -0.9, -0.71);
  },
};

export const SHIFT = { 'berlin-cargo': -0.27 }; // the long one stands further back, so that it is in the middle

// `detail` is for a bike shown big.
export function drawBike(c     , bike        , travel = 0, { rider = true, detail = false } = {}) {
  const pedal = travel * 1.1;
  const { hip, neck, grip: hand } = SEAT[bike];
  c.save();
  c.translate(SHIFT[bike] ?? 0, 0);
  sharp(c);
  if (rider) leg(c, hip, pedal + Math.PI, RIDER.farLeg);
  BIKES[bike](c, PAINT[bike], travel, detail);
  if (rider) {
    leg(c, hip, pedal, RIDER.legs);
    body(c, hip, neck, hand, travel * 1.6);
  }
  c.restore();
}

// The rider alone, on the way from bike `a` to bike `b`: `k` says how far, `air` (0 to 1) how much of the bike they have let go
export function drawRider(c     , a, b, k        , air, travel        ) {
  const mix = (part) => between(SEAT[a][part], SEAT[b][part], k);
  const [hip, neck, grip] = [mix('hip'), mix('neck'), mix('grip')];
  const hand = between(grip, [neck[0] + 0.42, neck[1] - 0.2], air);
  const tuck = Math.max(0.01, air);
  c.save();
  c.translate((SHIFT[a] ?? 0) * (1 - k) + (SHIFT[b] ?? 0) * k, 0);
  sharp(c);
  leg(c, hip, travel * 1.1 + Math.PI, RIDER.farLeg, tuck);
  leg(c, hip, travel * 1.1, RIDER.legs, tuck);
  body(c, hip, neck, hand, travel * 1.6);
  c.restore();
}

// A pastry about 2 units wide: a Franzbrötchen in Hamburg, a Pfannkuchen in Berlin, a croissant in Paris, a stroopwafel in Amsterdam
export function drawTreat(c     , city) {
  const crust = '#ff9a2e', deep = '#d9640f', brown = '#8a3400';
  c.save();
  sharp(c);
  if (city === 'paris') {
    // Five folds, the middle one on top
    const fold = (colour        , side        , ...pts) => { fill(c, colour, ...pts.map(([x, y]) => [x * side, y])); };
    for (const s of [-1, 1]) {
      fold(brown, s, [1.06, 0.62], [0.98, 0.12], [0.66, -0.26], [0.42, 0.18], [0.72, 0.34]);
      fold(s < 0 ? deep : crust, s, [0.98, 0.5], [0.9, 0.12], [0.68, -0.14], [0.5, 0.16], [0.76, 0.27]);
      fold(brown, s, [0.86, 0.02], [0.68, -0.5], [0.3, -0.7], [0.2, 0.14], [0.52, 0.28]);
      fold(s < 0 ? deep : crust, s, [0.76, 0], [0.61, -0.42], [0.32, -0.59], [0.28, 0.08], [0.5, 0.17]);
    }
    fill(c, brown, [-0.42, -0.7], [-0.2, -0.84], [0.2, -0.84], [0.42, -0.7], [0.3, 0.18], [0, 0.24], [-0.3, 0.18]);
    fill(c, crust, [-0.32, -0.64], [-0.16, -0.74], [0.16, -0.74], [0.32, -0.64], [0.22, 0.09], [0, 0.14], [-0.22, 0.09]);
    fill(c, deep, [-0.32, -0.64], [-0.16, -0.74], [-0.06, -0.74], [-0.06, 0.127], [-0.22, 0.09]);
    fill(c, '#ffe9a8', [0.08, -0.62], [0.2, -0.56], [0.15, -0.2], [0.06, -0.24]);
  } else if (city === 'amsterdam') {
    fill(c, brown, ...ring(0, 0, 0.98, 12));
    fill(c, crust, ...ring(0, 0, 0.84, 12));
    fill(c, deep, ...ring(0, 0, 0.84, 12).filter(([x, y]) => x + y * 0.4 < 0.1));
    for (const at of [-0.48, -0.16, 0.16, 0.48]) {
      const far = Math.sqrt(0.8 ** 2 - at * at) * 0.707, k = at * 0.707;
      stroke(c, brown, 0.075, [k - far, k + far], [k + far, k - far]);
      stroke(c, brown, 0.075, [-k - far, k - far], [-k + far, k + far]);
    }
  } else if (city === 'berlin') {
    fill(c, brown, [-1, 0.02], [-0.8, -0.44], [-0.4, -0.68], [0.4, -0.68], [0.8, -0.44], [1, 0.02], [0.84, 0.5], [0.42, 0.72], [-0.42, 0.72], [-0.84, 0.5]);
    fill(c, crust, [-0.87, 0.02], [-0.7, -0.37], [-0.35, -0.57], [0.35, -0.57], [0.7, -0.37], [0.87, 0.02], [0.73, 0.43], [0.36, 0.61], [-0.36, 0.61], [-0.73, 0.43]);
    fill(c, deep, [-0.87, 0.02], [-0.7, -0.37], [-0.35, -0.57], [-0.3, 0.61], [-0.36, 0.61], [-0.73, 0.43]);
    fill(c, '#ffe9a8', [-0.87, 0.05], [0.87, 0.05], [0.81, 0.22], [-0.81, 0.22]);
    fill(c, WHITE, [-0.72, -0.24], [-0.6, -0.48], [-0.28, -0.63], [0.3, -0.63], [0.62, -0.47], [0.72, -0.24], [0.5, -0.1], [0.24, -0.2], [-0.04, -0.06], [-0.34, -0.2], [-0.54, -0.1]);
    fill(c, '#ff1f5a', ...ring(0.56, 0.14, 0.17, 6));
  } else {
    // Two rolls pressed together in the middle, with cinnamon in their turns
    for (const s of [-1, 1]) {
      const p = (pts         ) => pts.map(([x, y]) => [x * s, y]);
      fill(c, brown, ...p([[0.04, -0.5], [0.34, -0.72], [0.74, -0.62], [1.02, -0.24], [1.02, 0.24], [0.74, 0.62], [0.34, 0.72], [0.04, 0.5]]));
      fill(c, s < 0 ? deep : crust, ...p([[0.1, -0.42], [0.36, -0.6], [0.69, -0.51], [0.9, -0.2], [0.9, 0.2], [0.69, 0.51], [0.36, 0.6], [0.1, 0.42]]));
      stroke(c, brown, 0.11, ...p([[0.12, 0.3], [0.44, 0.42], [0.7, 0.16], [0.68, -0.18], [0.44, -0.34], [0.28, -0.14], [0.34, 0.08], [0.52, 0.06]]));
    }
    fill(c, brown, [-0.1, -0.5], [0.1, -0.5], [0.13, 0.5], [-0.13, 0.5]);
    fill(c, WHITE, [0.5, -0.5], [0.66, -0.42], [0.6, -0.36], [0.46, -0.43]);
  }
  c.restore();
}
