import { OUTLINES, body, leafColor, petalColor, plain, sheet, straightStem, tube } from "../paint/shapes.js";
import { makeRandom, mix } from "../random.js";
import { GROUND_TILT, crown } from "./base.js";
import { GOLDEN, closedBud, cup, groundwork } from "./parts.js";

const YELLOW = { base: [216, 140, 10], middle: [246, 194, 22], edge: [254, 220, 66], back: [224, 176, 50] };

function flower(variant) {
  const random = makeRandom(variant * 5 + 14);
  const count = 150;
  const rays = Array.from({ length: count }, (_, i) => {
    const t = Math.sqrt(i / count);
    return sheet({
      azimuth: i * GOLDEN, length: mix(7, 17, t) * random.between(0.9, 1.1), width: 2.7, open: [mix(0, 1.15, t), mix(0.15, 1.62, t) + random.between(-0.12, 0.12)],
      radius: mix(0.3, 2.4, t), nu: 3, nv: 7, color: petalColor({ ...YELLOW, lines: 0.1, seed: i }), glow: 0.5,
    });
  });
  const collar = Array.from({ length: 11 }, (_, i) => sheet({ azimuth: (i / 11) * 6.283, length: 10, width: 2.6, open: [1.7, 2.7], outline: OUTLINES.leaf, radius: 3, nu: 4, nv: 8, color: plain([112, 140, 78], 0.1) }));
  return { surfaces: [...rays, ...collar, cup(4.2, [108, 138, 72], 10)], left: 23, right: 23, top: 21, bottom: 20, tilt: [0.75, 0.45][variant % 2] };
}

// The white ball of seeds, each hanging on its own little parachute
function clock() {
  const surfaces = [body({ origin: [0, -3, 0], direction: [0, 1, 0], length: 6, radius: 3, color: plain([182, 184, 142]), nu: 12, nv: 8 })];
  const count = 84;
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    const d = [Math.cos(i * GOLDEN) * r, y, Math.sin(i * GOLDEN) * r];
    const at = (k) => d.map((value) => value * k);
    surfaces.push(body({ origin: at(2.8), direction: d, length: 3, radius: 0.5, nu: 5, nv: 3, color: plain([126, 98, 62]) }));
    surfaces.push(tube({ path: (v) => at(5.5 + v * 7.5), thickness: () => 0.17, nu: 3, nv: 2, color: plain([224, 224, 210], 0.02), glow: 1 }));
    // Two directions across the stalk, for the hairs of the parachute
    const a = Math.abs(d[1]) < 0.9 ? [-d[2], 0, d[0]] : [1, 0, 0];
    const l = Math.hypot(...a);
    const [ax, ay, az] = a.map((value) => value / l);
    const b = [d[1] * az - d[2] * ay, d[2] * ax - d[0] * az, d[0] * ay - d[1] * ax];
    for (let k = 0; k < 9; k++) {
      const turn = (k / 9) * 6.283 + i;
      const [c, s] = [Math.cos(turn) * 4.4, Math.sin(turn) * 4.4];
      const from = at(13);
      const to = [ax, ay, az].map((value, n) => from[n] + d[n] * 2.6 + value * c + b[n] * s);
      surfaces.push(tube({ path: (v) => from.map((value, n) => mix(value, to[n], v)), thickness: () => 0.16, nu: 3, nv: 2, color: plain([250, 250, 244], 0.02), glow: 1 }));
    }
  }
  return { surfaces, left: 19, right: 19, top: 19, bottom: 19, tilt: 0.3, ink: 0.06 };
}

// One seed on its parachute, for the wind
function parachute() {
  const hairs = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 13) * 6.283;
    return tube({ path: (v) => [Math.cos(a) * 5 * v, 3 + 2.5 * v, Math.sin(a) * 5 * v], thickness: () => 0.2, nu: 3, nv: 3, color: plain([252, 252, 248], 0.02), glow: 1 });
  });
  return {
    surfaces: [...hairs, tube({ path: (v) => [0, 3 - v * 8, 0], thickness: () => 0.18, nu: 3, nv: 3, color: plain([226, 224, 208]) }), body({ origin: [0, -8, 0], direction: [0, 1, 0], length: 3.4, radius: 0.6, nu: 5, nv: 4, color: plain([120, 92, 58]) })],
    left: 7, right: 7, top: 8, bottom: 10, tilt: 0.3, ink: 0.06,
  };
}

function rosette(variant, front) {
  const random = makeRandom(variant * 8 + 44);
  return Array.from({ length: 15 }, (_, i) => {
    const azimuth = (i / 15) * Math.PI * 2 + random.between(-0.15, 0.15);
    const leaf = sheet({
      azimuth, length: random.between(38, 58), width: random.between(15, 20), open: [0.7 + random.next() * 0.4, 1.62], outline: (v) => OUTLINES.leaf(v ** 1.35), lobes: 0.7, lobeCount: random.pick([5, 6]), teeth: 0.1, toothCount: 17, fold: -0.18, ruffle: 1.5,
      origin: [0, 7, 0], radius: 1.5, seed: random.next() * 40, nu: 14, nv: 70, glow: 0.45, color: leafColor({ upper: [80, 122, 56], under: [124, 156, 98], vein: [176, 168, 118], veins: 5, seed: i }),
    });
    return { leaf, front: Math.sin(azimuth) > 0.25 };
  }).filter((entry) => entry.front === front).map((entry) => entry.leaf);
}

export const dandelion = {
  name: "Dandelion",
  depth: [0.55, 1],
  paintings: {
    flower: { count: 2, draw: flower },
    clock: { count: 1, draw: clock },
    bud: { count: 1, draw: () => closedBud({ color: [240, 196, 40], length: 12, radius: 4 }) },
    petal: { count: 1, draw: parachute },
    stem: { count: 2, draw: (variant) => ({ surfaces: [straightStem({ length: 80, thickness: [2, 1.6], colors: [[168, 132, 96], [146, 164, 104]], seed: variant + 2, glow: 0.7 })], left: 4, right: 4, top: 81, bottom: 1 }) },
    base: {
      count: 3,
      draw: (variant) => groundwork({ size: 60, seed: variant * 3 + 41, root: { count: 5, reach: 32, thickness: 2.4, color: [150, 118, 82], top: 4 } }, crown({ width: 5, rise: 7, color: [138, 106, 72], tint: [146, 108, 84], seed: variant }), rosette(variant, false)),
    },
    front: { count: 3, draw: (variant) => ({ surfaces: rosette(variant, true), left: 64, right: 64, top: 60, bottom: 40, tilt: GROUND_TILT }) },
  },
  grow(random) {
    const variant = Math.floor(random.next() * 3);
    const count = 5 + Math.floor(random.next() * 3);
    return {
      base: { painting: "base", variant },
      front: { painting: "front", variant },
      stems: Array.from({ length: count }, (_, i) => {
        const angle = mix(-0.6, 0.6, (i * 0.618 + 0.1) % 1);
        return {
          x: angle * 5, y: -9, angle, length: random.between(44, 88), curve: -angle * 0.8 + random.between(-0.25, 0.25), look: { painting: "stem", variant: i % 2 }, width: 1, steps: 4, flex: 1.35,
          head: { painting: "flower", variant: i % 2, scale: random.between(0.85, 1.05), nod: random.between(-0.2, 0.2), bud: { painting: "bud", variant: 0 }, bare: { painting: "clock", variant: 0 }, petal: { painting: "petal", variant: 0 }, seeds: true },
          leaves: [],
        };
      }),
    };
  },
};
