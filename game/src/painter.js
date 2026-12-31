// The worker that paints the tiles of the map, so that the game never has to wait for them
import { City, load } from './city.js';
import { painterFor } from './night.js';
import { blank } from './props.js';
import { Town } from './town.js';

const towns = new Map          (); // of each map, as promises
const painters = new Map          ();

function town(id        ) {
  if (!towns.has(id)) towns.set(id, open(id));
  return towns.get(id);
}

async function open(id        ) {
  for (;;) {
    try {
      await load(id);
      break;
    } catch { await new Promise((go) => { setTimeout(go, 3000); }); } // offline for a moment
  }
  const made = new Town(new City(id, 0, null, true));
  made.real.changed = (version) => postMessage({ id, version }); // houses have arrived
  if (made.real.version) made.real.changed(made.real.version);
  return made;
}

onmessage = async ({ data: { id, look, job, s, x, y, size, ratio, land, near } }) => {
  const at = await town(id);
  if (job === undefined) { // get the houses around a spot before they are needed
    await at.real.ready;
    return void at.real.have(...near);
  }
  const key = `${id} ${look}`;
  if (!painters.has(key)) painters.set(key, painterFor(at, look));
  const paper = blank(Math.round(size * ratio), Math.round(size * ratio));
  // Painted by the processor: the graphics chip stays free for the page.
  const { version } = at.real;
  const steps = painters.get(key).paint(paper.getContext('2d', { willReadFrequently: true, alpha: false }), s, x, y, size, ratio, land);
  let step;
  do step = steps.next(); while (!step.done);
  const image = (paper                   ).transferToImageBitmap();
  postMessage({ job, version, missing: step.value, image }, [image]       );
};

postMessage({ ready: true });
