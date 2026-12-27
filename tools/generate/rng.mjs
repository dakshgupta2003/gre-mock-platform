/**
 * Seeded pseudo-random number generator and numeric helpers.
 *
 * Every generated test is reproducible from its seed, which matters for two
 * reasons: a bug in a template can be reproduced exactly, and a score report
 * can be regenerated without storing every rendered question.
 */

/** mulberry32: small, fast, good enough for item generation. Not cryptographic. */
export function makeRng(seed) {
  let a = typeof seed === 'string' ? hashString(seed) : (seed >>> 0);
  const rng = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.seed = seed;
  rng.int = (min, max) => min + Math.floor(rng() * (max - min + 1));
  rng.pick = (arr) => arr[rng.int(0, arr.length - 1)];
  rng.shuffle = (arr) => {
    const a2 = [...arr];
    for (let i = a2.length - 1; i > 0; i--) {
      const j = rng.int(0, i);
      [a2[i], a2[j]] = [a2[j], a2[i]];
    }
    return a2;
  };
  /** Pick n distinct values from an inclusive integer range. */
  rng.distinct = (n, min, max) => {
    const pool = [];
    for (let v = min; v <= max; v++) pool.push(v);
    return rng.shuffle(pool).slice(0, n);
  };
  rng.sign = () => (rng() < 0.5 ? -1 : 1);
  return rng;
}

function hashString(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);

export function isPrime(n) {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

export function divisors(n) {
  const out = [];
  for (let i = 1; i * i <= n; i++) {
    if (n % i === 0) { out.push(i); if (i !== n / i) out.push(n / i); }
  }
  return out.sort((a, b) => a - b);
}

export function factorial(n) {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export const nCr = (n, r) => factorial(n) / (factorial(r) * factorial(n - r));
export const nPr = (n, r) => factorial(n) / factorial(n - r);

/** Reduce a fraction to lowest terms, keeping the sign on the numerator. */
export function reduce(num, den) {
  const g = gcd(num, den) || 1;
  const s = den < 0 ? -1 : 1;
  return [(num / g) * s, Math.abs(den / g)];
}

export function fracHtml(num, den) {
  const [n, d] = reduce(num, den);
  return d === 1 ? `${n}` : `<sup>${n}</sup>&frasl;<sub>${d}</sub>`;
}

/** Round to a fixed number of places without floating-point display noise. */
export function round(x, places = 2) {
  const f = 10 ** places;
  return Math.round((x + Number.EPSILON) * f) / f;
}

/** Floating-point-safe equality for generated answers. */
export const approxEq = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));

/**
 * Algebraic rendering helpers. "1x" and "-1x" are not how a coefficient is
 * written, and a stem that shows them reads as machine output.
 */

/** Leading coefficient: 1 -> "", -1 -> "-", else the number. */
export function coef(c, varName = 'x') {
  const v = `<em>${varName}</em>`;
  if (c === 1) return v;
  if (c === -1) return `&minus;${v}`;
  return c < 0 ? `&minus;${Math.abs(c)}${v}` : `${c}${v}`;
}

/** A term joined onto an expression with its own sign: " + 5" or " &minus; 5". */
export function addend(c, suffix = '') {
  if (c === 0) return '';
  const body = Math.abs(c) === 1 && suffix ? suffix : `${Math.abs(c)}${suffix}`;
  return c < 0 ? ` &minus; ${body}` : ` + ${body}`;
}
