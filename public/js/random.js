// Repeatable randomness: the same seed always gives the same plant

export function makeRandom(seed) {
  let state = (seed * 2654435761) >>> 0 || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (min, max) => min + next() * (max - min);
  const pick = (list) => list[Math.floor(next() * list.length)];
  return { next, between, pick };
}

function hash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Smooth noise between 0 and 1
export function noise(x, y = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * sx;
  const low = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * sx;
  return top + (low - top) * sy;
}

// Several layers of noise, for clouds, soil and bark
export function cloudNoise(x, y, layers = 4) {
  let sum = 0;
  let strength = 0.5;
  for (let i = 0; i < layers; i++) {
    sum += noise(x, y) * strength;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.2;
    strength *= 0.5;
  }
  return sum / (1 - strength * 2);
}

export const clamp = (v, min = 0, max = 1) => (v < min ? min : v > max ? max : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (from, to, v) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
