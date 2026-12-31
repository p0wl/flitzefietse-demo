// An empty canvas, also in a worker
export function blank(w, h) {
  if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
  return Object.assign(document.createElement('canvas'), { width: w, height: h });
}

export const canvas = (w, h, paint) => { const v = blank(w, h); paint(v.getContext('2d')); return v; };
