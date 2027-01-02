import { OUTLINES, body, leafColor, plain, sheet, straightStem, tube } from "../paint/shapes.js";
import { makeRandom, mix, noise, smooth } from "../random.js";
import { GROUND_TILT, crown } from "./base.js";
import { groundwork } from "./parts.js";

const COLORS = [
  { outside: [190, 74, 152], inside: [238, 204, 226], spot: [104, 20, 66] },
  { outside: [224, 156, 190], inside: [250, 232, 236], spot: [150, 56, 98] },
  { outside: [238, 228, 196], inside: [252, 248, 226], spot: [140, 92, 62] },
];

// A hanging bell, open at its lower end, with freckles inside
function bell({ outside, inside, spot }, y, azimuth, size, seed) {
  const direction = [Math.cos(azimuth) * 0.82, -0.58, Math.sin(azimuth) * 0.82];
  const length = 23 * size;
  return tube({
    path: (v) => [Math.cos(azimuth) * 2 + direction[0] * length * v, y - 3 * size * v * v + direction[1] * length * v, Math.sin(azimuth) * 2 + direction[2] * length * v],
    thickness: (v) => size * (2.1 + 4.5 * smooth(0, 0.5, v) + 2.6 * smooth(0.82, 1, v)), nu: 20, nv: 18, glow: 0.7,
    // The sheet of a tube looks inwards, so its back is what we see from outside
    color: (u, v, outer, out) => {
      const dots = noise(u * 9 + seed, v * 12 + seed) > 0.72 ? 0.8 : 0;
      const k = 0.92 + noise(u * 6 + seed, v * 3) * 0.16;
      for (let i = 0; i < 3; i++) out[i] = outer ? mix(outside[i], inside[i], smooth(0.8, 1, v) * 0.35) * k : mix(inside[i], spot[i], dots) * 0.95;
    },
  });
}

function stem(variant) {
  const random = makeRandom(variant * 7 + 72);
  const length = 250;
  const color = COLORS[variant % 3];
  const surfaces = [straightStem({ length, thickness: [3.6, 1.1], colors: [[118, 138, 82], [132, 156, 96]], seed: variant, glow: 0.4 })];
  const count = 30;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const v = mix(0.36, 0.985, t ** 0.92);
    // The bells face the light; they get smaller and end as green buds
    const azimuth = mix(-0.15, Math.PI + 0.15, (i * 0.618 + random.between(-0.06, 0.06) + 1) % 1);
    const size = mix(1.05, 0.24, t ** 1.4);
    const at = v * length;
    if (t < 0.7) surfaces.push(bell(color, at, azimuth, size, random.next() * 40));
    else {
      const k = smooth(0.7, 0.95, t);
      surfaces.push(body({ origin: [Math.cos(azimuth) * 1.5, at, Math.sin(azimuth) * 1.5], direction: [Math.cos(azimuth) * 0.8, -0.4, Math.sin(azimuth) * 0.8], length: 15 * size, radius: 4.6 * size, nu: 10, nv: 8, color: plain(color.outside.map((c, n) => mix(c, [146, 170, 100][n], k))), glow: 0.4 }));
    }
    surfaces.push(sheet({ azimuth, length: 9 * size + 3, width: 5, open: [0.9, 1.3], outline: OUTLINES.leaf, origin: [0, at + 2, 0], radius: 1, nu: 5, nv: 7, color: plain([112, 142, 78], 0.1), glow: 0.4 }));
  }
  for (const [v, a] of [[0.12, 0.3], [0.2, 2.8], [0.28, 0.6]]) surfaces.push(leaf(random, { azimuth: a, length: 34, width: 13, open: [0.7, 1.5], origin: [0, v * length, 0], radius: 2 }));
  return { surfaces, left: 38, right: 38, top: length + 3, bottom: 3, tilt: 0.12 };
}

const leaf = (random, options) =>
  sheet({
    outline: OUTLINES.leaf, teeth: 0.07, toothCount: 20, fold: -0.15, ruffle: 2.6, ruffles: 4, seed: random.next() * 50, nu: 16, nv: 50, glow: 0.45,
    color: leafColor({ upper: [92, 126, 74], under: [144, 164, 122], vein: [162, 184, 130], veins: 7, seed: random.next() * 50 }), ...options,
  });

function rosette(variant, front) {
  const random = makeRandom(variant * 6 + 84);
  return Array.from({ length: 13 }, (_, i) => {
    const azimuth = (i / 13) * Math.PI * 2 + random.between(-0.2, 0.2);
    return { leaf: leaf(random, { azimuth, length: random.between(46, 66), width: random.between(22, 28), open: [0.55 + random.next() * 0.35, 1.62], origin: [0, 9, 0], radius: 3 }), front: Math.sin(azimuth) > 0.25 };
  }).filter((entry) => entry.front === front).map((entry) => entry.leaf);
}

export const foxglove = {
  name: "Foxglove",
  depth: [0, 0.65],
  paintings: {
    stem: { count: 6, draw: stem },
    base: {
      count: 3,
      draw: (variant) => groundwork({ size: 68, seed: variant * 4 + 71, top: 72, root: { count: 9, reach: 42, thickness: 2.4, color: [170, 144, 108], top: 5 } }, crown({ width: 6.5, rise: 10, color: [142, 120, 84], tint: [116, 128, 76], seed: variant }), rosette(variant, false)),
    },
    front: { count: 3, draw: (variant) => ({ surfaces: rosette(variant, true), left: 74, right: 74, top: 70, bottom: 46, tilt: GROUND_TILT }) },
  },
  grow(random) {
    const color = Math.floor(random.next() * 3);
    const variant = Math.floor(random.next() * 3);
    return {
      base: { painting: "base", variant },
      front: { painting: "front", variant },
      stems: [0, -0.16, 0.17].map((angle, i) => ({
        x: angle * 34, y: -12, angle: angle + random.between(-0.04, 0.04), length: [random.between(232, 276), random.between(160, 205), random.between(140, 190)][i], curve: -angle * 0.5 + random.between(-0.1, 0.1),
        look: { painting: "stem", variant: color + 3 * (i % 2) }, width: [1, 0.86, 0.8][i], steps: 8, flex: 0.7, leaves: [],
      })),
    };
  },
};
