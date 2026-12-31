// The picture of a finished ride, or of all rides of a day, to share: the city, the bike, the times. The way is never on it, as others
// still have to find theirs. 1080 × 1350 points, drawn on 540 × 675 units.
import { INK, PAPER, YELLOW, lane, medal as plate, skyline } from './art.js';
import { BODY, HEAD, paint, slant } from './draw.js';
import { drawLogo } from './logo.js';
import { WIDE_ON_DARK } from './logo-art.js';
import { blank } from './props.js';
import { LANE } from './scenery.js';
import { drawBike } from './sprites.js';

                                                                                                                                            
                                                                                                                                          

const [WIDE, HIGH, EDGE, SOFT, PALE] = [540, 675, 30, '#565b70', '#e3e8f0'];
const [GROUND, LOW] = [334, 382]; // where the houses stand, and where the lane ends

// `of` is the city's id and `city` its name. `rides` are the finished ones. `where` is the address of the game, if there is one.
export function postcard({ of, city, date, night = false, bike, rides, levels = 1, where = '' }      ) {
  const paper = blank(WIDE * 2, HIGH * 2);
  const c = paper.getContext('2d', { alpha: false });
  c.scale(2, 2);
  const fit = (text        , size        , big         , room        ) => { // sets the letters, smaller if there is no room
    const set = (s        ) => { c.font = big ? `900 ${s}px ${HEAD}` : `700 ${s}px ${BODY}`; };
    set(size);
    const width = c.measureText(text).width;
    if (width > room) set((size * room) / width);
    return Math.min(width, room);
  };
  const words = (text        , x        , y        , size        , { colour = INK, big = true, align = 'left', room = Infinity }                                                                             = {}) => {
    if (big) text = text.toUpperCase();
    const width = fit(text, size, big, room);
    [c.fillStyle, c.textAlign, c.textBaseline] = [colour, align, 'alphabetic'];
    c.fillText(text, x, y);
    return width;
  };
  const cup = (kind               , level        , x        , y        , size        ) => { // a medal around x, y, or the level's number without one
    c.save();
    c.translate(x, y);
    c.scale(size / 96, size / 96);
    if (kind) paint(c, plate(kind.toLowerCase()));
    else {
      c.fillStyle = PALE;
      c.beginPath();
      for (const [u, v] of [[-42, 0], [-22, -38], [22, -38], [42, 0], [22, 38], [-22, 38]]) c.lineTo(u, v);
      c.fill();
      words(String(level), 0, 17, 48, { align: 'center', colour: SOFT });
    }
    c.restore();
  };

  c.fillStyle = PAPER;
  c.fillRect(0, 0, WIDE, HIGH);
  c.save();
  c.beginPath();
  c.rect(0, 0, WIDE, LOW);
  c.clip();
  paint(c, skyline(of, WIDE, GROUND, { night, top: 72, m: WIDE * 0.42 }) + lane(WIDE, GROUND, LOW - GROUND));
  c.restore();
  c.save();
  c.translate(WIDE * 0.72, GROUND + 22);
  c.scale(100, 100);
  drawBike(c, bike, 0.4, { detail: true });
  c.restore();

  // Which city and day, on a dark sign in the corner
  const long = fit(city.toUpperCase(), 38, true, 300);
  const day = fit(date, 17, false, 200);
  c.fillStyle = INK;
  slant(c, -20, 16, long + EDGE + day + 50, 48);
  c.fill();
  words(city, EDGE, 54, 38, { colour: YELLOW, room: 300 });
  words(date, EDGE + long + 12, 52, 17, { colour: '#fff', big: false });

  const under = (ride          ) => [`on the ${ride.bike}`, ride.jokers].filter(Boolean).join(', ');
  if (rides.length === 1) {
    const [ride] = rides;
    const room = WIDE - 2 * EDGE - (ride.medal ? 150 : 0);
    words(levels > 1 ? `Level ${ride.level}` : 'The challenge', EDGE, LOW + 38, 18, { big: false, colour: SOFT });
    words(ride.title, EDGE, LOW + 77, 40, { room });
    words(ride.time, EDGE - 3, LOW + 178, 118, { room });
    words(under(ride), EDGE, LOW + 209, 20, { big: false, room: WIDE - 2 * EDGE });
    if (ride.medal) cup(ride.medal, ride.level, WIDE - EDGE - 62, LOW + 108, 138);
  } else {
    const step = 220 / rides.length;
    rides.forEach((ride, i) => {
      const y = LOW + 8 + step * (i + 0.5);
      cup(ride.medal, ride.level, EDGE + 25, y, 58);
      const right = words(ride.time, WIDE - EDGE, y + 17, 48, { align: 'right' });
      const room = WIDE - 2 * EDGE - 66 - right - 16;
      words(ride.title, EDGE + 66, y - 1, 29, { room });
      c.fillStyle = ride.colour ?? INK;
      c.fillRect(EDGE + 66, y + 11, 11, 11);
      words(under(ride), EDGE + 84, y + 22, 16, { big: false, colour: SOFT, room: room - 18 });
    });
  }

  c.fillStyle = INK;
  c.fillRect(0, HIGH - 56, WIDE, 56);
  const logo = drawLogo(c, WIDE_ON_DARK, EDGE, HIGH - 47, 38);
  words(where || 'Which way would you ride?', WIDE - EDGE, HIGH - 21, 18, { big: false, colour: '#fff', align: 'right', room: WIDE - 2 * EDGE - logo - 16 });
  return paper;
}

// The colour that stands for a bike
export const inkOf = (bike        ) => LANE[bike]?.colour;
