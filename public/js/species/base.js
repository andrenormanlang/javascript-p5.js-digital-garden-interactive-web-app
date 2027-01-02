// The Base of a plant: a mound of bare soil with pebbles, and roots that dip into it

import { body, tube } from "../paint/shapes.js";
import { cloudNoise, makeRandom, mix, noise, smooth } from "../random.js";

// The ground is seen from a little above
export const GROUND_TILT = 0.5;

// The height of the mound at a point on the ground
function moundHeight(x, z, size, height, seed) {
  const d = Math.hypot(x, z * 1.25) / size;
  const dome = height * Math.max(0, 1 - d * d) ** 1.4;
  const clods = (cloudNoise(x * 0.14 + seed * 9, z * 0.14 + seed, 3) - 0.5) * 5.5;
  const grains = (noise(x * 0.7 + seed, z * 0.7) - 0.5) * 1.5;
  return dome + (clods + grains) * smooth(1, 0.6, d);
}

export function soil({ size, height = 6, seed }) {
  const at = (u, v) => {
    const x = u * size;
    const z = (1 - 2 * v) * size * 0.8;
    return [x, moundHeight(x, z, size, height, seed), z];
  };
  const color = (u, v, back, out) => {
    const z = (1 - 2 * v) * 0.8;
    const d = Math.hypot(u, z * 1.25);
    const ragged = (cloudNoise(u * 5 + seed * 3, v * 7 + seed, 3) - 0.5) * 0.6;
    const wet = cloudNoise(u * 8 + seed, v * 8, 3);
    const grain = 0.72 + noise(u * size * 0.9, v * size * 1.3) * 0.5;
    out[0] = mix(58, 98, wet) * grain;
    out[1] = mix(47, 82, wet) * grain;
    out[2] = mix(34, 60, wet) * grain;
    // Crumbly at the edge, and always gone before the picture ends
    const crumbs = (noise(u * size * 0.5, v * size * 0.7 + seed) - 0.5) * 0.3;
    out[3] = smooth(0.86, 0.74, d + ragged + crumbs) * smooth(0.97, 0.9, d);
  };
  return { nu: 90, nv: 72, at, color };
}

function barkColor([r, g, b], seed, fade = false) {
  return (u, v, back, out) => {
    // Grooves along the root, and a few cracks across it
    const grooves = noise(u * 13 + seed, v * 4 + seed * 3);
    const cracks = smooth(0.3, 0.12, noise(u * 3 + seed * 2, v * 30 + seed)) * 0.3;
    const k = 0.45 + smooth(0.15, 0.75, grooves) * 0.72 - cracks;
    const moss = smooth(0.66, 0.85, noise(u * 2 + seed * 7, v * 6)) * 0.35;
    out[0] = mix(r * k, 92, moss);
    out[1] = mix(g * k, 112, moss);
    out[2] = mix(b * k, 52, moss);
    out[3] = fade ? smooth(1, 0.92, v) : 1;
  };
}

// Roots leave the crown above the soil, run along it and sink in
export function roots({ count, reach, thickness, color, seed, size, height = 6, top = 5 }) {
  const random = makeRandom(seed * 17 + 3);
  const list = [];
  const add = (start, direction, length, width, startHeight, sink) => {
    const wander = random.between(-0.8, 0.8);
    const phase = random.next() * 9;
    const path = (v) => {
      const a = direction + wander * v + (noise(v * 3 + phase, phase) - 0.5) * 1.1;
      const x = start[0] + Math.cos(a) * length * v;
      const z = start[1] + Math.sin(a) * length * v * 0.8;
      const ground = moundHeight(x, z, size, height, seed);
      const arch = mix(startHeight, width * 0.45, smooth(0, 0.35, v));
      const dips = (noise(v * 4.5 + phase, 2) - 0.55) * width * 1.5 * smooth(0.25, 0.6, v);
      return [x, ground + arch + dips - sink * smooth(0.72, 1, v), z];
    };
    list.push(
      tube({
        path, thickness: (v) => width * mix(1, 0.28, Math.pow(v, 0.7)), rough: 0.42, seed: seed + list.length,
        nu: 16, nv: 44, color: barkColor(color, seed + list.length, true), gloss: 0.03,
      })
    );
    return path;
  };
  for (let i = 0; i < count; i++) {
    // Most roots spread to the sides and the front, where they can be seen
    const direction = mix(-0.35, Math.PI + 0.35, (i + random.between(0.2, 0.8)) / count);
    const length = reach * random.between(0.7, 1.1);
    const width = thickness * random.between(0.7, 1.15);
    const path = add([0, 0], direction, length, width, top, width * 2.4);
    if (random.next() < 0.75) {
      const [x, , z] = path(0.42);
      add([x, z], direction + random.pick([-0.75, 0.75]), length * 0.5, width * 0.55, width * 0.3, width * 1.6);
    }
  }
  return list;
}

export function pebbles({ count, size, height = 6, seed }) {
  const random = makeRandom(seed * 31 + 11);
  return Array.from({ length: count }, () => {
    const a = random.next() * Math.PI * 2;
    const d = size * random.between(0.25, 0.72);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d * 0.75;
    const r = random.between(1.1, 2.9);
    const tone = random.between(118, 176);
    return body({
      origin: [x - r, moundHeight(x, z, size, height, seed) + r * 0.25, z],
      direction: [1, random.between(-0.15, 0.15), 0], length: r * 2.3, radius: r * 0.75, rough: 0.2, seed: random.next() * 9,
      color: (u, v, back, out) => {
        const k = 0.85 + noise(u * 5, v * 6 + x) * 0.3;
        out[0] = tone * k;
        out[1] = tone * 0.95 * k;
        out[2] = tone * 0.86 * k;
      },
    });
  });
}

// The thick foot of a stem, where it widens into the roots
export function crown({ x = 0, z = 0, width, rise, lean = 0, color, tint, seed, ground = 5 }) {
  const bark = barkColor(color, seed);
  return tube({
    path: (v) => [x + Math.sin(lean) * rise * v, ground - 5 + (rise + 5) * v, z],
    // Closed at the top, where the living stem grows out of it
    thickness: (v) => width * mix(1.75, 1, smooth(0, 0.55, v)) * (1 + 0.1 * Math.sin(v * 9 + seed)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.5) / 0.5) ** 2)),
    rough: 0.22, seed, nu: 14, nv: 24,
    color: (u, v, back, out) => {
      bark(u, v, back, out);
      const k = smooth(0.3, 0.9, v) * 0.7;
      if (k) for (let i = 0; i < 3; i++) out[i] = mix(out[i], tint[i], k);
    },
  });
}
