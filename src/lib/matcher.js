// Campus Lost & Found's match score (src/actions/matching.ts), ported as it is. Both items are in the same category.
const STOP = new Set(['the', 'a', 'an', 'is', 'was', 'it', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'and', 'or', 'my', 'i', 'me', 'this', 'that',
  'have', 'has', 'had', 'been', 'lost', 'found', 'near', 'around', 'please', 'help', 'looking', 'left', 'color', 'colour']);
const keywords = (text) => text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
const shared = (a, b) => a.filter((w) => b.includes(w)).length;

export const NEEDED = 50;

export function score(lost, found, days) {
  const a = keywords(lost.text);
  const b = keywords(found.text);
  const parts = {
    category: 40,
    words: Math.round((shared(a, b) / Math.max(a.length, b.length, 1)) * 40),
    date: days <= 1 ? 20 : days <= 3 ? 15 : days <= 7 ? 10 : days <= 14 ? 5 : 0,
    place: Math.min(shared(keywords(lost.place), keywords(found.place)) * 5, 10),
  };
  return { parts, total: parts.category + parts.words + parts.date + parts.place };
}
