import { OUTLINES, body, petalColor, plain, sheet, straightStem } from "../paint/shapes.js";
import { makeRandom, mix, noise } from "../random.js";
import { AWAY, groundwork, loosePetal, striped } from "./parts.js";

const COLORS = [
  { base: [232, 196, 60], middle: [206, 30, 40], edge: [226, 74, 62], back: [214, 60, 66] },
  { base: [226, 214, 120], middle: [246, 196, 42], edge: [252, 220, 96], back: [244, 206, 84] },
  { base: [220, 214, 190], middle: [134, 52, 138], edge: [172, 92, 172], back: [150, 76, 154] },
  { base: [236, 232, 196], middle: [238, 142, 164], edge: [250, 206, 210], back: [242, 172, 188] },
];

function cupOfPetals(variant, { length, width, open, tilt, green = 0 }) {
  const random = makeRandom(variant * 21 + 3);
  const color = COLORS[variant % 4];
  const back = color.back.map((c, i) => mix(c, [126, 156, 84][i], green));
  const petals = Array.from({ length: 6 }, (_, i) =>
    sheet({
      azimuth: 0.3 + (i % 3) * 2.094 + (i > 2 ? 1.047 : 0), length: length * random.between(0.95, 1.05), width, open: [open[0] - (i > 2 ? 0.08 : 0), open[1] + random.between(-0.05, 0.07)], bend: 0.62,
      wrap: 0.9, round: 0.42, cup: 0.05, ruffle: 1, radius: i > 2 ? 2 : 3, seed: random.next() * 50, nu: 20, nv: 22, color: petalColor({ ...color, back, lines: 0.13, seed: random.next() * 50 }), glow: 0.7, gloss: 0.05,
    })
  );
  const heart = [
    body({ origin: [0, 1, 0], direction: [0, 1, 0], length: 13, radius: 2.3, color: plain([170, 186, 110]) }),
    ...Array.from({ length: 6 }, (_, i) => body({ origin: [Math.cos(i) * 4, 5, Math.sin(i) * 4], direction: [Math.cos(i) * 0.25, 1, Math.sin(i) * 0.25], length: 9, radius: 1.1, color: plain([50, 36, 48]) })),
  ];
  return { surfaces: [...petals, ...heart], left: 30, right: 30, top: 44, bottom: 14, tilt };
}

// A broad blue-green leaf that folds around the stem
const leaf = (variant) => ({
  surfaces: [
    sheet({
      azimuth: AWAY + [0.5, -0.5, 0.15][variant], length: 104, width: 25, open: [0.02, 0.75], bend: 1.8, outline: (v) => OUTLINES.narrow(Math.min(1, v * 0.98)) * (1 - v * 0.25), fold: 0.45, ruffle: 3, ruffles: 1.2, seed: variant * 5 + 2, nu: 16, nv: 40,
      color: striped([104, 142, 108], 10, variant), glow: 0.5,
    }),
  ],
  left: 24, right: 24, top: 106, bottom: 3, tilt: 0.1,
});

// The brown skin of a bulb looks out of the soil
function bulb(variant, x, z) {
  return body({
    origin: [x, 0, z], direction: [0, 1, 0], length: 17, radius: 8, nu: 22, nv: 14, profile: (v) => Math.sin(Math.PI * mix(0.2, 0.97, v)) ** 0.9 + 0.12,
    color: (u, v, back, out) => {
      const k = 0.7 + noise(u * 12 + variant, v * 3) * 0.55;
      out[0] = 140 * k;
      out[1] = 94 * k;
      out[2] = 58 * k;
    },
  });
}

export const tulip = {
  name: "Tulip",
  depth: [0.3, 1],
  paintings: {
    flower: { count: 8, draw: (variant) => cupOfPetals(variant, { length: 41, width: 33, open: [0.95, variant < 4 ? -0.18 : 0.06], tilt: variant < 4 ? 0.3 : 0.5 }) },
    bud: { count: 4, draw: (variant) => cupOfPetals(variant, { length: 32, width: 24, open: [0.62, -0.3], tilt: 0.15, green: 0.65 }) },
    bare: { count: 1, draw: () => ({ surfaces: [body({ origin: [0, -1, 0], direction: [0, 1, 0], length: 17, radius: 3, color: plain([146, 168, 92]), nu: 12 }), body({ origin: [0, 14, 0], direction: [0, 1, 0], length: 4, radius: 3, color: plain([204, 196, 120]), nu: 9 })], left: 6, right: 6, top: 21, bottom: 3, tilt: 0.3 }) },
    petal: { count: 4, draw: (variant) => loosePetal(petalColor({ ...COLORS[variant], lines: 0.1 }), 24, 17) },
    leaf: { count: 3, draw: leaf },
    stem: { count: 2, draw: (variant) => ({ surfaces: [straightStem({ length: 140, thickness: [3, 2.4], colors: [[136, 160, 104], [128, 158, 98]], seed: variant + 6, glow: 0.5 })], left: 5, right: 5, top: 141, bottom: 2 }) },
    base: {
      count: 3,
      draw: (variant) => groundwork({ size: 56, seed: variant * 5 + 51, root: { count: 10, reach: 30, thickness: 1.3, color: [214, 196, 158], top: 3 } }, [[-14, 3], [1, 8], [15, 1]].map(([x, z], i) => bulb(variant + i, x, z))),
    },
  },
  grow(random) {
    const color = Math.floor(random.next() * 4);
    return {
      base: { painting: "base", variant: Math.floor(random.next() * 3) },
      stems: [-14, 1, 15].map((x, i) => {
        const angle = x * 0.012 + random.between(-0.06, 0.06);
        return {
          x, y: [-16, -13, -17][i], angle, length: random.between(112, 158), curve: random.between(-0.22, 0.22), look: { painting: "stem", variant: i % 2 }, width: 1, steps: 5, flex: 0.9,
          head: { painting: "flower", variant: color + (random.next() < 0.4 ? 4 : 0), scale: random.between(0.88, 1.05), nod: random.between(-0.12, 0.12), bud: { painting: "bud", variant: color }, bare: { painting: "bare", variant: 0 }, petal: { painting: "petal", variant: color } },
          leaves: [-1, 1, -1].map((side, k) => ({ painting: "leaf", variant: k, at: 0.01 + k * 0.05, angle: side * random.between(0.18, 0.42), scale: random.between(0.72, 1) * (1 - k * 0.12), behind: k === 0 })),
        };
      }),
    };
  },
};
