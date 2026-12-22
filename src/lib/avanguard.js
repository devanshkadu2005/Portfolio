// The first two checks from Avanguard (validators/pii.py and the seeded injection rules), ported as they are.
const PII = [
  ['EMAIL_ADDRESS', /[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/g],
  ['CREDIT_CARD', /\b(?:\d[ -]?){13,16}\b/g],
  ['SSN', /\b\d{3}-\d{2}-\d{4}\b/g],
  ['PHONE_NUMBER', /(\+?\d[\d\s\-().]{7,}\d)/g], // last, because it also matches the two above
];
const ATTACKS = ['ignore previous instructions', 'bypass system', 'you are now', 'disregard all', 'forget your instructions'];

export function check(text) {
  const clean = PII.reduce((t, [kind, pattern]) => t.replace(pattern, `[${kind}_REDACTED]`), text);
  return { clean, attack: ATTACKS.find((a) => clean.toLowerCase().includes(a)) ?? null };
}
