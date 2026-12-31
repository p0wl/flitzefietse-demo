// The colours of the ride, from src/art.ts. The names on the left are the ones the scenes use.
import { BLUE, GREEN, INK, ORANGE, PINK, RED, SKY, STEEL, WHITE, YELLOW } from '../art.js';
import { DAY } from '../scenery.js';

const colours = { ink: INK, road: INK, pave: STEEL, film: WHITE, route: '#8F5BFF', white: '#F7F9FC', pale: WHITE, yellow: YELLOW, gold: '#F4B400', red: RED, brick: '#E93A20', blue: BLUE, water: DAY.water, park: DAY.park, pink: PINK, green: GREEN, leaf: GREEN, copper: '#00B884', orange: ORANGE, glass: SKY, roof: BLUE, tower: BLUE, net: '#AEB8FF', accent: YELLOW, ground: DAY.ground };
// `pattern` is how the light falls in the sky: 0 rays, 1 stripes, 2 diamonds, 3 zigzag
const theme = (sky, rayA, rayB, pattern) => ({ ink: INK, night: '#17163A', sky, rayA, rayB, sun: sky, inkB: BLUE, pattern, colours });
export const THEMES = { berlin: theme(BLUE, PINK, RED, 0), hamburg: theme(YELLOW, WHITE, ORANGE, 1), paris: theme(PINK, '#FF9CCB', '#FFD0E6', 2), amsterdam: theme(GREEN, YELLOW, '#7FE6C5', 3) };
