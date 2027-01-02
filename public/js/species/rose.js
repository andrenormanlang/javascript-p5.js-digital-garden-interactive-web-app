import { OUTLINES, body, leafColor, petalColor, plain, sheet, straightStem, tube } from "../paint/shapes.js";
import { makeRandom, mix } from "../random.js";
import { bareHead, loosePetal } from "./parts.js";
import { GROUND_TILT, crown, pebbles, roots, soil } from "./base.js";

const GOLDEN = 2.39996;

const COLORS = [
  { base: [120, 8, 30], middle: [186, 20, 46], edge: [214, 52, 72], back: [150, 24, 48] },
  { base: [226, 128, 138], middle: [240, 166, 172], edge: [250, 208, 206], back: [238, 184, 186] },
  { base: [238, 176, 96], middle: [248, 212, 150], edge: [253, 236, 204], back: [246, 222, 176] },
];

const GREEN = [84, 122, 58];
const leafLook = (seed) => ({
  color: leafColor({ upper: [58, 98, 48], under: [112, 142, 96], vein: [136, 164, 98], rim: [110, 74, 50], seed }),
  glow: 0.5,
  gloss: 0.16,
});

function sepals(random, length, open) {
  return Array.from({ length: 5 }, (_, i) =>
    sheet({
      azimuth: (i / 5) * Math.PI * 2 + 0.4, length: length * random.between(0.9, 1.15), width: length * 0.34, open,
      outline: OUTLINES.leaf, cup: 0.2, nu: 6, nv: 10, color: plain([96, 132, 66], 0.16), glow: 0.35,
    })
  );
}

const hip = (radius) =>
  body({ origin: [0, -radius * 1.5, 0], direction: [0, 1, 0], length: radius * 2, radius, color: plain(GREEN, 0.1), gloss: 0.1 });

// The layers of an open rose, from the tight heart to the falling outer petals:
// number of petals, length, width, angle at the base, angle at the tip, wrap, curl
const LAYERS = [
  [3, 21, 20, -0.06, 0.1, 1, 0.1],
  [4, 23, 24, 0.02, 0.24, 1, 0.3],
  [5, 26, 28, 0.12, 0.44, 0.95, 0.55],
  [5, 29, 32, 0.28, 0.72, 0.85, 0.75],
  [6, 33, 36, 0.5, 1.02, 0.7, 0.85],
  [6, 36, 40, 0.78, 1.34, 0.55, 0.8],
];

export function roseFlower(variant) {
  const random = makeRandom(variant * 13 + 5);
  const color = COLORS[variant % COLORS.length];
  const petals = [];
  LAYERS.forEach(([count, length, width, from, to, wrap, curl], layer) => {
    for (let i = 0; i < count; i++) {
      const inner = 1 - layer / (LAYERS.length - 1);
      const k = 1 - inner * 0.16;
      petals.push(
        sheet({
          azimuth: layer * GOLDEN + (i / count) * Math.PI * 2 + random.between(-0.12, 0.12),
          length: length * random.between(0.93, 1.06), width: width * random.between(0.94, 1.08),
          open: [from + random.between(-0.04, 0.04), to + random.between(-0.08, 0.08)],
          bend: 1.1, wrap, curl: curl * random.between(0.7, 1.25), cup: 0.1, roll: 0.25 + layer * 0.07,
          ruffle: 0.5 + layer * 0.45, ruffles: 2.4, notch: 0.05, round: 0.24, radius: 0.6 + layer * 0.9, seed: random.next() * 50,
          nu: 18, nv: 20,
          color: petalColor({
            base: color.base.map((c) => c * k), middle: color.middle.map((c) => c * k), edge: color.edge,
            back: color.back, lines: 0.06, seed: random.next() * 50,
          }),
          glow: 0.6, gloss: 0.02,
        })
      );
    }
  });
  return {
    surfaces: [...petals, ...sepals(random, 20, [1.5, 2.3]), hip(5)],
    left: 48, right: 48, top: 46, bottom: 46, tilt: [0.72, 0.5, 0.92][variant % 3],
  };
}

export function roseBud(variant) {
  const random = makeRandom(variant * 7 + 91);
  const color = COLORS[variant % COLORS.length];
  const petals = Array.from({ length: 6 }, (_, i) =>
    sheet({
      azimuth: i * GOLDEN, length: 27 - i * 0.7, width: 24, open: [0.5, -0.3 + i * 0.05], bend: 0.7, wrap: 1, curl: i > 3 ? 0.5 : 0,
      round: 0.3, radius: 2.4, seed: i * 3, nu: 16, nv: 16,
      color: petalColor({ ...color, lines: 0.06, seed: i * 5 }), glow: 0.5,
    })
  );
  return { surfaces: [...petals, ...sepals(random, 17, [0.95, 0.5]), hip(4.6)], left: 18, right: 18, top: 34, bottom: 12, tilt: 0.25 };
}

// Five toothed leaflets on one stalk
export function roseLeaf(variant) {
  const random = makeRandom(variant * 19 + 40);
  const turnAway = random.between(-0.35, 0.35);
  const stalk = (v) => [Math.sin(v * 1.2) * 4 * (variant % 2 ? 1 : -1), v * 44, v * v * 5];
  const leaflet = (v, turn, length) =>
    sheet({
      azimuth: -Math.PI / 2 + turnAway, length, width: length * 0.72, open: [0.15, 0.85 + random.between(-0.2, 0.25)],
      outline: OUTLINES.leaf, fold: -0.24, teeth: 0.13, toothCount: 13, ruffle: 1.1, origin: stalk(v), turn,
      seed: random.next() * 40, nu: 14, nv: 52, ...leafLook(random.next() * 40),
    });
  return {
    surfaces: [
      tube({ path: stalk, thickness: (v) => mix(1.3, 0.7, v), color: plain([112, 116, 62]), nu: 8, nv: 14 }),
      leaflet(0.42, -1.15, 19), leaflet(0.42, 1.15, 19), leaflet(0.74, -1, 23), leaflet(0.74, 1, 23), leaflet(0.99, 0, 28),
    ],
    left: 34, right: 34, top: 74, bottom: 4, tilt: 0.1,
  };
}

export function roseStem(variant) {
  const random = makeRandom(variant * 3 + 60);
  const length = 200;
  const thorns = Array.from({ length: 11 }, (_, i) => {
    const v = (i + random.between(0.2, 0.9)) / 11.5;
    const side = i % 2 ? 1 : -1;
    const radius = mix(4.4, 2, v);
    return body({
      origin: [side * radius * 0.7, v * length, 1], direction: [side * 0.9, -0.42, 0.15], length: random.between(5.5, 8) * mix(1, 0.75, v), radius: 2.1,
      profile: (t) => (1 - t) ** 1.3, color: plain([146, 78, 60], 0.15), gloss: 0.15,
    });
  });
  return {
    surfaces: [straightStem({ length, thickness: [4.4, 2], colors: [[108, 108, 64], [100, 138, 68]], seed: variant + 2, gloss: 0.08, glow: 0.4 }), ...thorns],
    left: 13, right: 13, top: length + 1, bottom: 5,
  };
}

const WOOD = [146, 120, 90];

export function roseBase(variant) {
  const seed = variant * 5 + 2;
  const size = 68;
  const random = makeRandom(seed);
  // A few fallen petals lie on the soil
  const fallen = Array.from({ length: 3 }, () =>
    sheet({
      azimuth: random.next() * 6, length: 11, width: 11, round: 0.3, open: [1.25, 1.75], cup: 0.35, nu: 10, nv: 10,
      origin: [random.between(-36, 36), random.between(6, 8), random.between(10, 26)],
      color: petalColor({ ...COLORS[variant % COLORS.length], lines: 0.06, seed }), glow: 0.3,
    })
  );
  return {
    surfaces: [
      soil({ size, seed }),
      ...roots({ count: 7, reach: 52, thickness: 4.7, color: WOOD, seed, size, top: 7 }),
      ...pebbles({ count: 12, size, seed }),
      crown({ width: 5.6, rise: 21, color: WOOD, tint: [104, 112, 62], seed }),
      crown({ x: -5, z: 2, width: 3.6, rise: 13, lean: -0.55, color: WOOD, tint: [104, 112, 62], seed: seed + 1 }),
      crown({ x: 5, z: 1, width: 3.8, rise: 14, lean: 0.5, color: WOOD, tint: [104, 112, 62], seed: seed + 2 }),
      ...fallen,
    ],
    left: size + 2, right: size + 2, top: 50, bottom: 38, tilt: GROUND_TILT,
  };
}

export const rose = {
  name: "Rose",
  depth: [0, 0.7],
  soft: 0.5, // Woody stems droop less
  paintings: {
    flower: { count: 6, draw: roseFlower },
    bud: { count: 6, draw: roseBud },
    bare: { count: 1, draw: () => bareHead({ radius: 4.6, color: [156, 130, 62] }) },
    petal: { count: 3, draw: (variant) => loosePetal(petalColor({ ...COLORS[variant], lines: 0.06 }), 16, 16) },
    leaf: { count: 4, draw: roseLeaf },
    stem: { count: 3, draw: roseStem },
    base: { count: 3, draw: roseBase },
  },
  grow(random) {
    const color = Math.floor(random.next() * 3);
    const canes = [
      { x: 0, angle: random.between(-0.08, 0.08), length: random.between(200, 245) },
      { x: -8, angle: random.between(-0.42, -0.28), length: random.between(140, 185) },
      { x: 8, angle: random.between(0.28, 0.42), length: random.between(125, 175) },
    ];
    return {
      base: { painting: "base", variant: color },
      stems: canes.map(({ x, angle, length }, i) => ({
        x, y: -18, angle, length, curve: -angle * random.between(0.5, 1) + random.between(-0.12, 0.12),
        look: { painting: "stem", variant: i }, width: 1 - i * 0.11, steps: 6, flex: 0.75,
        head: {
          painting: "flower",
          variant: color + (random.next() < 0.5 ? 3 : 0), scale: [1, 0.86, 0.8][i] * random.between(0.94, 1.06), nod: random.between(-0.2, 0.2),
          bud: { painting: "bud", variant: color }, bare: { painting: "bare", variant: 0 }, petal: { painting: "petal", variant: color },
        },
        leaves: Array.from({ length: 6 }, (_, k) => ({
          painting: "leaf", variant: Math.floor(random.next() * 4), at: 0.14 + k * 0.125 + random.between(-0.02, 0.02),
          angle: (k % 2 ? 1 : -1) * random.between(0.95, 1.35), scale: random.between(0.78, 1) * (1 - k * 0.05), behind: k % 3 === 0,
        })),
      })),
    };
  },
};
