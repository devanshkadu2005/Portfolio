// Campus Lost & Found's match score (src/actions/matching.ts), ported as it is.
const STOP = new Set(['the', 'a', 'an', 'is', 'was', 'it', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'and', 'or', 'my', 'i', 'me', 'this', 'that',
  'have', 'has', 'had', 'been', 'lost', 'found', 'near', 'around', 'please', 'help', 'looking', 'left', 'color', 'colour']);
const keywords = (text) => text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

export const NEEDED = 50;

export function score(lost, found, days, category) {
  const skip = keywords(category); // words that only name the category prove nothing
  const details = (text) => new Set(keywords(text).filter((w) => !skip.includes(w)));
  const theirs = details(found.text);
  const places = keywords(found.place);
  const parts = {
    details: Math.min([...details(lost.text)].filter((w) => theirs.has(w)).length * 20, 60),
    date: days <= 1 ? 25 : days <= 3 ? 20 : days <= 7 ? 12 : days <= 14 ? 6 : 0,
    place: keywords(lost.place).some((w) => places.includes(w)) ? 15 : 0,
  };
  return { parts, total: parts.details + parts.date + parts.place };
}
