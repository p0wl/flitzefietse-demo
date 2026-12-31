// Draws the ride on the graphics chip: one buffer, one call for the city and one for the sky.
import { FLOATS, Mesh } from './mesh.js';
import { Rider } from './rider.js';
import { END, SCENES } from './scenes.js';
                                       
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const VERT = `#version 300 es
in vec3 pos; in vec3 nor; in vec3 col; in vec3 edge; in vec2 wall; in float look; in vec2 anchor;
uniform mat4 view; uniform vec3 eye; uniform float bend, all, far, time;
out vec3 vNor, vCol, vEdge, vPos; out vec2 vWall; flat out float vLook; flat out float vGap;
void main(){ vec3 p = pos; if (anchor.y > 0.0) p.x += min(time, 9.0) * anchor.y - 14.0;
  float t = anchor.x > 900.0 ? 1.0 : max(all, clamp((far - (eye.z - anchor.x)) / 34.0, 0.0, 1.0));
  float up = t >= 1.0 ? 1.0 : 1.0 - pow(1.0 - t, 3.0) * cos(t * 7.5); p.y = p.y * up - (1.0 - min(t * 6.0, 1.0)) * 0.4;
  float d = max(0.0, eye.z - p.z); p.x += bend * d * d; p.y -= abs(bend) * 0.35 * d * d;
  vNor = nor; vCol = col; vEdge = edge; vWall = wall; vLook = look; vPos = p; vGap = anchor.x > 900.0 ? 9999.0 : max(0.0, eye.z - anchor.x); gl_Position = view * vec4(p, 1.0); }`;
const HEAD = `#version 300 es
precision highp float; in vec3 vNor, vCol, vEdge, vPos; in vec2 vWall; flat in float vLook; flat in float vGap; out vec4 o;
uniform vec3 eye, ink, sky, night, inkB; uniform float lamp, day, dpr;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float lineAt(float w){ vec3 e = vEdge / max(fwidth(vEdge), vec3(1e-5)); float m = min(e.x, min(e.y, e.z)); return 1.0 - smoothstep(w - 0.6, w + 0.6, m); }
// x: inside a window, y: which window
vec2 pane(){ vec2 c = vec2(3.0, 3.6); vec2 g = vWall / c, q = fract(g); vec2 f = fwidth(g); vec2 a = smoothstep(vec2(0.28) - f, vec2(0.28) + f, q) * (1.0 - smoothstep(vec2(0.72, 0.8) - f, vec2(0.72, 0.8) + f, q)); return vec2(a.x * a.y * (1.0 - smoothstep(0.35, 0.8, max(f.x, f.y))), hash(floor(g))); }
`;
const FRAG =
  // Straight facets. By night only what the lamp reaches shines, like reflective film; then the day comes.
  HEAD + `void main(){ float vDist = distance(vPos, eye), reach = min(vDist, vGap); float kind = floor(vLook + 0.01), dark = fract(vLook + 0.01) > 0.3 ? 0.8 : 1.0; vec3 n = normalize(vNor);
    float light = n.y > 0.5 ? 1.0 : (abs(n.z) > 0.6 ? 1.0 : (n.x > 0.0 ? 0.84 : 0.72)); vec3 c = vCol * light * dark;
    float up = step(0.5, n.y); float lit = 1.0 - smoothstep(lamp * 0.55, lamp, reach); float glow = 0.0;
    if (kind == 1.0) { vec2 w = pane(); vec3 shine = w.y > 0.45 ? vec3(1.0, 0.88, 0.10) : ink; c = mix(c, mix(shine, ink, day), w.x); glow = w.x * step(0.72, w.y) * (1.0 - day); }
    if (kind == 2.0) { vec2 g = abs(fract(vWall / vec2(4.5, 5.0)) - 0.5); vec2 f = fwidth(vWall / vec2(4.5, 5.0)); c = mix(c, vec3(1.0), (1.0 - smoothstep(0.0, f.x * 1.4, 0.5 - g.x) * smoothstep(0.0, f.y * 1.4, 0.5 - g.y)) * 0.9); }
    if (kind == 3.0 && fract(vPos.z / 7.0) > 0.55) discard;
    vec3 dim = night * (0.75 + 0.55 * light) + vCol * 0.035; dim = mix(dim, vec3(1.0, 0.85, 0.3), glow * 0.55);
    float e = lineAt(0.75 * dpr) * (1.0 - smoothstep(60.0, 150.0, vDist)) * (1.0 - up * 0.6); c = mix(c, vec3(1.0), e * 0.75 * (1.0 - day)); dim = mix(dim, vec3(0.62, 0.66, 0.80), e * 0.30);
    c = mix(dim, c, max(lit, day)); float haze = smoothstep(120.0, 330.0, vDist) * (1.0 - smoothstep(4.0, 40.0, eye.y)); c = mix(c, mix(night, mix(sky, vec3(1.0), 0.55), day), haze * 0.75); o = vec4(c, 1.0); }`;
const SKYV = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.9999, 1.0); }`;
const SKYF = `#version 300 es
precision highp float; out vec4 o; uniform vec2 size; uniform float horizon, day, pattern; uniform vec3 sky, night, rayA, rayB, sun;
void main(){ vec2 p = (gl_FragCoord.xy - vec2(size.x * 0.5, horizon)) / size.x; vec3 c = sky;
  float k = -1.0; if (pattern < 0.5) { float a = atan(p.y - 0.02, p.x) / 3.14159 * 15.0 + 0.5; float i = floor(a); k = mod(i, 2.0) < 0.5 ? -1.0 : mod(i, 4.0) < 1.5 ? 0.0 : 1.0; }
  else if (pattern < 1.5) { float a = (p.x * 0.9 + p.y * 0.62) * 6.0; float i = floor(a); k = fract(a) > 0.42 ? -1.0 : mod(i, 2.0); }
  else if (pattern < 2.5) { float a = (abs(p.x) + abs(p.y - 0.46) * 0.8) * 5.5; float i = floor(a); k = mod(i, 2.0) < 0.5 ? -1.0 : mod(i, 4.0) < 1.5 ? 0.0 : 1.0; }
  else { float a = (p.x + abs(fract(p.y * 1.1) - 0.5) * 0.5) * 5.0; float i = floor(a); k = fract(a) > 0.45 ? -1.0 : mod(i, 2.0); }
  vec3 ray = k < -0.5 ? sky : k < 0.5 ? rayA : rayB; vec3 n = k < -0.5 ? night : mix(night, ray, 0.10); o = vec4(mix(n, ray, day), 1.0); }`;

const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function look(eye, at, up) { const f = unit(eye.map((v, i) => v - at[i])), s = unit(cross(up, f)), u = cross(f, s); const d = (a) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]); return new Float32Array([s[0], u[0], f[0], 0, s[1], u[1], f[1], 0, s[2], u[2], f[2], 0, d(s), d(u), d(f), 1]); }
const clamp = (v) => Math.max(0, Math.min(1, v)); const ease = (t) => t * t * (3 - 2 * t); const mixn = (a, b, t) => a + (b - a) * t;

// At first the rider is seen from the side, SIDE metres away. The camera goes round them, follows for a moment, and glides over
// their shoulder to where their eyes are. Seconds after the tap:
const SIDE = 4.9, BEHIND = 3.7;
const ROUND = [0.2, 1.75], CLOSE = [1.55, 2.6];
const between = (t, [a, b]       ) => ease(clamp((t - a) / (b - a)));
export const TIME = { ride: 11.5, climb: 13.9 }; // seconds after the tap at which the ride ends, and at which the camera is high up
export class Reveal {
                     
                                                                                                                                                                     
                                                                                                                                             

  constructor(canvas) { this.canvas = canvas; this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); this.programs = {}; this.share = 1; }
  // Gives the memory of the graphics chip back
  free() { this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  get works() { return Boolean(this.gl); }
  program(name, vert, frag) { const { gl } = this; if (this.programs[name]) return this.programs[name]; const p = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i).name; at[u] = gl.getUniformLocation(p, u); } return (this.programs[name] = { p, at }); }
  load(city, theme) {
    const { gl } = this; this.theme = theme; const colours = Object.fromEntries(Object.entries(theme.colours).map(([k, v]) => [k, hex(v)])); this.colour = Object.fromEntries(['ink', 'sky', 'night', 'rayA', 'rayB', 'sun', 'inkB'].map((k) => [k, hex(theme[k])]));
    const mesh = new Mesh(colours); SCENES[city](mesh); this.count = mesh.n / FLOATS; this.main = this.program('city', VERT, FRAG); this.back = this.program('sky', SKYV, SKYF);
    if (this.vao) { gl.deleteVertexArray(this.vao); gl.deleteBuffer(this.buffer); } this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); this.buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferData(gl.ARRAY_BUFFER, mesh.v.subarray(0, mesh.n), gl.STATIC_DRAW);
    let off = 0; for (const [n, size] of [['pos', 3], ['nor', 3], ['col', 3], ['edge', 3], ['wall', 2], ['look', 1], ['anchor', 2]]         ) { const l = gl.getAttribLocation(this.main.p, n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, FLOATS * 4, off * 4); } off += size; }
    if (!this.skyVao) { this.skyVao = gl.createVertexArray(); gl.bindVertexArray(this.skyVao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(this.back.p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
  }
  size() { const { canvas } = this, r = canvas.getBoundingClientRect(); this.dpr = Math.min(devicePixelRatio || 1, 2) * this.share; const w = Math.round(r.width * this.dpr), h = Math.round(r.height * this.dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } }
  // t: seconds since the tap, below 0 while waiting. from: the rider on the start screen, { x, y, size, bike, travel } in pixels
  draw(t, from) {
    const { gl, canvas } = this; this.size(); const W = canvas.width, H = canvas.height; const go = Math.max(0, t), STOP = END + 58;
    const r = clamp(go / TIME.ride), k = r < 0.12 ? (r * r) / 0.24 : r - 0.06; const run = clamp(k / 0.94), z = mixn(12, STOP, run); const c = clamp((go - TIME.ride + 0.5) / (TIME.climb - TIME.ride + 0.5)), cl = ease(c), later = Math.max(0, go - TIME.climb);
    const pace = go > 0 ? clamp(go * 2) * (1 - cl) : 0; const sway = Math.sin(go * 3.4) * 0.16 * pace, bob = Math.abs(Math.sin(go * 6.8)) * 0.07 * pace;
    const high = c * c * (3 - 2 * c); const eye = [sway * (1 - cl), 2.05 + bob + 300 * Math.pow(high, 1.7) + later * 150, mixn(z, END + 0.8, Math.pow(high, 0.8))];
    const swing = between(go, ROUND), close = between(go, CLOSE), a = (1 - swing) * Math.PI / 2, away = mixn(SIDE, BEHIND, swing) * (1 - close);
    const at = [0, mixn(5.2, 0, cl), mixn(z - 34, END, ease(clamp(c * 1.5)))];
    if (close < 1) { // over the shoulder it is a little higher than the eyes
      const rider = [eye[0], 0, eye[2]], x = Math.sin(a), y = Math.cos(a);
      eye[0] += x * away; eye[2] += y * away; eye[1] = mixn(1.15, mixn(2.45, eye[1], ease(clamp(close * 4 - 3))), swing);
      at[0] = eye[0] - x * 34; at[1] = mixn(eye[1], mixn(-1.5, 5.2, close), swing); at[2] = eye[2] - y * 34; this.rider ??= new Rider(gl, (...of) => this.program(...(of                            ))); this.spot = rider;
    } const roll = Math.cos(go * 3.4) * 0.018 * pace; const up = unit([Math.sin(roll), 1 - cl * 0.999, -cl]);
    const view = look(eye, at, up); const near = 0.3 + eye[1] * 0.05, farZ = 1400, f = 1 / Math.tan((W / H > 0.8 ? 58 : 72) * Math.PI / 360); const proj = new Float32Array([f * H / W, 0, 0, 0, 0, f, 0, 0, 0, 0, (farZ + near) / (near - farZ), -1, 0, 0, (2 * farZ * near) / (near - farZ), 0]);
    // It begins with the rider at the very place and as large as on the start screen, by moving and scaling the whole picture.
    const own = from ? 1 - between(go, [0.1, 1.3]) : 0, [w, h] = [W / this.dpr, H / this.dpr]; let zoom = 1, high0 = 0;
    if (own) { zoom = mixn(1, (from.size * 2 * SIDE) / (h * f), own); const x = ((from.x * 2) / w - 1) * own; high0 = (1 - (from.y * 2) / h + (zoom * f * 1.15) / SIDE) * own; for (let i = 0; i < 4; i++) { proj[i * 4] = proj[i * 4] * zoom + x * proj[i * 4 + 3]; proj[i * 4 + 1] = proj[i * 4 + 1] * zoom + high0 * proj[i * 4 + 3]; } }
    const day = ease(clamp((go - TIME.ride * 0.5) / (TIME.ride * 0.3))); const bend = Math.sin(go * 0.95 + 0.4) * 0.0011 * clamp(go) * (1 - ease(clamp((go - TIME.ride * 0.62) / (TIME.ride * 0.24))));
    const horizon = H * (0.5 + 0.5 * high0 - 0.5 * zoom * f * Math.tan(Math.asin(clamp((at[1] - eye[1]) / 34 + 0.5) - 0.5)));
    gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); const s = this.back; gl.useProgram(s.p); gl.bindVertexArray(this.skyVao); const C = this.colour; gl.uniform2f(s.at.size, W, H); gl.uniform1f(s.at.horizon, horizon); gl.uniform1f(s.at.day, day); gl.uniform1f(s.at.pattern, this.theme.pattern); for (const n of ['sky', 'night', 'rayA', 'rayB', 'sun']) if (s.at[n]) gl.uniform3fv(s.at[n], C[n]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); const m = this.main; gl.useProgram(m.p); gl.bindVertexArray(this.vao); const camera = mul(proj, view); gl.uniformMatrix4fv(m.at.view, false, camera); gl.uniform3fv(m.at.eye, eye); const set = (n, v) => m.at[n] && gl.uniform1f(m.at[n], v);
    set('bend', bend); set('all', ease(clamp((go - TIME.ride + 1.2) / 1.4))); set('far', t < 0 ? 40 : mixn(40, 122, ease(clamp(go / 1.6)))); set('time', go); set('lamp', t < 0 ? 0.01 : mixn(4, 88, ease(clamp(go / 1.1)))); set('day', day); set('dpr', this.dpr); for (const n of ['ink', 'sky', 'night', 'inkB']) if (m.at[n]) gl.uniform3fv(m.at[n], C[n]); gl.drawArrays(gl.TRIANGLES, 0, this.count);
    if (from && close < 1 && away > 0.45) this.rider.draw(camera, this.spot, from.bike, from.travel + go * 6.5);
    return { sway: sway / 0.16 || 0, climb: cl, pace, close };
  }
}
