import { leafColor, petalColor, sheet, straightStem } from "../paint/shapes.js";
import { makeRandom, mix } from "../random.js";
import { crown } from "./base.js";
import { GOLDEN, bareHead, closedBud, cup, feather, groundwork, loosePetal } from "./parts.js";

const COLORS = [
  { base: [206, 84, 8], middle: [240, 132, 14], edge: [250, 166, 40], back: [226, 128, 34] },
  { base: [146, 36, 14], middle: [190, 60, 18], edge: [244, 172, 46], back: [198, 96, 36] },
  { base: [222, 150, 14], middle: [246, 192, 34], edge: [252, 216, 84], back: [236, 190, 66] },
];

// A dense ball of small ruffled petals
function flower(variant) {
  const random = makeRandom(variant * 17 + 9);
  const color = COLORS[variant % 3];
  const count = 92;
  const petals = Array.from({ length: count }, (_, i) => {
    const t = Math.sqrt(i / count);
    return sheet({
      azimuth: i * GOLDEN, length: mix(9, 20, t) * random.between(0.9, 1.1), width: mix(7, 13, t), open: [mix(0, 1.05, t), mix(0.25, 1.65, t) + random.between(-0.1, 0.1)],
      wrap: 0.5, round: 0.2, notch: 0.13, ruffle: 2.6, ruffles: 4, radius: mix(0.5, 2.5, t), seed: random.next() * 70, nu: 12, nv: 10,
      color: petalColor({ ...color, base: color.base.map((c) => c * mix(0.75, 1, t)), lines: 0.1, seed: random.next() * 70 }), glow: 0.6,
    });
  });
  return { surfaces: [...petals, cup(5.5, [104, 138, 72], 13)], left: 27, right: 27, top: 26, bottom: 24, tilt: [0.7, 0.9, 0.5][variant % 3] };
}

const GREEN = (seed) => leafColor({ upper: [62, 104, 52], under: [100, 136, 82], vein: [120, 156, 88], veins: 5, seed });

const leaf = (variant) => ({
  surfaces: feather({ length: 44, pairs: 7, reach: (v) => mix(17, 11, v), width: () => 5.2, leaflet: { teeth: 0.22, toothCount: 7 }, sway: variant ? 3 : -3, color: GREEN(variant), stalk: [104, 128, 66], from: 0.16 }),
  left: 22, right: 22, top: 58, bottom: 3, tilt: 0.1,
});

export const marigold = {
  name: "Marigold",
  depth: [0.5, 1],
  paintings: {
    flower: { count: 6, draw: flower },
    bud: { count: 3, draw: (variant) => closedBud({ color: COLORS[variant].middle, length: 13, radius: 5.5 }) },
    bare: { count: 1, draw: () => bareHead({ radius: 5.5, color: [150, 118, 66] }) },
    petal: { count: 3, draw: (variant) => loosePetal(petalColor({ ...COLORS[variant], lines: 0.1 }), 10, 8) },
    leaf: { count: 2, draw: leaf },
    stem: { count: 2, draw: (variant) => ({ surfaces: [straightStem({ length: 100, thickness: [2.7, 1.7], colors: [[120, 112, 66], [108, 138, 72]], seed: variant + 4, glow: 0.4 })], left: 5, right: 5, top: 101, bottom: 1 }) },
    base: {
      count: 3,
      draw: (variant) => groundwork({ size: 54, seed: variant * 4 + 31, root: { count: 11, reach: 38, thickness: 1.8, color: [184, 160, 122], top: 5 } }, crown({ width: 4.6, rise: 12, color: [132, 112, 76], tint: [112, 118, 68], seed: variant })),
    },
  },
  grow(random) {
    const color = Math.floor(random.next() * 3);
    return {
      base: { painting: "base", variant: Math.floor(random.next() * 3) },
      stems: Array.from({ length: 6 }, (_, i) => {
        const angle = mix(-0.75, 0.75, (i * 0.618 + 0.5) % 1);
        return {
          x: angle * 7, y: -13, angle, length: random.between(64, 102) * (1 - Math.abs(angle) * 0.2), curve: -angle * 0.7 + random.between(-0.15, 0.15), look: { painting: "stem", variant: i % 2 }, width: 1, steps: 4, flex: 0.95,
          head: { painting: "flower", variant: color + 3 * Math.floor(random.next() * 2), scale: random.between(0.78, 1), nod: random.between(-0.2, 0.2), bud: { painting: "bud", variant: color }, bare: { painting: "bare", variant: 0 }, petal: { painting: "petal", variant: color } },
          leaves: Array.from({ length: 4 }, (_, k) => ({ painting: "leaf", variant: k % 2, at: 0.08 + k * 0.2, angle: (k % 2 ? 1 : -1) * random.between(0.8, 1.25), scale: random.between(0.62, 0.86), behind: k % 2 === i % 2 })),
        };
      }),
    };
  },
};
