// The map of each city, loaded when somebody is about to ride there. The release for the server has another version of this
// file, with smaller maps that can be dropped from memory.
export const FILES = {
  hamburg: () => import('./cities/hamburg.js').then((file) => file.default),
  berlin: () => import('./cities/berlin.js').then((file) => file.default),
  paris: () => import('./cities/paris.js').then((file) => file.default),
  amsterdam: () => import('./cities/amsterdam.js').then((file) => file.default),
  harbour: () => import('./cities/harbour.js').then((file) => file.default), // one more for later levels (src/levels.ts)
};
