// The city as the camera leaves it: land spreads from the landmark, streets shoot out from there, the big ones ahead of the
// small ones. The lines are in berlin.json and so on (made by tools/streets.ts), in a picture of 440 by 960. In the
// north it goes on (`top` is below 0), in the south it may end earlier (`bottom`).
import { WHITE, eiffel, elphi, gate, wester } from '../art.js';
import { paint } from '../draw.js';
import { DAY } from '../scenery.js';
                                       

export const LONG = 4.3; // seconds
const MARKS      = { berlin: [gate, 0.4], hamburg: [elphi, 0.36], paris: [eiffel, 0.3], amsterdam: [wester, 0.27] };
// The colours are those of the map while riding. A street that still grows has no edge, or it would cut those it meets.
const GROUND = DAY.ground;
const STREET          = [null, [DAY.far[1], 0.8], [DAY.far[2], 1.6], [DAY.far[3], 2.2]]; // by rank
// Where badges lie on it: without the small streets, first all edges, then the streets
const CALM = [[null, null, ['#d6d0c3', 2.1], ['#e4bb58', 2.7]], [null, null, ['#ffffff', 1.2], ['#ffe08a', 1.8]]];
const PACE = [0, 0.75, 1.15, 1.8]; // as in tools/streets.ts
const UNIT = 5; // parts of a pixel in the file
const SHADE = 'rgba(18,17,28,.24)';
const NEAR = 6.5; // how much closer it begins
const CLOSE = 2; // from here on out the finished picture is sharp enough
const FOOT = 2 / 2.2; // where the landmark stands in its picture
const TRAIL = 15; // pixels of a street that shine behind its growing end
const part = (t, from        , to        ) => Math.max(0, Math.min(1, (t - from) / (to - from)));
const soft = (k        ) => k * k * (3 - 2 * k);
const spring = (k        ) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; // goes a little too far first

// The numbers in a text made by `write` in tools/streets.ts, one with each call
export function reader(text        ) {
  let i = 0;
  const next = () => {
    let u = 0, step = 1, n = text.charCodeAt(i++);
    for (; n > 79; n = text.charCodeAt(i++), step *= 45) u += (n - 80) * step;
    u += (n - 35) * step;
    return u % 2 ? -(u + 1) / 2 : u / 2;
  };
  return { next, more: () => i < text.length };
}

function outline(text        ) {
  const path = new Path2D();
  const { next, more } = reader(text);
  while (more()) {
    let [x, y] = [0, 0];
    for (let i = 0, n = next(); i < n; i++) {
      x += next() / UNIT;
      y += next() / UNIT;
      if (i) path.lineTo(x, y); else path.moveTo(x, y);
    }
    path.closePath();
  }
  return path;
}

// All streets in the order in which the drawing gets to them
export function unpack(text        ) {
  const { next, more } = reader(text);
  const list = [];
  let from = 0;
  while (more()) {
    const rank = next();
    from += next() / 2;
    const pts = [];
    const far = [0];
    let [x, y] = [0, 0];
    for (let i = 0, n = next(); i < n; i++) {
      const [a, b] = [next() / UNIT, next() / UNIT];
      if (i) far.push(far.at(-1) + Math.hypot(a, b));
      pts.push([x += a, y += b]);
    }
    list.push({ rank, from, pts, far, long: far.at(-1), grown: 0 });
  }
  return list;
}

export class Streets {
                                       
                                                                                                                                         
                                                                                                                                                                   
                                                                                        

  constructor(canvas, city, { at, left, right, top, bottom, reach, parks, water, streets }) {
    Object.assign(this, { canvas, at, left, right, top, bottom, reach, mark: MARKS[city], parks: outline(parks), water: outline(water), first: 0 });
    this.c = canvas.getContext('2d');
    this.list = unpack(streets);
    this.done = [null, new Path2D(), new Path2D(), new Path2D()]; // what has grown so far, by rank
  }

  // Only this part of the map will be seen, so the picture needs no more: [left, right, top, bottom]
  crop([left, right, top, bottom]) {
    this.area = [Math.max(this.left, left), Math.min(this.right, right), Math.max(this.top, top), Math.min(960, bottom)];
  }

  // A picture of a part of the map with so many pixels per unit, in which the streets grow. Moving a picture is much less work
  // than drawing all streets anew each time.
  sheet([left, right, top, bottom]       , sharp) {
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil((right - left) * sharp), height: Math.ceil((bottom - top) * sharp) });
    const pen = canvas.getContext('2d');
    pen.scale(sharp, sharp);
    pen.translate(-left, -top);
    this.land(pen);
    pen.lineCap = pen.lineJoin = 'round';
    for (const rank of [1, 2, 3]) this.stroke(pen, rank, this.done[rank]);
    return { pen, show: (c) => c.drawImage(canvas, left, top, canvas.width / sharp, canvas.height / sharp) };
  }

  // The pictures for a map `k` times as large as in the file: one of all, and one of what is seen close up at first
  fit(k        , ratio        , near) {
    if (this.k === k) return;
    this.k = k;
    this.sharp = k * ratio;
    this.paper = this.sheet(this.area ?? [this.left, this.right, this.top, 960], this.sharp);
    this.close = this.sheet(near, k * Math.min(1.5, ratio) * CLOSE * 1.7);
    this.sign = this.carve(this.sharp * 2);
  }

  // The landmark in a picture of its own, with so many pixels per unit
  carve(fine) {
    const [draw, size] = this.mark;
    const side = 170 * size;
    const sign = Object.assign(document.createElement('canvas'), { width: Math.ceil(side * 2 * fine), height: Math.ceil(side * 2.2 * fine) });
    const c = sign.getContext('2d');
    c.setTransform(size * fine, 0, 0, size * fine, sign.width / 2, side * 2 * fine);
    paint(c, draw());
    return sign;
  }

  // The finished map at rest, `s` pixels per unit, with its corner [0, 0] at `x`, `y`. While it `moves`, from the picture made
  // before, else sharp.
  still(w, h, [s, x, y], moves) {
    const { c, canvas, at } = this;
    const ratio = Math.min(3, devicePixelRatio || 1);
    if (!moves || !this.paper) {
      [canvas.width, canvas.height] = [Math.round(w * ratio), Math.round(h * ratio)];
      this.first = 0;
      for (const e of this.list) e.grown = e.long;
      if (!this.whole) {
        this.whole = [null, new Path2D(), new Path2D(), new Path2D()];
        for (const e of this.list) trace(this.whole[e.rank], e, 0, e.long);
      }
    }
    const fine = canvas.width / w;
    c.setTransform(fine * s, 0, 0, fine * s, fine * x, fine * y);
    if (moves && this.paper) {
      c.fillStyle = GROUND;
      c.fillRect(-1500, -1500, 3500, 4000);
      this.paper.show(c);
    } else {
      this.land(c);
      c.lineCap = c.lineJoin = 'round';
      for (const look of CALM) for (const rank of [2, 3]) this.stroke(c, rank, this.whole[rank], look);
    }
    const sign = moves && this.sign ? this.sign : this.carve(fine);
    const size = (this.mark[1] * 340) / sign.width; // units per pixel
    c.setTransform(fine, 0, 0, fine, 0, 0);
    const k = Math.max(s, 0.6);
    c.drawImage(sign, x + at[0] * s - (sign.width * size * k) / 2, y + at[1] * s - sign.height * size * k * FOOT, sign.width * size * k, sign.height * size * k);
  }

  land(c) {
    c.fillStyle = GROUND;
    c.fillRect(-1500, -1500, 3500, 4000);
    c.fillStyle = DAY.park;
    c.fill(this.parks, 'evenodd');
    c.fillStyle = DAY.water;
    c.fill(this.water, 'evenodd');
  }

  stroke(c, rank        , path, look = STREET) {
    [c.strokeStyle, c.lineWidth] = look[rank];
    c.stroke(path);
  }

  // Let the streets grow up to `reach`. Returns the ends that still move, as [street, from, to].
  grow(reach        , close) {
    const { list, done } = this;
    const fresh = [null, new Path2D(), new Path2D(), new Path2D()];
    const some = [];
    const ends = [];
    let open = true;
    for (let i = this.first; i < list.length && list[i].from <= reach; i++) {
      const e = list[i];
      if (e.grown < e.long) {
        const to = Math.min(e.long, (reach - e.from) * PACE[e.rank]);
        trace(fresh[e.rank], e, e.grown, to);
        some[e.rank] = true;
        e.grown = to;
        if (to < e.long) { ends.push(e); open = false; }
      }
      if (open) this.first = i + 1;
    }
    for (const rank of [1, 2, 3]) {
      if (!some[rank]) continue;
      this.stroke(this.paper.pen, rank, fresh[rank]);
      if (close) this.stroke(this.close.pen, rank, fresh[rank]);
      done[rank].addPath(fresh[rank]);
    }
    return ends;
  }

  // `t`: seconds since it began. `w`, `h`: the screen. `left`, `up`: where the finished map lies.
  draw(t, w, h, k        , left, up) {
    const { c, canvas, at } = this;
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) [canvas.width, canvas.height] = [Math.round(w * ratio), Math.round(h * ratio)];
    // The landmark goes from the middle of the screen to its place on the map.
    const place = (z        ) => {
      const move = 1 - (z - 1) / (NEAR - 1);
      return [w / 2 + (left + at[0] * k - w / 2) * move, h / 2 + (at[1] * k - up - h / 2) * move, k * z];
    };
    if (this.k !== k) {
      const seen = [CLOSE, 3, NEAR].map(place);
      const edge = (more, less, i        , size        ) => at[i] + less(...seen.map((v) => (size - v[i]) / v[2])) + more;
      this.fit(k, ratio, [edge(-2, Math.min, 0, 0), edge(2, Math.max, 0, w), edge(-2, Math.min, 1, 0), edge(2, Math.max, 1, h)]);
    }
    const e = soft(part(t, -0.4, LONG - 0.3)) * 0.55 + (1 - (1 - part(t, -0.4, LONG - 0.3)) ** 2) * 0.45;
    const e0 = soft(part(0, -0.4, LONG - 0.3)) * 0.55 + (1 - (1 - part(0, -0.4, LONG - 0.3)) ** 2) * 0.45;
    const out = part(e, e0, 1);
    const z = NEAR ** (1 - out);
    const [x, y, s] = place(z);
    const span = part(t, 0, LONG - 0.35);
    const ends = this.grow(t >= LONG ? 1e9 : this.reach * 1.03 * (0.16 * span + 0.84 * span ** 1.9), z > CLOSE);

    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 30;
    const wave = far * soft(part(t, 0, 1.35)) ** 1.2;
    this.full = wave >= far - 1;
    c.save();
    if (!this.full) {
      c.beginPath();
      c.arc(x, y, wave, 0, 7);
      c.clip();
    }
    c.translate(x - at[0] * s, y - at[1] * s);
    c.scale(s, s);
    if (z <= CLOSE) {
      c.fillStyle = GROUND;
      c.fillRect(-1500, -1500, 3500, 4000);
    } else c.lineCap = c.lineJoin = 'round';
    (z > CLOSE ? this.close : this.paper).show(c);
    // The growing ends are white, all of their shade lies below.
    if (ends.length) {
      const some = ends.length > 260 ? ends.filter((o) => o.rank > 1) : ends;
      const tails        = [new Path2D(), new Path2D(), new Path2D()];
      for (const o of some) trace(tails[o.rank - 1], o, Math.max(0, o.grown - TRAIL / s), o.grown);
      const thin = 0.7 + 0.3 * part(z, 1, 3);
      for (const [colour, more] of [[SHADE, 4], [WHITE, 0]]         ) {
        c.strokeStyle = colour;
        tails.forEach((path, i) => {
          c.lineWidth = (Math.max(4 * thin, STREET[i + 1][1] * s * 1.15) + more * thin) / s;
          c.stroke(path);
        });
      }
    }
    c.restore();
    if (!this.full && wave > 1) {
      for (const [wide, colour, alpha] of [[34, SHADE, 0.5], [20, SHADE, 0.8], [9, WHITE, 1]]) {
        c.globalAlpha = alpha;
        c.strokeStyle = colour;
        c.lineWidth = wide;
        c.beginPath();
        c.arc(x, y, wave, 0, 7);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    const tall = spring(part(t, 0.12, 0.75));
    if (tall > 0) {
      const size = (k / this.sharp / 2) * (1 + 1.5 * (1 - out));
      const [a, b] = [this.sign.width * size, this.sign.height * size];
      c.drawImage(this.sign, x - a / 2, y - b * FOOT * tall, a, b * tall);
    }
  }
}

// The part of a street between so many units from its beginning
function trace(path, { pts, far }, from        , to        ) {
  if (to <= from) return;
  const place = (d, i        ) => {
    const q = (d - far[i - 1]) / (far[i] - far[i - 1] || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q];
  };
  let i = 1;
  while (i < far.length - 1 && far[i] <= from) i++;
  path.moveTo(...place(from, i));
  for (; i < far.length - 1 && far[i] < to; i++) path.lineTo(...pts[i]);
  path.lineTo(...place(to, i));
}
