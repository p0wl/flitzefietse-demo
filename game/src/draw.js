// Puts the drawings of src/art.ts, which are SVG in strings, onto a canvas, and has the shapes that all signs share.
                                      

export const HEAD = "'Big Shoulders', Impact, 'Arial Narrow', sans-serif"; // big words and numbers, weight 900
export const BODY = "Barlow, 'Helvetica Neue', Arial, sans-serif"; // everything else, weight 500 or 700

const parsed = new Map          (); // drawing -> its steps, as the same drawings come again and again
const attribute = (tag, name        ) => tag.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];

function steps(svg) {
  const list = [];
  const cuts = new Map          ();
  let cut = null; // the clip path being read
  for (const [, close, name, rest, words] of svg.matchAll(/<(\/?)(\w+)([^>]*)>([^<]*)/g)) {
    if (name === 'clipPath') cut = close ? null : attribute(rest, 'id');
    else if (name === 'path') {
      const path = new Path2D(attribute(rest, 'd'));
      if (cut) cuts.set(cut, path);
      else list.push({ path, fill: attribute(rest, 'fill'), stroke: attribute(rest, 'stroke'), width: Number(attribute(rest, 'stroke-width')) });
    } else if (name === 'g') {
      if (close) list.push({ up: true });
      else {
        const [x, y, k] = (attribute(rest, 'transform')?.match(/-?[\d.]+/g) ?? [0, 0, 1]).map(Number);
        list.push({ x, y, k, clip: cuts.get(attribute(rest, 'clip-path')?.slice(5, -1)) });
      }
    } else if (name === 'text' && !close) list.push({ words, x: Number(attribute(rest, 'x')), y: Number(attribute(rest, 'y')), size: Number(attribute(rest, 'font-size')), fill: attribute(rest, 'fill') });
  }
  return list;
}

// `keep` remembers how to draw it. Leave it out for what changes with every size.
export function paint(c     , svg, keep = false) {
  const list = parsed.get(svg) ?? steps(svg);
  if (keep) parsed.set(svg, list);
  c.lineJoin = 'miter';
  c.lineCap = 'butt';
  for (const s of list) {
    if (s.up) c.restore();
    else if (s.path) {
      if (s.fill !== 'none') { c.fillStyle = s.fill; c.fill(s.path); }
      if (s.stroke) { c.strokeStyle = s.stroke; c.lineWidth = s.width; c.stroke(s.path); }
    } else if (s.words !== undefined) {
      c.font = `900 ${s.size}px ${HEAD}`;
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.fillStyle = s.fill;
      c.fillText(s.words, s.x, s.y);
    } else {
      c.save();
      c.translate(s.x, s.y);
      c.scale(s.k, s.k);
      if (s.clip) c.clip(s.clip);
    }
  }
}

// The outline of a sign: a leaning box
export function slant(c     , x        , y        , w, h, lean = h * 0.22) {
  c.beginPath();
  c.moveTo(x + lean, y);
  c.lineTo(x + w + lean, y);
  c.lineTo(x + w - lean, y + h);
  c.lineTo(x - lean, y + h);
  c.closePath();
}

// The outline of a card: a box without two of its corners
export function card(c     , x        , y        , w, h, cut) {
  c.beginPath();
  c.moveTo(x + cut, y);
  c.lineTo(x + w, y);
  c.lineTo(x + w, y + h - cut);
  c.lineTo(x + w - cut, y + h);
  c.lineTo(x, y + h);
  c.lineTo(x, y + cut);
  c.closePath();
}
