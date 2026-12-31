// Bits of paper that fly over the page
                                      

const COLOURS = ['#8f5bff', '#ff6db3', '#ffe019', '#00c78b', '#ff4326', '#2b3bff'];
const bits = [];

export function burst(x        , y        , count, force = 1) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (90 + Math.random() * 330) * force;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 220 * force, spin: Math.random() * 9, life: 0.7 + Math.random() * 1.4 * force, colour: COLOURS[i % COLOURS.length] });
  }
}

export function fly(c     , dt        ) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    if ((b.life -= dt) <= 0) {
      bits.splice(i, 1);
      continue;
    }
    b.vy += 520 * dt;
    b.vx *= 1 - dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.spin + b.life * 6);
    c.globalAlpha = Math.min(1, b.life * 3);
    c.fillStyle = b.colour;
    c.fillRect(-4, -2.5, 8, 5 * Math.abs(Math.cos(b.life * 9)) + 1);
    c.restore();
  }
}
