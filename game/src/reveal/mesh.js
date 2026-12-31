// Shapes for the 3D ride. Everything is flat triangles in one buffer. Metres; x right, y up, the ride goes towards -z.
// Per corner: position 3, normal 3, colour 3, edge 3, wall 2 (metres along the wall), look 1, anchor 2
//   edge    0 on an edge that gets a line, so that the shader can draw outlines without extra shapes
//   look    0 plain, 1 windows, 2 glass, 3 dashes on the road; +0.5 on the darker half of a facet
//   anchor  z at which the thing rises from the ground, and metres per second it moves to the right
export const FLOATS = 17;
export class Mesh {
                                                                                                                                                                
                                        

  constructor(colours) { this.v = new Float32Array(FLOATS * 32768); this.n = 0; this.c = colours; this.anchor = 0; this.move = 0; this.ox = 0; this.oy = 0; this.oz = 0; this.s = 1; }
  // Puts what `draw` makes at x, z, `s` times as large, and lets it rise and light up as one thing, `early` metres sooner
  at(x, z, s, draw, y = 0, early = 0) { const old = [this.ox, this.oy, this.oz, this.s, this.anchor]; Object.assign(this, { ox: x, oy: y, oz: z, s, anchor: z + early }); draw(this); [this.ox, this.oy, this.oz, this.s, this.anchor] = old; }
  face(pts, colour, { look = 0, facet = 1, uv, bare = false, flip = false, fan = false }      = {}) {
    if (flip) pts = [...pts].reverse();
    const [a, b, c] = pts, u = [0, 1, 2].map((i) => b[i] - a[i]), w = [0, 1, 2].map((i) => c[i] - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map((k) => k / l);
    const h = Math.hypot(n[2], n[0]) || 1, along = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [n[2] / h, 0, -n[0] / h];
    const flat = Math.abs(n[1]) > 0.9; const base = pts.reduce((m, p) => Math.min(m, along[0] * p[0] + along[2] * p[2]), 1e9);
    const put = (p, e, dark) => { const q = uv ? uv(p) : flat ? [p[0], p[2]] : [along[0] * p[0] + along[2] * p[2] - base, p[1]];
const v = this.room(), c = this.rgb(colour); let i = this.n; v[i++] = p[0] * this.s + this.ox; v[i++] = p[1] * this.s + this.oy; v[i++] = p[2] * this.s + this.oz; v[i++] = n[0]; v[i++] = n[1]; v[i++] = n[2]; v[i++] = c[0]; v[i++] = c[1]; v[i++] = c[2]; v[i++] = e[0]; v[i++] = e[1]; v[i++] = e[2]; v[i++] = q[0] * this.s; v[i++] = q[1] * this.s; v[i++] = look + (dark ? 0.5 : 0); v[i++] = this.anchor; v[i++] = this.move; this.n = i; };
    const tri = (p, q, r, e1, e2, e3, dark) => { put(p, [1, e2 ? 0 : 1, e3 ? 0 : 1], dark); put(q, [e1 ? 0 : 1, 1, e3 ? 0 : 1], dark); put(r, [e1 ? 0 : 1, e2 ? 0 : 1, 1], dark); };
    // e1 is the edge opposite the first corner, and so on
    if (fan) { const m = [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / pts.length); if (fan !== true) m[1] = fan; pts.forEach((p, i) => tri(m, p, pts[(i + 1) % pts.length], true, false, false, facet && i > pts.length / 2)); return; }
    for (let i = 1; i < pts.length - 1; i++) tri(pts[0], pts[i], pts[i + 1], !bare || i === 1, i === pts.length - 2, i === 1 && !bare, facet && i > (pts.length - 2) / 2);
  }
  room() { if (this.n + FLOATS > this.v.length) { const v = new Float32Array(this.v.length * 2); v.set(this.v); this.v = v; } return this.v; }
  rgb(name) { return this.c[name] ?? [1, 0, 1]; }
  // A block: middle of its foot, width (x), height, depth (z)
  box(x, y, z, w, h, d, colour, { look = 0, roof = colour, facet = 1 } = {}) {
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h, o = { look, facet };
    this.face([[a, y, f], [b, y, f], [b, t, f], [a, t, f]], colour, o); this.face([[b, y, e], [a, y, e], [a, t, e], [b, t, e]], colour, o);
    this.face([[b, y, f], [b, y, e], [b, t, e], [b, t, f]], colour, o); this.face([[a, y, e], [a, y, f], [a, t, f], [a, t, e]], colour, o);
    this.face([[a, t, f], [b, t, f], [b, t, e], [a, t, e]], roof, { facet: 0 });
    if (y > 0) this.face([[a, y, e], [b, y, e], [b, y, f], [a, y, f]], colour, { facet: 0 });
  }
  // A tower that gets narrower: rings of [height, radius x, radius z]
  tower(x, z, rings, n, colour, { look = 0, turn = Math.PI / n } = {}) {
    const ring = ([y, rx, rz = rx]) => Array.from({ length: n }, (_, i) => { const t = turn + (i * 2 * Math.PI) / n; return [x + Math.sin(t) * rx, y, z + Math.cos(t) * rz]; });
    for (let k = 1; k < rings.length; k++) { const p = ring(rings[k - 1]), q = ring(rings[k]); for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = Array.isArray(colour) ? colour[k - 1] : colour; if (rings[k][1] < 0.02) this.face([p[i], p[j], q[i]], c, { facet: 0 }); else this.face([p[i], p[j], q[j], q[i]], c, { look, facet: n < 6 }); } }
    const top = rings.at(-1); if (top[1] > 0.02) this.face(ring(top), Array.isArray(colour) ? colour.at(-1) : colour, { facet: 0 });
  }
  // A beam between two points
  beam(p, q, w, colour, h = w) {
    const d = [0, 1, 2].map((i) => q[i] - p[i]), l = Math.hypot(...d), k = d.map((v) => v / l); const up = Math.abs(k[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const unit = (a) => { const m = Math.hypot(...a) || 1; return a.map((v) => v / m); };
    const s = unit(cross(k, up)), t = cross(s, k); const at = (o, a, b) => [0, 1, 2].map((i) => o[i] + s[i] * a * w / 2 + t[i] * b * h / 2);
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const [a, b] = c[i], [e, f] = c[(i + 1) % 4]; this.face([at(p, a, b), at(p, e, f), at(q, e, f), at(q, a, b)], colour, { facet: 0, flip: true }); }
    this.face(c.map(([a, b]) => at(p, a, b)), colour, { facet: 0 }); this.face(c.map(([a, b]) => at(q, a, b)).reverse(), colour, { facet: 0 });
  }
  // An outline [z, y] pushed out along x, for fronts that face the street
  slab(x0, x1, outline, colour, { look = 0, side = colour, fan = 4 } = {}) {
    const f = Math.max(x0, x1), b = Math.min(x0, x1); this.face(outline.map(([z, y]) => [f, y, -z]), colour, { look, fan, flip: false, facet: 0 }); this.face(outline.map(([z, y]) => [b, y, -z]).reverse(), colour, { look, fan, facet: 0 });
    outline.forEach(([z, y], i) => { const [z2, y2] = outline[(i + 1) % outline.length]; if (y <= 0 && y2 <= 0) return; this.face([[f, y, -z], [b, y, -z], [b, y2, -z2], [f, y2, -z2]], side, { facet: 0 }); });
  }
  // The same, pushed out along z, for fronts that face the rider
  front(z0, z1, outline, colour, { look = 0, side = colour, fan = 4 } = {}) {
    const f = Math.max(z0, z1), b = Math.min(z0, z1); this.face(outline.map(([x, y]) => [x, y, f]), colour, { look, fan, facet: 0 }); this.face(outline.map(([x, y]) => [x, y, b]).reverse(), colour, { look, fan, facet: 0 });
    outline.forEach(([x, y], i) => { const [x2, y2] = outline[(i + 1) % outline.length]; if (y <= 0 && y2 <= 0) return; this.face([[x, y, f], [x, y, b], [x2, y2, b], [x2, y2, f]], side, { facet: 0 }); });
  }
  ground(x0, x1, z0, z1, y, colour, look = 0) { const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 12)); for (let i = 0; i < n; i++) { const a = z0 + ((z1 - z0) * i) / n, b = z0 + ((z1 - z0) * (i + 1)) / n; this.strip(x0, x1, a, b, y, colour, look); } }
  strip(x0, x1, z0, z1, y, colour, look) { this.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], colour, { look, facet: 0, bare: true, uv: (p) => [p[0], p[2]] }); }
}
