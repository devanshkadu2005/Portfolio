// Search on the server, as encrypted-drive does it (crates/drive-core/src/mitra.rs): entry n of a word is stored at an
// address only the key holder can work out. HMAC-SHA-256 stands in for BLAKE3, which browsers don't have.
export const FILES = [
  ['trip-plan.txt', 'Goa trip in March, book train tickets and hostel'],
  ['rent.txt', 'Rent invoice for October, paid by UPI'],
  ['exam-dates.txt', 'Physics exam on Monday, maths exam on Friday'],
  ['documents.txt', 'Passport number and renewal date'],
  ['packing.txt', 'Goa packing list: sunscreen, passport copy, charger'],
  ['laptop.txt', 'Laptop invoice and warranty until 2028'],
  ['physics.txt', 'Physics notes to read before the exam'],
  ['ideas.txt', 'App ideas for the college hackathon'],
  ['booking.txt', 'Goa hostel booking and invoice'],
  ['recipe.txt', 'Paneer recipe with less oil'],
  ['budget.txt', 'Monthly budget: rent, food, train tickets'],
  ['diary.txt', 'Private diary, please do not read'],
];
const STOP = new Set(['and', 'for', 'before', 'until', 'with', 'the', 'not']); // the ones that turn up here
export const wordsOf = (text) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

// One entry per file and word, numbered per word, in the order the server receives them.
const count = {};
export const ENTRIES = FILES.flatMap(([, text], file) => [...new Set(wordsOf(text))]
  .filter((w) => w.length >= 3 && !STOP.has(w))
  .map((word) => { count[word] = (count[word] ?? 0) + 1; return { file, word, n: count[word] }; }));

const hex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');

export async function createIndex() {
  const { subtle } = window.crypto;
  const key = await subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const address = async (word, n) => hex(await subtle.sign('HMAC', key, new TextEncoder().encode(`${word}\0${n}`)));
  const stored = await Promise.all(ENTRIES.map(({ word, n }) => address(word, n))); // all the server holds
  return {
    stored,
    // the client works out the addresses, the server looks them up without learning the word
    search: async (word) => {
      const asked = await Promise.all(Array.from({ length: count[word] ?? 0 }, (_, i) => address(word, i + 1)));
      return asked.map((a) => stored.indexOf(a));
    },
  };
}
