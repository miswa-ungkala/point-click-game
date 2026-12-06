// A tiny seeded random generator (mulberry32). Every speck of dust, star and
// floorboard grain in the scene comes from one seed, so the same seed always
// paints the same attic — screenshots included.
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

/** N deterministic values in [0, 1) from one seed. */
export function seededValues(seed, n) {
  const rand = mulberry32(seed);
  const out = [];
  for (let i = 0; i < n; i += 1) out.push(rand());
  return out;
}
