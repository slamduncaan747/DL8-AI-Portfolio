/**
 * Melody Diffuser's forward process, as in its training code: over 64 steps
 * with a linear beta schedule, each token is swapped for a uniformly random
 * one with probability 1 - prod(1 - beta).
 */
export const T = 64;
const VOCAB = 130;
const BETA_0 = 1e-4;
const BETA_T = 0.05;

/** Chance that a token has been randomised by step t (0 to 64, fractions allowed). */
export const corruption: (t: number) => number = (() => {
  const table = [0];
  let keep = 1;
  for (let s = 0; s < T; s++) {
    keep *= 1 - (BETA_0 + ((BETA_T - BETA_0) * s) / (T - 1));
    table.push(1 - keep);
  }
  return (t) => {
    const c = Math.max(0, Math.min(T, t));
    const i = Math.floor(c);
    return i >= T ? table[T] : table[i] + (table[i + 1] - table[i]) * (c - i);
  };
})();

/** Small seeded generator, so the server, the browser and every visit agree. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Fixes one noise sample for a melody. Each position gets its own threshold
 * and replacement token, so moving through the steps adds or removes noise
 * smoothly instead of redrawing it.
 */
export function noiseSample(tokens: number[], seed: number) {
  const rand = seeded(seed);
  const threshold = tokens.map(() => rand());
  const replacement = tokens.map(() => Math.floor(rand() * VOCAB));
  return {
    noisy: (i: number, t: number) => threshold[i] < corruption(t),
    token: (i: number, t: number) => (threshold[i] < corruption(t) ? replacement[i] : tokens[i]),
  };
}
