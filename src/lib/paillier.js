/* global BigInt */
// A small, real Paillier cryptosystem for the AGNIYA demo. The key is 256 bits so it
// runs instantly in a browser tab; that is far too short to be secure.
const ONE = BigInt(1);
const ZERO = BigInt(0);
const TWO = BigInt(2);

const randomBits = (bits) => {
  const bytes = crypto.getRandomValues(new Uint8Array(bits / 8));
  let x = ZERO;
  bytes.forEach((b) => { x = x * BigInt(256) + BigInt(b); });
  return x;
};

const modPow = (base, exp, mod) => {
  let r = ONE;
  let b = base % mod;
  let e = exp;
  while (e > ZERO) {
    if (e % TWO === ONE) r = (r * b) % mod;
    b = (b * b) % mod;
    e /= TWO;
  }
  return r;
};

const modInverse = (a, m) => {
  let [r0, r1, s0, s1] = [a % m, m, ONE, ZERO];
  while (r1 > ZERO) {
    const q = r0 / r1;
    [r0, r1] = [r1, r0 - q * r1];
    [s0, s1] = [s1, s0 - q * s1];
  }
  return ((s0 % m) + m) % m;
};

const SMALL = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47].map(BigInt);

const isPrime = (n) => {
  if (SMALL.some((p) => n % p === ZERO)) return false;
  let d = n - ONE;
  let s = 0;
  while (d % TWO === ZERO) { d /= TWO; s += 1; }
  for (let i = 0; i < 20; i++) {
    let x = modPow((randomBits(120) % (n - BigInt(3))) + TWO, d, n);
    if (x === ONE || x === n - ONE) continue;
    let composite = true;
    for (let j = 1; j < s; j++) {
      x = (x * x) % n;
      if (x === n - ONE) { composite = false; break; }
    }
    if (composite) return false;
  }
  return true;
};

const HIGH = BigInt(`0xc${'0'.repeat(31)}`); // forces two top bits, so n is a full 256 bits

const prime = () => {
  for (;;) {
    const c = randomBits(128) | HIGH | ONE;
    if (isPrime(c)) return c;
  }
};

export function createKeys() {
  const p = prime();
  let q = prime();
  while (q === p) q = prime();
  const n = p * q;
  const n2 = n * n;
  const lambda = (p - ONE) * (q - ONE);
  const mu = modInverse(lambda, n);
  return {
    encrypt: (m) => ((ONE + BigInt(m) * n) * modPow(randomBits(248), n, n2)) % n2,
    // Multiplying ciphertexts adds the numbers inside them. No key needed.
    add: (ciphers) => ciphers.reduce((a, c) => (a * c) % n2, ONE),
    decrypt: (c) => Number((((modPow(c, lambda, n2) - ONE) / n) * mu) % n),
  };
}
