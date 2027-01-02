import { OUTLINES, body, leafColor, petalColor, plain, sheet, straightStem, tube } from "../paint/shapes.js";
import { makeRandom, mix } from "../random.js";
import { loosePetal } from "./parts.js";
import { GROUND_TILT, crown, pebbles, roots, soil } from "./base.js";

const COLORS = [
  { base: [150, 14, 14], middle: [216, 38, 22], edge: [236, 74, 40], back: [226, 84, 56] },
  { base: [206, 72, 20], middle: [240, 118, 36], edge: [250, 160, 74], back: [244, 150, 84] },
  { base: [214, 92, 118], middle: [240, 150, 164], edge: [250, 198, 200], back: [244, 184, 188] },
];
const BLOTCH = [36, 16, 30];

function seedHead(radius, height, ripe) {
  const color = ripe ? [168, 150, 104] : [142, 162, 104];
  const ridges = (u, v, back, out) => {
    const k = 0.9 + 0.14 * Math.cos(u * Math.PI * 9);
    for (let i = 0; i < 3; i++) out[i] = color[i] * k;
  };
  const cap = {
    nu: 40, nv: 8,
    at: (u, v) => {
      const a = u * Math.PI;
      const r = v * radius * (1.12 + 0.1 * Math.cos(a * 10));
      return [Math.cos(a) * r, height * 0.97 + (1 - v) * 1.6 + Math.cos(a * 10) * 0.35 * v, Math.sin(a) * r];
    },
    color: (u, v, back, out) => {
      const ray = Math.abs(Math.cos(u * Math.PI * 5)) < 0.3 ? 0.62 : 1.08;
      for (let i = 0; i < 3; i++) out[i] = color[i] * ray;
    },
  };
  return [body({ origin: [0, 0, 0], direction: [0, 1, 0], length: height, radius, color: ridges, nu: 24, nv: 12, profile: (v) => mix(0.35, 1, Math.sin(Math.PI * Math.min(0.94, v * 0.62 + 0.14))) }), cap];
}

function stamens(random, count) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const a = random.next() * Math.PI * 2;
    const spread = random.between(0.45, 1.05);
    const length = random.between(9, 14.5);
    const end = [Math.cos(a) * Math.sin(spread) * length, Math.cos(spread) * length + 1, Math.sin(a) * Math.sin(spread) * length];
    list.push(
      tube({ path: (v) => end.map((value) => value * v), thickness: () => 0.28, nu: 4, nv: 3, color: plain([92, 58, 88], 0.05) }),
      body({
        origin: end, direction: [Math.cos(a + 1.5) * 0.8, 0.35, Math.sin(a + 1.5) * 0.8], length: 2.7, radius: 0.95, nu: 6, nv: 4,
        color: plain(random.next() < 0.25 ? [126, 104, 74] : [52, 40, 54], 0.1),
      })
    );
  }
  return list;
}

// Six thin, crumpled petals in two rings around a dark heart
export function poppyFlower(variant) {
  const random = makeRandom(variant * 23 + 8);
  const color = COLORS[variant % COLORS.length];
  const wide = [0.5, 0.72, 0.34][variant % 3];
  const petals = [];
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < 3; i++) {
      petals.push(
        sheet({
          azimuth: 0.5 + ring * (Math.PI / 3) + (i / 3) * Math.PI * 2 + random.between(-0.15, 0.15),
          length: random.between(39, 44), width: random.between(54, 62),
          open: [wide + ring * 0.12, wide + 0.55 + ring * 0.16 + random.between(-0.08, 0.1)],
          bend: 0.8, outline: OUTLINES.fan, wrap: 0.55, cup: 0.12, ruffle: 4.4, ruffles: 5.5, notch: 0.07, round: 0.3, radius: 1.5,
          seed: random.next() * 60, nu: 46, nv: 26,
          color: petalColor({ ...color, lines: 0.16, blotch: BLOTCH, seed: random.next() * 60 }), glow: 0.95,
        })
      );
    }
  }
  return {
    surfaces: [...petals, ...seedHead(4.6, 9, false), ...stamens(random, 64)],
    left: 50, right: 50, top: 46, bottom: 46, tilt: [0.78, 0.95, 0.56][variant % 3],
  };
}

const hairs = (random, count, points) =>
  Array.from({ length: count }, () => {
    const [origin, direction] = points();
    const length = random.between(1.6, 3.2);
    return tube({ path: (v) => origin.map((value, i) => value + direction[i] * length * v), thickness: () => 0.14, nu: 3, nv: 2, color: plain([168, 176, 128], 0.05) });
  });

// A bud hangs upside down, so it is painted that way for the right light
export function poppyBud(variant) {
  const random = makeRandom(variant * 3 + 17);
  const color = COLORS[variant % COLORS.length];
  return {
    surfaces: [
      body({
        origin: [0, 0, 0], direction: [0, -1, 0], length: 21, radius: 6.6, nu: 24, nv: 16,
        color: (u, v, back, out) => {
          const gap = Math.abs(u + 0.5 + Math.sin(v * 3) * 0.05) < 0.07 * Math.sin(v * Math.PI);
          const c = gap ? color.middle : [104, 134, 76];
          const k = 0.92 + 0.1 * Math.cos(u * 22);
          for (let i = 0; i < 3; i++) out[i] = c[i] * k;
        },
      }),
      ...hairs(random, 46, () => {
        const a = random.next() * Math.PI;
        const v = random.between(0.1, 0.95);
        const r = 6.4 * Math.sin(Math.PI * v) ** 0.7;
        return [[Math.cos(a) * r, -v * 21, Math.sin(a) * r], [Math.cos(a), -0.3, Math.sin(a)]];
      }),
    ],
    left: 12, right: 12, top: 4, bottom: 25, tilt: 0.15,
  };
}

export const poppyPod = () => ({ surfaces: seedHead(7.2, 17, true), left: 11, right: 11, top: 22, bottom: 5, tilt: 0.42 });

export function poppyStem(variant) {
  const random = makeRandom(variant * 5 + 33);
  const length = 180;
  return {
    surfaces: [
      straightStem({ length, thickness: [2.5, 1.5], colors: [[116, 130, 80], [126, 150, 90]], seed: variant + 5, glow: 0.5 }),
      ...hairs(random, 130, () => {
        const a = random.next() * Math.PI;
        const v = random.next() * 0.98;
        return [[Math.cos(a) * 1.8, v * length, Math.sin(a) * 1.8], [Math.cos(a), random.between(-0.1, 0.3), Math.sin(a) * 0.5]];
      }),
    ],
    left: 6, right: 6, top: length + 1, bottom: 1,
  };
}

const poppyLeaf = (random, options) =>
  sheet({
    outline: OUTLINES.leaf, lobes: 0.72, lobeCount: random.pick([5, 6, 7]), teeth: 0.12, toothCount: 31, fold: -0.16, ruffle: 2.2,
    seed: random.next() * 50, nu: 16, nv: 84, glow: 0.5,
    color: leafColor({ upper: [92, 126, 76], under: [134, 156, 112], vein: [164, 184, 128], veins: 6, seed: random.next() * 50 }),
    ...options,
  });

export function poppyStemLeaf(variant) {
  const random = makeRandom(variant * 11 + 70);
  return {
    surfaces: [poppyLeaf(random, { azimuth: -Math.PI / 2 + random.between(-0.5, 0.5), length: 50, width: 27, open: [0.1, 1.1] })],
    left: 24, right: 24, top: 50, bottom: 4, tilt: 0.1,
  };
}

function rosette(variant, front) {
  const random = makeRandom(variant * 7 + 3);
  const leaves = Array.from({ length: 13 }, (_, i) => {
    const away = random.next();
    const azimuth = (i / 13) * Math.PI * 2 + random.between(-0.2, 0.2);
    const leaf = poppyLeaf(random, {
      azimuth, length: random.between(38, 58), width: random.between(20, 27),
      open: [0.45 + away * 0.3, 1.5 + away * 0.3], origin: [0, 9, 0], radius: 2,
    });
    return { leaf, front: Math.sin(azimuth) > 0.3 };
  });
  return leaves.filter((entry) => entry.front === front).map((entry) => entry.leaf);
}

const BASE_AREA = { left: 68, right: 68, top: 66, bottom: 42, tilt: GROUND_TILT };

// A poppy has one pale taproot, half hidden by a rosette of cut leaves
export function poppyBase(variant) {
  const seed = variant * 7 + 3;
  const size = 64;
  const ROOT = [190, 168, 130];
  return {
    surfaces: [
      soil({ size, seed }),
      ...roots({ count: 7, reach: 46, thickness: 3, color: ROOT, seed, size, top: 4 }),
      ...pebbles({ count: 12, size, seed }),
      crown({ width: 4.4, rise: 9, color: ROOT, tint: [120, 138, 84], seed }),
      ...rosette(variant, false),
    ],
    ...BASE_AREA,
  };
}

// The leaves in front of the flower stems
export const poppyFront = (variant) => ({ surfaces: rosette(variant, true), ...BASE_AREA });

export const poppy = {
  name: "Poppy",
  depth: [0.2, 1],
  paintings: {
    flower: { count: 6, draw: poppyFlower },
    bud: { count: 3, draw: poppyBud },
    petal: { count: 3, draw: (variant) => loosePetal(petalColor({ ...COLORS[variant], lines: 0.14 }), 26, 27) },
    pod: { count: 1, draw: poppyPod },
    leaf: { count: 3, draw: poppyStemLeaf },
    stem: { count: 2, draw: poppyStem },
    base: { count: 3, draw: poppyBase },
    front: { count: 3, draw: poppyFront },
  },
  grow(random) {
    const color = random.pick([0, 0, 0, 1, 2]);
    const variant = Math.floor(random.next() * 3);
    const count = 4 + Math.floor(random.next() * 2);
    return {
      base: { painting: "base", variant },
      front: { painting: "front", variant },
      stems: Array.from({ length: count }, (_, i) => {
        const angle = mix(-0.34, 0.34, (i * 0.618 + 0.2) % 1) + random.between(-0.05, 0.05);
        const hook = random.pick([-2.9, 2.9]);
        return {
          x: angle * 9, y: -12, angle, length: random.between(130, 215), curve: -angle * 0.5 + random.between(-0.3, 0.3),
          hook, // Only while the flower is a bud
          look: { painting: "stem", variant: i % 2 }, width: 1, steps: 6, flex: 1.5,
          head: {
            painting: "flower", variant: color + (random.next() < 0.5 ? 3 : 0), scale: random.between(0.82, 1.04), nod: random.between(-0.25, 0.25),
            bud: { painting: "bud", variant: color, hanging: true }, bare: { painting: "pod", variant: 0 }, petal: { painting: "petal", variant: color },
          },
          leaves: Array.from({ length: 2 }, (_, k) => ({
            painting: "leaf", variant: Math.floor(random.next() * 3), at: 0.14 + k * 0.17, angle: (k % 2 ? 1 : -1) * random.between(0.6, 0.95),
            scale: random.between(0.55, 0.8), behind: k === 0,
          })),
        };
      }),
    };
  },
};
