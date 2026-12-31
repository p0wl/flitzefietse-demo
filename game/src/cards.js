// Which three cards come after a ride: two facts about cycling in the city, and between them how to get a bike there.
const FACTS = 2;

// `seen` are the ids of the cards the player looked at, the latest last. New ones come first, then those seen longest ago.
// The services are always the second card: one tap away, and never the first or the last word.
export function deal({ cards, services }, seen = [], random = Math.random) {
  const age = (id        ) => seen.indexOf(id); // -1 for new ones
  const [first, ...rest] = cards.map((card) => [age(card.id), random(), card]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([, , card]) => card).slice(0, FACTS);
  return [first, { id: 'services', ...services }, ...rest];
}
