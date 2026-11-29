// Seeded random numbers: screenshots and the CPU's demo behaviour must be
// reproducible, so nothing in the game reads Math.random for visible state.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Read ?seed=7 (or any integer) from the page URL; default 7.
export function seedFromUrl() {
  const raw = new URLSearchParams(window.location.search).get('seed');
  const n = raw === null ? 7 : parseInt(raw, 10);
  return Number.isFinite(n) ? n : 7;
}
