// Talks to the page around the game on the website, which knows the player, the day and the ranking.
// The messages are written down in talk.ts.
import { VERSION, WEBSITE } from './stored.js';
                                                                      

function framed() {
  try { return parent !== window && parent.location.origin === location.origin; } catch { return false; }
}
export const online = WEBSITE && framed();
// Which code this is, for error reports: the commit of the game and, on the website, that of the page around it
export const VERSIONS = `Game ${VERSION || 'not built'}${online ? `, website ${parent.document.documentElement.dataset.version ?? 'unknown'}` : ''}`;

export function tell(message                   ) {
  if (online) parent.postMessage(message, location.origin);
}

// `on` has a function for each type of message.
export function listen(on                   ) {
  if (!online) return;
  addEventListener('message', ({ source, origin, data }) => {
    if (source === parent && origin === location.origin && Object.hasOwn(on, data?.type)) on[data.type](data);
  });
}
