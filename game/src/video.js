// Makes an MP4 of a film (src/film.ts) on the device and hands it over. Phones encode H.264 in hardware, so it takes a few
// seconds. MP4, because chats play it in place.
import { blank } from './props.js';

export const [WIDE, HIGH] = [720, 1280];
const RATE = 30; // pictures a second
const CODECS = ['avc1.42E01F', 'avc1.42001F', 'avc1.4D401F', 'avc1.64001F'];
const settings = (codec)      => ({ codec, width: WIDE, height: HIGH, bitrate: 2_500_000, framerate: RATE, avc: { format: 'avc' } });

// The codec this browser can make videos with, or null
let known;
function able() {
  known ??= (async () => {
    if (!globalThis.VideoEncoder || !globalThis.VideoFrame) return null;
    for (const codec of CODECS) {
      try { if ((await VideoEncoder.isConfigSupported(settings(codec))).supported) return codec; } catch { /* the next one */ }
    }
    return null;
  })();
  return known;
}

const breather = (ms = 0) => new Promise((then) => { setTimeout(then, ms); });

// `film` has to be made for half the size. `progress` hears from 0 to 1, and `stop` ends it early with nothing.
export async function record(film, progress                          = () => {}, stop = () => false) {
  const codec = await able();
  if (!codec) throw new Error('no video encoder');
  while (!film.ready()) {
    if (stop()) return film.close();
    await breather(16);
  }
  const paper = blank(WIDE, HIGH);
  const c = paper.getContext('2d', { alpha: false });
  c.setTransform(WIDE / film.w, 0, 0, HIGH / film.h, 0, 0);
  const chunks = [];
  let [about, failed] = [null, null];
  const encoder = new VideoEncoder({
    output(chunk, more) {
      about ??= more?.decoderConfig?.description ?? null;
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      chunks.push({ data, key: chunk.type === 'key' });
    },
    error(e) { failed = e; },
  });
  try {
    encoder.configure(settings(codec));
    const count = Math.ceil(film.long * RATE);
    for (let i = 0; i < count; i++) {
      if (stop()) return null;
      film.draw(c, i / RATE);
      const frame = new VideoFrame(paper, { timestamp: Math.round((i * 1e6) / RATE), duration: Math.round(1e6 / RATE) });
      encoder.encode(frame, { keyFrame: i % (RATE * 4) === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 4 && !failed) await breather(2);
      if (failed) throw failed;
      if (i % 5 === 0) {
        progress(i / count);
        await breather(); // the screen stays alive
      }
    }
    await encoder.flush();
    if (failed) throw failed;
  } finally {
    if (encoder.state !== 'closed') encoder.close();
    film.close();
  }
  if (!about || !chunks.length) throw new Error('the encoder gave nothing');
  progress(1);
  return new Blob([mp4(chunks, new Uint8Array(ArrayBuffer.isView(about) ? about.buffer.slice(about.byteOffset, about.byteOffset + about.byteLength) : about))], { type: 'video/mp4' });
}

// A plain MP4 file with one track: every picture lasts as long, and all come in the order they are shown.
export function mp4(chunks, avcC) {
  const bytes = (n        , size        ) => Array.from({ length: size }, (_, i) => Math.floor(n / 256 ** (size - 1 - i)) % 256);
  const [u16, u32] = [(n) => bytes(n, 2), (n) => bytes(n, 4)];
  const word = (s) => [...s].map((l) => l.charCodeAt(0));
  const join = (parts) => {
    const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
    let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  };
  const box = (name        , ...parts) => join([u32(parts.reduce((sum, p) => sum + p.length, 8)), word(name), ...parts]);
  const none = (n        ) => new Array(n).fill(0);
  const matrix = [...u32(65536), ...none(12), ...u32(65536), ...none(12), ...u32(0x40000000)];
  const [scale, each] = [RATE * 512, 512];
  const long = chunks.length * each;
  const ms = Math.round((long / scale) * 1000);
  const head = box('ftyp', word('isom'), u32(512), word('isomiso2avc1mp41'));
  const keys = chunks.flatMap((k, i) => (k.key ? [i + 1] : []));
  const moov = (offset) => box('moov',
    box('mvhd', none(12), u32(1000), u32(ms), u32(65536), u16(256), none(10), matrix, none(24), u32(2)),
    box('trak',
      box('tkhd', u32(3), none(8), u32(1), none(4), u32(ms), none(16), matrix, u32(WIDE * 65536), u32(HIGH * 65536)),
      box('mdia',
        box('mdhd', none(12), u32(scale), u32(long), u16(0x55c4), none(2)),
        box('hdlr', none(8), word('vide'), none(12), word('Flitzefietse'), [0]),
        box('minf',
          box('vmhd', u32(1), none(8)),
          box('dinf', box('dref', none(4), u32(1), box('url ', u32(1)))),
          box('stbl',
            box('stsd', none(4), u32(1), box('avc1', none(6), u16(1), none(16), u16(WIDE), u16(HIGH), u32(0x480000), u32(0x480000), none(4), u16(1), none(32), u16(24), u16(0xffff), box('avcC', avcC))),
            box('stts', none(4), u32(1), u32(chunks.length), u32(each)),
            box('stss', none(4), u32(keys.length), keys.flatMap(u32)),
            box('stsc', none(4), u32(1), u32(1), u32(chunks.length), u32(1)),
            box('stsz', none(8), u32(chunks.length), chunks.flatMap((k) => u32(k.data.length))),
            box('stco', none(4), u32(1), u32(offset)))))));
  const index = moov(head.length + moov(0).length + 8);
  return join([head, index, u32(chunks.reduce((sum, k) => sum + k.data.length, 8)), word('mdat'), ...chunks.map((k) => k.data)]);
}

// Whether a file can go to the share menu. A frame around the game may forbid it.
export function shares(file) {
  const policy = (document       ).permissionsPolicy ?? (document       ).featurePolicy;
  if (policy?.allowsFeature && !policy.allowsFeature('web-share')) return false;
  return Boolean(navigator.canShare?.({ files: [file] }));
}

// Artifacts on claude.ai save files this way.
let asked;
const saver = () => (asked ??= Promise.resolve(globalThis.claude?.use?.('downloads')).catch(() => null));

// Can a video be made here, and go anywhere?
export async function possible() {
  if (!(await able())) return false;
  return !globalThis.claude?.use || shares(new File(['x'], 'x.mp4', { type: 'video/mp4' })) || Boolean(await saver());
}

// Hand the video, or a picture, over: to the phone's share menu, or else as a file. Returns 'shared', 'saved', 'declined', or 'tap' if
// the browser wants another tap first, because making it took too long.
export async function deliver(blob, name        , words        ) {
  const file = new File([blob], name, { type: blob.type || 'video/mp4' });
  if (shares(file)) {
    if (navigator.userActivation && !navigator.userActivation.isActive) return 'tap';
    try {
      await navigator.share({ files: [file], text: words });
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'declined';
    } // the frame around the game refuses it
  }
  const downloads = await saver();
  if (downloads) {
    try {
      await downloads.save({ filename: name, data: blob });
      return 'saved';
    } catch (error) {
      if (error.code === 'declined') return 'declined';
      throw error;
    }
  }
  if (globalThis.claude?.use) throw new Error('no way to save'); // its frame blocks plain downloads
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  return 'saved';
}
