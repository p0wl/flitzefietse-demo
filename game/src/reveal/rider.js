// The rider of the start screen as a solid thing. The drawing itself is caught by a stand-in for a canvas, and each shape in it
// is pushed out to both sides as far as src/sprites.ts says (`deep`). So from the side it is exactly the drawing.
import { SEAT, SHIFT, drawBike } from '../sprites.js';
                                         
                                         

const SIZE = 6; // numbers per corner: position, colour
const LIFT = 0.00006; // metres by which each shape covers the ones before
const tones = new Map          ();
const rgb = (hex) => tones.get(hex) ?? tones.set(hex, [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)).get(hex);

// Three corners each, for an outline without holes
function cut(pts         ) {
  const n = pts.length;
  const out = [];
  let area = 0;
  for (let i = 0; i < n; i++) area += pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1];
  const turn = area < 0 ? -1 : 1;
  const side = (a, b, c) => turn * ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const left = pts.map((_, i) => i);
  for (let tries = 0; left.length > 3 && tries < left.length;) {
    const [a, b, c] = [left.at(tries - 1), left[tries], left[(tries + 1) % left.length]];
    const [p, q, r] = [pts[a], pts[b], pts[c]];
    if (side(p, q, r) >= 0 && !left.some((i) => i !== a && i !== b && i !== c && side(p, q, pts[i]) > 0 && side(q, r, pts[i]) > 0 && side(r, p, pts[i]) > 0)) {
      out.push(a, b, c);
      left.splice(tries, 1);
      tries = 0;
    } else tries++;
  }
  for (let i = 1; i < left.length - 1; i++) out.push(left[0], left[i], left[i + 1]);
  return [out, turn];
}

class Solid {
                                                   
                                                                                                                                                                         
                                                                                                          

  constructor() { this.cuts = []; this.v = new Float32Array(SIZE * 24000); this.lineWidth = 1; }
  begin() { this.n = this.order = this.pieces = 0; this.half = 0.03; this.across = 0; this.round = false; this.at = [1, 0, 0, 1, 0, 0]; this.kept = []; }
  deep(half, across, round = false) { this.half = half; this.across = across; this.round = round; }
  save() { this.kept.push(this.at); }
  restore() { this.at = this.kept.pop(); }
  translate(x        , y        ) { const [a, b, c, d, e, f] = this.at; this.at = [a, b, c, d, a * x + c * y + e, b * x + d * y + f]; }
  rotate(t) { const [a, b, c, d, e, f] = this.at, [u, v] = [Math.cos(t), Math.sin(t)]; this.at = [a * u + c * v, b * u + d * v, c * u - a * v, d * u - b * v, e, f]; }
  beginPath() { this.paths = []; }
  moveTo(x        , y        ) { const [a, b, c, d, e, f] = this.at; this.paths.push([[a * x + c * y + e, b * x + d * y + f]]); }
  lineTo(x        , y        ) { const [a, b, c, d, e, f] = this.at; this.paths.at(-1).push([a * x + c * y + e, b * x + d * y + f]); }
  arc(x        , y        , r) { for (let i = 0; i < 24; i++) { const t = (i * Math.PI) / 12; if (i) this.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); else this.moveTo(x + Math.cos(t) * r, y + Math.sin(t) * r); } this.paths.at(-1).round = true; }
  fill() { this.order++; for (const p of this.paths) this.shape(p, this.fillStyle); }
  stroke() {
    this.order++;
    for (const p of this.paths) {
      const n = p.length, w = this.lineWidth / 2, ends = [];
      for (let i = 0; i < n; i++) { // both sides of the line, with sharp corners
        const [a, b, c] = [p.round ? p[(i + n - 1) % n] : p[i - 1] ?? p[i], p[i], p.round ? p[(i + 1) % n] : p[i + 1] ?? p[i]];
        const [l, m] = [Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, Math.hypot(c[0] - b[0], c[1] - b[1]) || 1];
        let [x, y] = [(b[1] - a[1]) / l + (c[1] - b[1]) / m, -(b[0] - a[0]) / l - (c[0] - b[0]) / m];
        const q = Math.hypot(x, y) || 1;
        const reach = (i && i < n - 1) || p.round ? Math.min(5, 2 / q) * w : w;
        [x, y] = [(x / q) * reach, (y / q) * reach];
        ends.push([[b[0] + x, b[1] + y], [b[0] - x, b[1] - y]]);
      }
      for (let i = p.round ? 0 : 1; i < n; i++) { const [a, b] = [ends.at(i - 1), ends[i]]; this.shape([a[0], b[0], b[1], a[1]], this.strokeStyle, [!p.round && i === n - 1, !p.round && i === 1]); }
    }
  }
  put(x        , y        , z        , [r, g, b]       , light        ) { const { v } = this; let i = this.n; v[i++] = x; v[i++] = -y; v[i++] = -z; v[i++] = r * light; v[i++] = g * light; v[i++] = b * light; this.n = i; }
  // `ends`: a piece of a line, and whether it is open at its end and its beginning
  shape(pts         , colour        , ends ) {
    if (this.n + SIZE * pts.length * 14 > this.v.length) return;
    const more = this.order * LIFT, half = this.half + more, [l, r] = [this.across - half, this.across + half], tone = rgb(colour);
    const i = this.pieces++, [tris, turn] = this.cuts[i]?.[2] === pts.length ? this.cuts[i] : (this.cuts[i] = [...cut(pts), pts.length]); // the shapes keep their form from picture to picture
    if (!ends) { // a little larger, so that it covers the edges of the shape below too
      const [mx, my] = [0, 1].map((k) => pts.reduce((sum, p) => sum + p[k], 0) / pts.length);
      pts = pts.map(([x, y]) => { const d = Math.hypot(x - mx, y - my) || 1; return [x + ((x - mx) / d) * more, y + ((y - my) / d) * more]; });
    }
    if (this.round) return this.bulge(pts, tris, tone, half);
    for (const x of [r, l]) for (const i of tris) this.put(x, pts[i][1], pts[i][0], tone, 1);
    pts.forEach((p, i) => {
      if (ends && i % 2 && !ends[i >> 1]) return;
      const q = pts[(i + 1) % pts.length], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const up = (turn * (q[0] - p[0])) / d; // 1 where the side looks at the sky
      const light = up > 0 ? 0.84 + up * 0.16 : 0.84 + up * 0.3;
      for (const [x, o] of [[l, p], [r, p], [r, q], [l, p], [r, q], [l, q]]) this.put(x, o[1], o[0], tone, light);
    });
  }
  // The same with its edges cut off, for the helmet
  bulge(pts         , tris, tone, half) {
    const [mx, my] = [0, 1].map((k) => pts.reduce((sum, p) => sum + p[k], 0) / pts.length);
    const ring = (x        , k        ) => pts.map((p) => [x, my + (p[1] - my) * k, mx + (p[0] - mx) * k]);
    const rings = [ring(-half, 0.72), ring(-half * 0.45, 1), ring(half * 0.45, 1), ring(half, 0.72)];
    for (const cap of [rings[3], rings[0]]) for (const i of tris) this.put(...(cap[i]                            ), tone, 1);
    for (let k = 1; k < 4; k++) pts.forEach((_, i) => {
      const j = (i + 1) % pts.length, [a, b, c, d] = [rings[k - 1][i], rings[k - 1][j], rings[k][j], rings[k][i]];
      const light = k !== 2 ? 0.94 : (a[1] + b[1]) / 2 < my ? 1 : 0.84;
      for (const p of [a, b, c, a, c, d]) this.put(...(p                   ), tone, light);
    });
  }
}

const VERT = `#version 300 es
in vec3 pos; in vec3 col; uniform mat4 view; uniform vec3 at; out vec3 c; void main(){ c = col; gl_Position = view * vec4(pos + at, 1.0); }`;
const FRAG = `#version 300 es
precision mediump float; in vec3 c; out vec4 o; void main(){ o = vec4(c, 1.0); }`;

export class Rider {
                                                                               
                    

  constructor(gl, program) {
    Object.assign(this, { gl, solid: new Solid(), look: program('rider', VERT, FRAG), vao: gl.createVertexArray(), buffer: gl.createBuffer() });
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.solid.v.byteLength, gl.DYNAMIC_DRAW);
    ['pos', 'col'].forEach((name, i) => {
      const at = gl.getAttribLocation(this.look.p, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 3, gl.FLOAT, false, SIZE * 4, i * 12);
    });
  }

  // `view` is the camera, `at` the place on the street
  draw(view         , at, bike        , travel        ) {
    const { gl, solid, look } = this       ;
    if (this.bike !== bike) solid.cuts = [];
    this.bike = bike;
    solid.begin();
    drawBike(solid, bike, travel, { detail: true });
    // What the drawing can't show: the handlebar goes across, and there is a second arm
    const [x, y] = SEAT[bike].grip, [a, b] = SEAT[bike].neck, shift = SHIFT[bike] ?? 0;
    solid.order = 0;
    solid.translate(shift, 0);
    solid.deep(0.27, 0);
    Object.assign(solid, { strokeStyle: '#12111c', lineWidth: 0.034 });
    solid.beginPath(); solid.moveTo(x - 0.018, y + 0.01); solid.lineTo(x + 0.018, y + 0.01); solid.stroke();
    solid.deep(0.045, -0.215);
    const elbow = [(a + x) / 2 - 0.02, (b + y) / 2 + 0.11];
    for (const [colour, width, p, q] of [['#ff7a3d', 0.12, [a, b + 0.09], elbow], ['#ff7a3d', 0.09, elbow, [x, y]], ['#c98d68', 0.09, [x - 0.04, y], [x + 0.045, y]]]         ) {
      Object.assign(solid, { strokeStyle: colour, lineWidth: width });
      solid.beginPath(); solid.moveTo(...p); solid.lineTo(...q); solid.stroke();
    }
    gl.useProgram(look.p);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, solid.v, 0, solid.n);
    gl.uniformMatrix4fv(look.at.view, false, view);
    gl.uniform3fv(look.at.at, at);
    gl.drawArrays(gl.TRIANGLES, 0, solid.n / SIZE);
  }
}
