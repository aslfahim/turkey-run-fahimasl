// Harvest Moon Run — a small seeded RNG so every staged scene and every
// screenshot is reproducible from its seed, and so the autopilot replays
// exactly the same run every time it is asked.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random value in [min, max) from the given RNG function. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one entry from an array with the given RNG function. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
