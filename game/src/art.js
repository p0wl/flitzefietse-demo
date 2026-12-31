// The city drawings of the look: straight lines, flat colours, and light from the right, so that every body has one lit and one dark side.
// Everything is SVG in strings. Landmarks stand on y = 0 and grow upwards; the middle of each is at x = 0.
                                        
                                      

export const INK = '#12111C', WHITE = '#FFFFFF', PAPER = '#F4F6FA', YELLOW = '#FFE019', RED = '#FF4326', BLUE = '#2B3BFF', PINK = '#FF6DB3', GREEN = '#00C78B', ORANGE = '#FF8A1F', SKY = '#8EE3FF', STEEL = '#C6D0DB';
const hex = (c        ) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, k        ) => { const x = hex(a), y = hex(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };
export const dark = (c, k = 0.24) => mix(c, INK, k);
const n = (v) => +v.toFixed(2);
export const poly = (c        , pts         ) => `<path fill="${c}" d="M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z"/>`;
export const line = (c        , w, pts         ) => `<path fill="none" stroke="${c}" stroke-width="${n(w)}" stroke-linejoin="miter" d="M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}"/>`;
// Everything left of a standing line, for the dark side of a shape
function leftOf(pts         , at) {
  const out = [];
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (p[0] <= at) out.push(p); if ((p[0] <= at) !== (q[0] <= at)) { const t = (at - p[0]) / (q[0] - p[0]); out.push([at, p[1] + (q[1] - p[1]) * t]); } });
  return out;
}
export function solid(c        , pts         , share = 0.36, k = 0.24) {
  const xs = pts.map((p) => p[0]), a = Math.min(...xs), at = a + (Math.max(...xs) - a) * share, side = leftOf(pts, at);
  return poly(c, pts) + (side.length > 2 ? poly(dark(c, k), side) : '');
}
const rect = (x        , y        , w, h) => [[x, y - h], [x + w, y - h], [x + w, y], [x, y]]; // stands on y
export const box = (c, x        , y        , w, h, share         , k         ) => solid(c, rect(x, y, w, h), share, k);
export const flat = (c        , x        , y        , w, h) => poly(c, rect(x, y, w, h));
// A row of plain pieces, such as windows
export const grid = (c        , x        , y        , nx, ny, w, h, gx, gy) => `<path fill="${c}" d="${Array.from({ length: nx * ny }, (_, i) => `M${n(x + (i % nx) * gx)} ${n(y - Math.floor(i / nx) * gy)}v${n(-h)}h${n(w)}v${n(h)}z`).join('')}"/>`;
const mirror = (pts         ) => pts.map(([x, y]) => [-x, y]);
export const move = (body, x = 0, y = 0, s = 1) => `<g transform="translate(${n(x)} ${n(y)}) scale(${+s.toFixed(4)})">${body}</g>`;
const ring = (x        , y        , r, m = 8, turn = Math.PI / 8) => Array.from({ length: m }, (_, i) => [x + Math.cos(turn + (i * 2 * Math.PI) / m) * r, y + Math.sin(turn + (i * 2 * Math.PI) / m) * r]);
const clock = (x        , y        , r) => poly(INK, ring(x, y, r * 1.18)) + poly(WHITE, ring(x, y, r)) + line(INK, r * 0.2, [[x, y - r * 0.68], [x, y], [x + r * 0.5, y]]);

// ---- Berlin
export function gate() {
  const c = YELLOW, c2 = '#FFC400', back = '#C98A00', cu = GREEN;
  const horse = (x        , y        , col) => poly(col, [[0, 0], [2, -9], [-1, -12], [1, -17], [9, -18], [12, -24], [11, -27], [14, -26], [20, -22], [19, -19], [15.500, -19.500], [15, -13], [13.500, -9], [19, -6], [18, -2], [15.500, -3], [15.500, -5], [10, -7], [9, 0], [6.500, 0], [6, -7], [4.500, 0]].map(([a, b]) => [x + a, y + b]));
  return flat(back, -52, -6, 9, 52) + flat(back, -32, -6, 9, 52) + flat(back, -13, -6, 6, 52) + flat(back, 9, -6, 6, 52) + flat(back, 25, -6, 9, 52) + flat(back, 45, -6, 8, 52)
    + box(c2, -66, 0, 132, 6, 0.36)
    + [-60, -38, -17, 6, 27, 49].map((x) => box(c, x, -9, 11, 44, 0.42) + box(c, x - 1.500, -6, 14, 3.500, 0.42) + box(c, x - 1.500, -53, 14, 4, 0.42)).join('')
    + box(c2, -64, -57, 128, 8, 0.36) + box(c, -67, -65, 134, 4, 0.36) + box(c2, -62, -69, 124, 5, 0.36)
    + box(c, -34, -74, 68, 14, 0.36) + box(c2, -37, -88, 74, 4, 0.36)
    // Four horses, the chariot and Victoria with her staff
    + horse(4, -92, dark(cu, 0.42)) + horse(0, -92, dark(cu, 0.3)) + horse(-4, -92, dark(cu, 0.15)) + horse(-8, -92, cu)
    + poly(dark(cu), [[-24, -92], [-26, -104], [-11, -104], [-10, -92]]) + poly(cu, ring(-17, -96, 5.500)) + poly(dark(cu, 0.5), ring(-17, -96, 2))
    + poly(dark(cu), [[-20, -112], [-31, -122], [-28, -110], [-20, -106]]) + poly(cu, [[-22, -104], [-20, -116], [-14, -116], [-12, -104]]) + poly(cu, ring(-17, -119.500, 3.200)) + line(cu, 2, [[-15, -113], [-8, -112], [-8, -97]]) + line(cu, 1.800, [[-8, -110], [-8, -130]]) + poly(cu, [[-8, -136], [-3.500, -131], [-8, -126], [-12.500, -131]]);
}
export function tvTower() {
  const b = 150, ball = ring(0, -b, 19, 12, Math.PI / 12);
  return solid(WHITE, [[-10, 0], [-6, -26], [-3.600, -b], [-3.200, -188], [3.200, -188], [3.600, -b], [6, -26], [10, 0]], 0.44)
    + poly(SKY, ball) + poly(dark(SKY, 0.3), leftOf(ball, -4)) + poly(WHITE, [[3, -b - 15.500], [10, -b - 12], [6, -b - 7], [0, -b - 9]])
    + poly(INK, [[-19.500, -b - 2], [19.500, -b - 2], [18.500, -b + 4], [-18.500, -b + 4]]) + poly(WHITE, [[-20.500, -b + 4], [20.500, -b + 4], [19, -b + 7.500], [-19, -b + 7.500]])
    + box(WHITE, -5, -170, 10, 4, 0.44) + box(STEEL, -4.500, -186, 9, 3, 0.44)
    + [0, 1, 2, 3, 4, 5].map((i) => flat(i % 2 ? WHITE : RED, -2 + i * 0.16, -188 - i * 11, 4 - i * 0.32, 11.200)).join('') + line(WHITE, 1.200, [[0, -254], [0, -264]]);
}
// ---- Paris
export function eiffel(c = BLUE, c2 = YELLOW) {
  const d = dark(c, 0.36), net = mix(c, WHITE, 0.62), both = (f) => f((p) => p, 1) + f(mirror, -1);
  const leg = (y0        , y1        , o0, o1, i0, i1, m        ) => both((side, s) => { // one leg between two heights: lit and dark half, and crosses on it
    const at = (u        , t) => [i0 + (o0 - i0) * u + (i1 + (o1 - i1) * u - i0 - (o0 - i0) * u) * t, y0 + (y1 - y0) * t], q = (u0, u1) => side([at(u0, 0), at(u1, 0), at(u1, 1), at(u0, 1)]);
    let x = poly(c, q(0, 1)) + poly(d, s > 0 ? q(0, 0.3) : q(0.7, 1));
    for (let i = 0; i < m; i++) { const a = i / m + 0.02, b = (i + 1) / m - 0.02; x += line(net, 1.300, side([at(0.1, a), at(0.9, b)])) + line(net, 1.300, side([at(0.9, a), at(0.1, b)])); }
    return x;
  });
  const up = [[120, 16.500], [152, 11], [190, 7.800], [232, 5.700], [276, 4.400]], half = (y        ) => { for (let i = 1; i < up.length; i++) if (y <= up[i][0]) { const [a, b] = [up[i - 1], up[i]]; return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); } return 4.400; };
  const body = [...up.map(([y, w]) => [w, -y]), ...up.map(([y, w]) => [-w, -y]).reverse()];
  const steps = [124, 143, 160, 175, 189, 202, 214, 225, 235, 245, 254, 263, 272];
  const arch = Array.from({ length: 13 }, (_, i) => Math.PI + (i * Math.PI) / 12), curve = (r, q) => arch.map((a) => [Math.cos(a) * r, -8 + Math.sin(a) * q]);
  return poly(c2, [...curve(41, 43), ...curve(35.500, 36.500).reverse()]) + leg(0, -57, 63, 36, 37, 17, 3)
    + both((side) => poly(dark(c, 0.55), side([[34, 0], [66, 0], [64, -4], [36, -4]])))
    + leg(-62, -114, 32, 19, 15.500, 6, 3)
    + box(c2, -41, -56, 82, 4, 0.36) + flat(d, -38, -60, 76, 4) + grid(net, -36, -61, 15, 1, 2, 2, 5, 0) + box(c2, -41, -63.500, 82, 2.500, 0.36)
    + poly(c, body) + poly(d, leftOf(body, -0.001).map(([x, y]) => [x, y]).map((p) => (p[0] > -0.01 ? [-half(-p[1]) * 0.3, p[1]] : p)))
    + steps.slice(1).map((y, i) => { const a = steps[i], w = half(a) * 0.86, v = half(y) * 0.86; return line(net, 1.100, [[-w, -a], [v, -y]]) + line(net, 1.100, [[w, -a], [-v, -y]]); }).join('')
    + box(c2, -24, -112, 48, 3.500, 0.36) + flat(d, -21.500, -115.500, 43, 3.500) + box(c2, -24, -118.500, 48, 2.500, 0.36)
    + box(c2, -9, -274, 18, 3.500, 0.36) + box(c, -6, -277.500, 12, 7, 0.36) + box(c2, -7.500, -284, 15, 2.500, 0.36) + poly(c, [[-4, -286.500], [4, -286.500], [1.800, -294], [-1.800, -294]]) + poly(c, [[-1.500, -293], [1.500, -293], [0.700, -324], [-0.700, -324]]);
}
export function townhouse(w = 62, h = 84, c = WHITE, win = INK, roof = BLUE) { // stands from x = 0 to w
  const k = Math.max(2, Math.round(w / 17)), g = (w - 6) / k, rows = Math.max(1, Math.floor((h - 22) / 21)), x0 = 3 + (g - 7) / 2;
  return box(c, 0, 0, w, h, 0.24, 0.2) + solid(roof, [[-2, -h], [w + 2, -h], [w - 5, -h - 21], [5, -h - 21]], 0.24) + flat(dark(roof, 0.5), -2, -h + 1.500, w + 4, 2.500)
    + box(RED, w * 0.72, -h - 19, 7, 10) + grid(YELLOW, x0, -h - 5, k, 1, 7, 10, g, 0) + grid(win, x0, -22, k, rows, 7, 13, g, 21)
    + Array.from({ length: rows }, (_, i) => flat(dark(c, 0.34), 1, -20 - i * 21, w - 2, 1.600)).join('') + flat(win, w / 2 - 5, 0, 10, 15) + flat(PINK, 4, -13, w / 2 - 12, 4) + flat(PINK, w / 2 + 8, -13, w / 2 - 12, 4);
}
// ---- Hamburg
export function elphi(win = INK) {
  const top = [[-98, -168], [-78, -132], [-54, -152], [-28, -120], [2, -142], [32, -112], [62, -130], [98, -108]], base = -64;
  const glass = [...top, [98, base], [-98, base]], y = (x        ) => { for (let i = 1; i < top.length; i++) if (x <= top[i][0]) { const [a, b] = [top[i - 1], top[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return -108; };
  const bars = Array.from({ length: 13 }, (_, i) => -84 + i * 14), panes = [[-70, -92, 0], [-42, -106, 1], [-14, -78, 0], [14, -106, 1], [42, -92, 0], [56, -78, 1], [-84, -120, 1], [70, -92, 0], [-56, -78, 0], [0, -120, 0]];
  return box(RED, -98, 0, 196, 60, 0.3) + grid(win, -90, -9, 13, 3, 8, 10, 14.300, 17) + flat(WHITE, -99, -60, 198, 4)
    + poly(SKY, glass) + poly(dark(SKY, 0.2), leftOf(glass, -39)) + panes.filter(([a, b]) => b - 14 > y(a) + 3 && b - 14 > y(a + 14) + 3).map(([a, b, f]) => flat(f ? WHITE : mix(SKY, BLUE, 0.45), a, b, 14, 14)).join('')
    + bars.map((x) => line(WHITE, 1.500, [[x, base], [x, y(x)]])).join('') + [-78, -92, -106].map((h) => line(WHITE, 1.500, [[-98, h], [98, h]])).join('')
    + poly(WHITE, [...top, ...top.map(([a, b]) => [a, b + 4.500]).reverse()]);
}
export function michel(win = INK) {
  return box(RED, -44, 0, 88, 52, 0.36) + grid(win, -38, -10, 2, 1, 9, 26, 14, 0) + grid(win, 15, -10, 2, 1, 9, 26, 14, 0) + solid(GREEN, [[-49, -52], [49, -52], [36, -74], [-36, -74]], 0.36)
    + box(RED, -25, 0, 50, 142, 0.36) + flat(win, -8, 0, 16, 26) + flat(win, -5, -40, 10, 22) + box(WHITE, -29, -74, 58, 5, 0.36) + clock(0, -106, 15)
    + box(WHITE, -30, -142, 60, 7, 0.36) + flat(dark(RED, 0.5), -20, -149, 40, 34) + [-22, -8, 6, 20].map((x) => box(WHITE, x - 3.500, -149, 5, 34, 0.4)).join('') + box(WHITE, -26, -183, 52, 6, 0.36)
    + solid(GREEN, [[-23, -189], [-20, -205], [-10, -215], [10, -215], [20, -205], [23, -189]], 0.4) + box(WHITE, -8, -215, 16, 17, 0.36) + flat(win, -2.500, -217, 5, 11) + solid(GREEN, [[-11, -232], [11, -232], [4, -244], [0, -286], [-4, -244]], 0.45) + poly(YELLOW, ring(0, -288, 4));
}
export function crane(c = BLUE, load = ORANGE) {
  return line(dark(c), 5, [[-15, 0], [-9, -118]]) + line(c, 5, [[15, 0], [9, -118]]) + line(c, 3, [[-14, -8], [12, -58], [-11, -104]]) + line(c, 4, [[-14, -58], [14, -58]]) + box(c, -11, -112, 24, 15) + flat(WHITE, 3, -116, 7, 7)
    + line(c, 7, [[-84, -124], [52, -124]]) + line(c, 5, [[0, -124], [0, -172]]) + line(c, 2.200, [[-78, -126], [0, -170], [46, -126]]) + line(c, 1.800, [[-58, -120], [-58, -84]]) + box(load, -73, -68, 30, 16, 0.4) + line(dark(load, 0.5), 1.200, [[-66, -68], [-58, -84], [-50, -68]]);
}
export function ferry() { // 90 long, x from 0
  return box(WHITE, 16, -20, 50, 14, 0.36) + grid(INK, 22, -24, 5, 1, 5, 5, 8, 0) + box(WHITE, 40, -34, 18, 11, 0.36) + flat(INK, 48, -38, 10, 5) + box(RED, 24, -34, 9, 15, 0.4) + flat(WHITE, 24, -40, 9, 4) + solid(BLUE, [[0, -20], [90, -20], [78, 0], [8, 0]], 0.3) + poly(YELLOW, [[1.500, -17.500], [88.500, -17.500], [86.400, -14], [2.900, -14]]);
}
// ---- Amsterdam
export function wester(win = INK) {
  return box(RED, -27, 0, 54, 172, 0.36) + flat(win, -9, 0, 18, 30) + flat(win, -6, -58, 12, 30) + flat(win, -6, -112, 12, 30) + box(WHITE, -29, -46, 58, 4, 0.36) + box(WHITE, -29, -100, 58, 4, 0.36)
    + box(WHITE, -32, -172, 64, 8, 0.36) + box(WHITE, -23, -180, 46, 48, 0.36) + clock(0, -204, 14.500) + box(RED, -27, -228, 54, 7, 0.36) + [-24, 20].map((x) => poly(WHITE, [[x, -235], [x + 4, -235], [x + 2, -245]])).join('')
    + box(WHITE, -17, -235, 34, 34, 0.36) + flat(win, -4, -238, 8, 24) + box(RED, -21, -269, 42, 6, 0.36)
    + solid(BLUE, [[-14, -275], [-20, -286], [-20, -299], [-12, -311], [12, -311], [20, -299], [20, -286], [14, -275]], 0.4) + flat(YELLOW, -20, -291, 40, 3.500) + solid(YELLOW, [[-9, -311], [9, -311], [3, -323], [0, -346], [-3, -323]], 0.45);
}
export function gable(w = 56, h = 140, c = RED, kind = 0, win = INK, door = GREEN) { // stands from x = 0 to w
  const t = -h, a = (u        , v) => [w * u, t - v], pale = c === WHITE ? BLUE : WHITE;
  const top = [[a(0, 0), a(0, 11), a(0.17, 11), a(0.17, 22), a(0.33, 22), a(0.33, 34), a(0.67, 34), a(0.67, 22), a(0.83, 22), a(0.83, 11), a(1, 11), a(1, 0)], [a(0, 0), a(0.06, 7), a(0.24, 11), a(0.3, 32), a(0.5, 43), a(0.7, 32), a(0.76, 11), a(0.94, 7), a(1, 0)], [a(0, 0), a(0.3, 34), a(0.7, 34), a(1, 0)], [a(0, 0), a(0.5, 38), a(1, 0)]][kind % 4];
  const edge = top.map(([x, y]) => [x, y]), rows = Math.floor((h - 34) / 27), ww = w * 0.18, gx = w * 0.29, x0 = (w - ww * 3 - (gx - ww) * 2) / 2;
  let out = solid(c, [...top, [w, 0], [0, 0]], 0.3, 0.2) + line(pale, 3, edge.map(([x, y], i) => [i === 0 ? x + 1 : i === edge.length - 1 ? x - 1 : x, y + 1])) + flat(pale, 0, t + 3, w, 3);
  for (let j = 0; j < rows; j++) for (let i = 0; i < 3; i++) { const x = x0 + i * gx, y = -31 - j * 27; out += flat(win, x, y, ww, 17) + flat(pale, x - 1, y + 2, ww + 2, 2) + flat(pale, x + ww / 2 - 0.600, y, 1.200, 17); }
  return out + flat(win, w * 0.42, t - 8, w * 0.16, 12) + line(win, 2, [[w * 0.5, t - 24], [w * 0.5, t - 28]]) + flat(door, w * 0.38, 0, w * 0.24, 22) + flat(win, w * 0.38 + 2, -14, w * 0.24 - 4, 6) + flat(pale, w * 0.34, 0, w * 0.32, 2.500);
}
export function canalBridge(w = 190, c = RED) { // brick, with one arch, x from 0
  const u = (x        ) => [x * w, -34 + 46 * (x - 0.5) ** 2 * 1.100], top = [0, 0.170, 0.340, 0.500, 0.660, 0.830, 1].map(u), hole = Array.from({ length: 11 }, (_, i) => Math.PI + (i * Math.PI) / 10).map((a) => [w / 2 + Math.cos(a) * w * 0.27, Math.sin(a) * 26]);
  return poly(dark(c, 0.12), [...top, [w, 0], ...hole.slice().reverse(), [0, 0]]) + line(WHITE, 3.500, hole) + line(WHITE, 5, top) + line(INK, 2, top.map(([x, y]) => [x, y - 15])) + Array.from({ length: 13 }, (_, i) => { const x = (i + 0.5) / 13, [a, b] = u(x); return line(INK, 1.600, [[a, b], [a, b - 15]]); }).join('');
}
// ---- everywhere
export const tree = (r = 22, c = GREEN) => flat(INK, -r * 0.08, 0, r * 0.16, r * 1.500) + solid(c, [[0, -r * 3.500], [r * 0.6, -r * 3.100], [r * 0.95, -r * 2.300], [r * 0.7, -r * 1.400], [0, -r * 1], [-r * 0.7, -r * 1.400], [-r * 0.95, -r * 2.300], [-r * 0.6, -r * 3.100]], 0.5) + line(dark(c, 0.45), r * 0.07, [[0, -r * 1.200], [0, -r * 2.400]]);
export const block = (w, h, c        , win = INK) => box(c, 0, 0, w, h, 0.22, 0.2) + grid(win, w * 0.14, -11, 3, Math.max(1, Math.floor((h - 12) / 18)), w * 0.16, 9, w * 0.28, 18);

// ---- The look of each city: the colour of its sky, how the light falls, its greeting
export const CITY      = {
  berlin: { sky: BLUE, rays: [PINK, RED], ink: WHITE, says: 'Freie Fahrt!' },
  hamburg: { sky: YELLOW, rays: ['#FFF3A3', '#FFB92E'], ink: INK, says: 'Moin, Rad!' },
  paris: { sky: PINK, rays: ['#FF94C6', '#FFC2DE'], ink: INK, says: 'À vélo !' },
  amsterdam: { sky: GREEN, rays: [YELLOW, '#6FE3C0'], ink: INK, says: 'Fietsstad!' },
};
const NIGHT = '#17163A';
const text = (c        , x        , y        , size        , words        ) => `<text x="${n(x)}" y="${n(y)}" fill="${c}" font-size="${n(size)}" text-anchor="middle" font-family="Big Shoulders" font-weight="900">${words}</text>`;

// The light in the sky, from the left edge to the right, down to the horizon at `g`. (x, y) is where Berlin's rays meet and
// Paris' diamonds have their middle.
function light(city, w, g, x         , y         , night ) {
  const { sky, rays } = CITY[city], tone = (c        ) => (night ? mix(c, NIGHT, 0.76) : c), [a, b] = rays.map(tone), base = night ? NIGHT : sky, far = Math.hypot(w, g) * 1.3;
  let out = flat(base, 0, g, w, g + 400);
  if (city === 'berlin') for (let i = 0; i < 16; i += 2) { const t = (i * Math.PI) / 8 + 0.12; out += poly((i / 2) % 2 ? b : a, [[x, y], [x + Math.cos(t) * far, y + Math.sin(t) * far], [x + Math.cos(t + 0.25) * far, y + Math.sin(t + 0.25) * far]]); }
  if (city === 'hamburg') for (let i = -8; i * 62 < w + 40; i++) if (i % 3) out += poly(i % 3 === 1 || i % 3 === -2 ? a : b, [[i * 62, g], [i * 62 + 62, g], [i * 62 + 62 + (g + 400) * 0.7, -400], [i * 62 + (g + 400) * 0.7, -400]]);
  if (city === 'paris') for (let i = Math.ceil(w / 170) + 5; i > 0; i--) { const r = i * 96; out += poly([base, a, base, b][i % 4], [[x, y - r * 1.25], [x + r, y], [x, y + r * 1.25], [x - r, y]]); }
  if (city === 'amsterdam') for (let i = -1; i * 150 < w + 80; i++) for (let j = 0; j < 2; j++) { const l = i * 150 + j * 75 + 10, zig = []; for (let k = 0, h = g; h > -400; k++, h -= 90) zig.push([l + (k % 2 ? 34 : 0), h]); out += line(j ? b : a, 30, zig); }
  return out;
}
const LOTS      = { berlin: [GREEN, WHITE, ORANGE, PINK], hamburg: [RED, WHITE, ORANGE, BLUE], paris: [WHITE, YELLOW], amsterdam: [RED, YELLOW, WHITE, ORANGE, PINK, BLUE] };
const luck = (i        ) => { const v = Math.sin(i * 91.7 + 4.1) * 9871.3; return v - Math.floor(v); };
// A row of the city's houses from x to `to`
export function row(city, x        , to        , y        , s, win = INK) {
  let out = '';
  for (let i = Math.floor(x / 60); x < to; i++) {
    const c = LOTS[city][((i % LOTS[city].length) + LOTS[city].length) % LOTS[city].length], k = luck(i), w = city === 'amsterdam' ? 48 + k * 14 : 52 + k * 20;
    out += move(city === 'amsterdam' ? gable(w, 92 + luck(i + 5) * 62, c, i & 3, win, c === BLUE ? RED : GREEN) : city === 'paris' ? townhouse(w + 6, 66 + (i % 3) * 21, c, win) : block(w, 36 + luck(i + 3) * 70, c, win), x, y, s);
    x += (city === 'paris' ? w + 10 : w + 1) * s;
  }
  return out;
}
const water = (w, y        , h, marks, night) => flat(night ? '#1A2399' : BLUE, 0, y + h, w, h) + marks.map(([x, wide, c]) => [0, 1, 2].map((j) => { const t = h / 3, s = wide * (0.5 - j * 0.09), m = x + (j % 2 ? 5 : -4); return poly(mix(c, BLUE, 0.15 + j * 0.24), [[m - s, y + j * t + 1], [m + s, y + j * t + 1], [m + s - 5, y + j * t + t * 0.7], [m - s + 5, y + j * t + t * 0.7]]); }).join('')).join('');
// The whole picture: the sky, the city and its landmarks, standing on y = g, `w` wide. `m` is the middle.
// A question mark as high as a tower, in a city that is only seen as dark houses with some lit windows
export function riddle() { // stands on y = 0, 200 high
  const hook = [[-46, -150], [-46, -172], [-22, -200], [24, -200], [48, -174], [48, -134], [15, -102], [15, -62], [-15, -62], [-15, -114], [18, -146], [18, -166], [12, -172], [-10, -172], [-16, -166], [-16, -150]];
  const foot = [[-16, -44], [16, -44], [16, -12], [-16, -12]];
  const deep = (pts         ) => pts.map(([x, y]) => [x - 13, y + 5]);
  const back = (pts         ) => pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return poly('#C98A00', [p, q, deep([q])[0], deep([p])[0]]); }).join('');
  return back(hook) + back(foot) + poly(YELLOW, hook) + poly(YELLOW, foot) + box(STEEL, -44, 0, 88, 7, 0.36) + box(WHITE, -34, -7, 68, 5, 0.36);
}
function secret(w, g, z        , m        ) {
  let houses = '';
  for (let x = -20, i = 0; x < w; i++) {
    const wide = (44 + luck(i) * 34) * z, high = (58 + luck(i + 40) * 74) * z;
    houses += flat(i % 2 ? '#2A2860' : '#232152', x, g, wide + 1, high);
    for (let k = 0; k < 9; k++) if (luck(i * 9 + k + 7) > 0.62) houses += flat(luck(i + k) > 0.5 ? YELLOW : '#4A47A0', x + wide * (0.18 + 0.26 * (k % 3)), g - (14 + 20 * Math.floor(k / 3)) * z, wide * 0.13, 9 * z);
    x += wide;
  }
  const x = m - 30 * z, y = g - 185 * z, far = w + g;
  let rays = flat(NIGHT, 0, g, w, g);
  for (let i = 0; i < 9; i++) { const a = (i * 2 * Math.PI) / 9 + 0.2, b = a + 0.26; rays += poly('#23215A', [[x, y], [x + Math.cos(a) * far, y + Math.sin(a) * far], [x + Math.cos(b) * far, y + Math.sin(b) * far]]); }
  return rays + houses + move(riddle(), x, g, 1.55 * z);
}
export function skyline(city, w, g, { night = false, top = 60, m = w / 2, still = false } = {}) {
  const win = night ? YELLOW : INK, z = Math.min(1.25, (g - top) / 372), at = (dx        ) => m + dx * z;
  if (city === 'secret') return secret(w, g, z, m);
  const lights = (x         , y         ) => (still ? '' : light(city, w, g, x, y, night));
  if (city === 'berlin') {
    const x = at(98), k = 1.4 * z;
    return lights(x, g - 150 * k) + (at(-190) > 0 ? row(city, 0, at(-160), g, z, win) : '') + row(city, at(22), w, g, z, win) + move(tvTower(), x, g, k) + move(gate(), at(-84), g, 1.5 * z) + move(tree(20), at(28), g, z) + move(tree(16), at(152), g, z);
  }
  if (city === 'paris') {
    const x = at(-62), k = 1.12 * z;
    return lights(x, g - 175 * k) + row(city, at(62), w, g, z, win) + row(city, at(-195) - Math.ceil(Math.max(0, at(-195)) / (70 * z)) * 70 * z, at(-150), g, z, win) + move(eiffel(), x, g, k) + move(tree(22), at(-160), g, z) + move(tree(17), at(28), g, z) + move(tree(21), at(172), g, z);
  }
  if (city === 'hamburg') {
    const q = g - 34 * z, stack = [[0, 0, GREEN], [1, 0, PINK], [2, 0, WHITE], [0, 1, RED], [1, 1, BLUE], [3, 0, ORANGE]].map(([a, b, c]       ) => box(c, a * 34, -b * 16, 33, 15, 0.3) + line(dark(c, 0.3), 1.2, [[a * 34 + 11, -b * 16 - 2], [a * 34 + 11, -b * 16 - 13]]) + line(dark(c, 0.3), 1.2, [[a * 34 + 22, -b * 16 - 2], [a * 34 + 22, -b * 16 - 13]])).join('');
    let far = ''; for (let x = at(300); x < w + 80; x += 150 * z) far += move(crane(BLUE), x, q, 1.1 * z); for (let x = at(-290); x > -80; x -= 150 * z) far += move(crane(BLUE, PINK), x, q, 1.1 * z);
    return lights() + far + move(crane(BLUE), at(176), q, 1.12 * z) + move(crane(night ? STEEL : BLUE, PINK), at(38), q, 0.86 * z) + row(city, at(200), w, q, z * 0.8, win) + (at(-190) > 0 ? row(city, 0, at(-190), q, z * 0.8, win) : '') + move(elphi(win), at(-92), q, z) + move(michel(win), at(84), q, 1.03 * z) + move(stack, at(118), q, 0.86 * z)
      + water(w, q, g - q + 2, [[at(-130), 70 * z, RED], [at(-40), 60 * z, SKY], [at(84), 62 * z, RED], [at(160), 50 * z, PINK]], night) + move(ferry(), at(-84), g - 11 * z, 0.92 * z);
  }
  const q = g - 40 * z;
  return lights() + row(city, m % 57 - 116, w, q, z, win) + move(wester(win), at(92), q, 1.0 * z) + move(tree(17), at(48), q, z) + move(tree(19), at(150), q, z)
    + water(w, q, g - q + 2, [[at(-170), 50 * z, YELLOW], [at(92), 54 * z, RED], [at(168), 40 * z, WHITE]], night) + move(canalBridge(200), at(-150), g + 2, z);
}
// The bike lane in front: `h` high, with a white edge and yellow marks, moved on by `shift`
export const lane = (w, g, h, shift = 0) => flat(INK, 0, g + h, w, h) + flat(WHITE, 0, g + 5, w, 5) + marks(w, g + h * 0.56, h * 0.13, shift);
export const marks = (w, y        , thick, shift = 0) => `<path fill="${YELLOW}" d="${Array.from({ length: Math.ceil(w / 88) + 2 }, (_, i) => `M${n(i * 88 - (shift % 88))} ${n(y)}h50l-5 ${n(thick)}h-50z`).join('')}"/>`;

// ---- Badges, in a square of 220 around the middle
const PLATE      = {
  berlin: [[-54, -98], [54, -98], [106, 0], [54, 98], [-54, 98], [-106, 0]],
  hamburg: [[-92, -98], [92, -98], [92, 36], [0, 106], [-92, 36]],
  paris: [[0, -108], [88, -52], [88, 98], [-88, 98], [-88, -52]],
  amsterdam: [[-96, -62], [-50, -62], [-50, -102], [50, -102], [50, -62], [96, -62], [96, 96], [-96, 96]],
  secret: [[0, -108], [108, 0], [0, 108], [-108, 0]],
};
const grow = (pts         , k        ) => pts.map(([x, y]) => [x * k, y * k]);
let ids = 0;
export function badge(city, name = city.toUpperCase()) {
  const plate = PLATE[city], id = `cut${++ids}`, foot = { berlin: 28, hamburg: 12, secret: 16 }[city] ?? 38;
  const inside = {
    berlin: () => light('berlin', 240, 148, 166, 92) + move(tvTower(), 166, 148, 0.42) + move(gate(), 92, 148, 0.8),
    hamburg: () => light('hamburg', 240, 132) + move(crane(BLUE), 226, 132, 0.4) + move(michel(), 178, 132, 0.33) + move(elphi(), 92, 132, 0.6),
    paris: () => light('paris', 240, 158, 120, 88) + move(townhouse(60, 66, YELLOW), 34, 158, 0.66) + move(townhouse(60, 66, WHITE), 166, 158, 0.66) + move(eiffel(), 120, 158, 0.415),
    amsterdam: () => light('amsterdam', 240, 158) + move(gable(56, 82, RED, 0), 34, 158, 0.62) + move(gable(58, 108, YELLOW, 1), 71, 158, 0.62) + move(gable(58, 88, WHITE, 2), 171, 158, 0.62) + move(wester(), 138, 158, 0.36),
    secret: () => flat(BLUE, 0, 136, 240, 240) + text(YELLOW, 120, 128, 112, '?'),
  }[city]();
  const size = { berlin: 40, hamburg: 33, paris: 46, amsterdam: 33, secret: 30 }[city];
  return poly(INK, plate) + poly(WHITE, grow(plate, 0.965)) + poly(INK, grow(plate, 0.885)) + `<clipPath id="${id}"><path d="M${grow(plate, 0.85).map((p) => p.join(' ')).join('L')}Z"/></clipPath><g clip-path="url(#${id})">${move(inside, -120, -120)}${flat(INK, -120, 120, 240, 120 - foot)}${flat(YELLOW, -120, foot + 4, 240, 4)}</g>${text(YELLOW, 0, foot + 6 + size * 0.86, size, name)}`;
}
// ---- Medals, in a square of 96 around the middle: 1, 2 or 3 chevrons
export const MEDAL = { gold: YELLOW, silver: '#D5DEE8', bronze: '#E8772E' };
export function medal(kind) {
  const c = MEDAL[kind], k = { gold: 3, silver: 2, bronze: 1 }[kind], six = [[-42, 0], [-22, -38], [22, -38], [42, 0], [22, 38], [-22, 38]];
  return poly(INK, grow(six, 1.1)) + solid(c, grow(six, 0.98), 0.5, 0.16) + Array.from({ length: k }, (_, i) => { const y = (i - (k - 1) / 2) * 15 + 5; return poly(INK, [[-20, y + 2], [0, y - 12], [20, y + 2], [20, y + 10], [0, y - 4], [-20, y + 10]]); }).join('');
}
export const svg = (w, h, body, view = `0 0 ${w} ${h}`, label = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;
