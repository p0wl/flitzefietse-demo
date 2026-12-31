// Keeps the screen on while the player only watches.
// Browsers have a wake lock for that, but a page inside another one, as the published game is, may not be allowed to use it.
// There a tiny video helps, as phones stay on while one plays. It shows an empty canvas, so nothing has to load.

let wanted = false;
let lock = null; // the wake lock, while there is one
let refused = !globalThis.navigator?.wakeLock;
let video = null;

export function awake(on) {
  if (on === wanted) return;
  wanted = on;
  hold();
}

async function hold() {
  if (!wanted) {
    video?.pause();
    lock?.release().catch(() => {});
    lock = null;
    return;
  }
  if (refused) return film();
  try {
    const got = await navigator.wakeLock.request('screen');
    if (wanted && !lock) lock = got;
    else got.release().catch(() => {});
  } catch {
    if (document.hidden) return; // it is asked for again when the page is back
    refused = true;
    if (wanted) film();
  }
}

function film() {
  if (!video) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 16, height: 16 });
    if (!canvas.captureStream) return;
    const c = canvas.getContext('2d');
    video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: canvas.captureStream(1) });
    video.id = 'awake';
    video.setAttribute('aria-hidden', 'true');
    document.body.append(video);
    // The canvas gives a picture only when something is drawn.
    const draw = () => { if (wanted) c.fillRect(0, 0, 16, 16); };
    draw();
    setInterval(draw, 1000);
  }
  video.play().catch(() => {});
}

// A page that was out of sight has lost its lock.
globalThis.document?.addEventListener('visibilitychange', () => {
  if (document.hidden || !wanted) return;
  lock = null;
  hold();
});
