// Draws the logo into a picture. It is kept as SVG (tools/logo.ts), and drawn piece by piece, so that no picture has to wait for it.
                                      

const PIECE = /<(\/?)(g|path|circle)\b([^>]*)>/g;

// `high` is its height. Returns how wide it is
export function drawLogo(c     , svg        , x        , y        , high        ) {
  const [wide, tall] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) .slice(1).map(Number);
  c.save();
  c.translate(x, y);
  c.scale(high / tall, high / tall);
  for (const [, close, tag, rest] of svg.matchAll(PIECE)) {
    const has = Object.fromEntries([...rest.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]));
    if (close) c.restore();
    else if (tag === 'g') {
      c.save();
      for (const [, how, by] of (has.transform ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
        const [a, b] = by.split(/[\s,]+/).map(Number);
        if (how === 'translate') c.translate(a, b ?? 0);
        else if (how === 'rotate') c.rotate((a * Math.PI) / 180);
        else if (how === 'scale') c.scale(a, b ?? a);
      }
    } else {
      const path = new Path2D(has.d);
      if (tag === 'circle') path.arc(Number(has.cx ?? 0), Number(has.cy ?? 0), Number(has.r), 0, 7);
      if (has.fill !== 'none') { c.fillStyle = has.fill; c.fill(path); }
      if (has.stroke) {
        [c.strokeStyle, c.lineWidth, c.lineCap, c.miterLimit] = [has.stroke, Number(has['stroke-width']), 'butt', 4];
        c.lineJoin = (has['stroke-linejoin'] ?? 'miter')                  ;
        c.stroke(path);
      }
    }
  }
  c.restore();
  return (wide * high) / tall;
}
