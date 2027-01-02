import { OUTLINES, leafColor, petalColor, plain, sheet, straightStem, tube } from "../paint/shapes.js";
import { makeRandom, mix, smooth } from "../random.js";
import { crown } from "./base.js";
import { AWAY, bareHead, closedBud, cup, disc, groundwork, loosePetal } from "./parts.js";

const COLORS = [
  { base: [214, 128, 12], middle: [244, 178, 22], edge: [252, 208, 58], back: [232, 178, 52] },
  { base: [140, 48, 18], middle: [206, 104, 24], edge: [238, 166, 44], back: [214, 130, 48] },
];
const GREEN = [98, 130, 62];

function flower(variant) {
  const random = makeRandom(variant * 15 + 4);
  const color = COLORS[variant % 2];
  const rays = [0, 1].flatMap((ring) =>
    Array.from({ length: 20 }, (_, i) =>
      sheet({
        azimuth: ((i + ring * 0.5) / 20) * Math.PI * 2 + random.between(-0.07, 0.07), length: random.between(27, 34), width: random.between(10, 12.5),
        open: [1.05 + ring * 0.25, 1.45 + ring * 0.15 + random.between(-0.2, 0.2)], outline: (v) => OUTLINES.leaf(Math.min(1, v * 0.9 + 0.07)), cup: 0.28, ruffle: 1.6, radius: 17,
        seed: random.next() * 60, nu: 10, nv: 18, color: petalColor({ ...color, lines: 0.14, seed: random.next() * 60 }), glow: 0.75,
      })
    )
  );
  const leaves = Array.from({ length: 16 }, (_, i) =>
    sheet({ azimuth: (i / 16) * Math.PI * 2 + 0.1, length: 24, width: 9, open: [1.5, 1.9], outline: OUTLINES.leaf, radius: 13, nu: 6, nv: 10, color: plain(GREEN, 0.15), glow: 0.4 })
  );
  const heart = disc({
    count: 300, radius: 20, dome: 5, size: 1.05, height: 1,
    color: (t, i) => {
      const k = smooth(0.25, 0.75, t);
      const glowing = t > 0.72 && i % 3 === 0;
      return glowing ? [212, 142, 40] : [mix(112, 66, k), mix(104, 40, k), mix(48, 24, k)];
    },
  });
  return { surfaces: [...rays, ...leaves, ...heart, cup(16, GREEN, 15)], left: 56, right: 56, top: 54, bottom: 54, tilt: [1.1, 1.25, 0.9, 1.15][variant] };
}

// A wide heart-shaped leaf on a stalk of its own
function leaf(variant) {
  const random = makeRandom(variant + 21);
  const stalk = (v) => [0, v * 20, 0];
  return {
    surfaces: [
      tube({ path: stalk, thickness: () => 1.5, color: plain([126, 150, 84], 0.1), nu: 8, nv: 6, glow: 0.3 }),
      sheet({
        azimuth: AWAY + random.between(-0.4, 0.4), length: 58, width: 50, open: [0.1, 1.15 + random.between(-0.2, 0.2)], outline: (v) => Math.sin(Math.PI * v ** 0.58) ** 0.75, fold: -0.2, teeth: 0.07, toothCount: 15, ruffle: 3, origin: stalk(0.97),
        seed: variant * 7, nu: 20, nv: 60, color: leafColor({ upper: [84, 122, 54], under: [126, 154, 92], vein: [158, 180, 104], veins: 6, seed: variant * 4 }), glow: 0.6,
      }),
    ],
    left: 32, right: 32, top: 78, bottom: 4, tilt: 0.1,
  };
}

const WOOD = [158, 140, 98];

export const sunflower = {
  name: "Sunflower",
  soft: 0.6,
  depth: [0, 0.5],
  paintings: {
    flower: { count: 4, draw: flower },
    bud: { count: 1, draw: () => closedBud({ color: [230, 180, 40], green: GREEN, length: 24, radius: 11 }) },
    bare: { count: 1, draw: () => bareHead({ radius: 15, color: [92, 72, 46], green: GREEN }) },
    petal: { count: 2, draw: (variant) => loosePetal(petalColor({ ...COLORS[variant], lines: 0.12 }), 22, 9) },
    leaf: { count: 3, draw: leaf },
    stem: { count: 2, draw: (variant) => ({ surfaces: [straightStem({ length: 260, thickness: [5.6, 3.6], colors: [[120, 138, 76], [126, 152, 84]], seed: variant + 8, rough: 0.1, glow: 0.3 })], left: 8, right: 8, top: 261, bottom: 2 }) },
    base: {
      count: 2,
      draw: (variant) => groundwork({ size: 64, seed: variant * 8 + 21, root: { count: 9, reach: 48, thickness: 3.8, color: WOOD, top: 9 } }, crown({ width: 6.4, rise: 24, color: WOOD, tint: [124, 138, 78], seed: variant })),
    },
  },
  grow(random) {
    const color = random.next() < 0.72 ? 0 : 1;
    return {
      base: { painting: "base", variant: Math.floor(random.next() * 2) },
      stems: [1, 0.68].slice(0, random.next() < 0.55 ? 2 : 1).map((size, n) => {
        const angle = n ? random.pick([-0.3, 0.3]) : random.between(-0.05, 0.05);
        return {
          x: angle * 10, y: -18, angle, length: random.between(252, 300) * size, curve: -angle * 0.8 + random.between(-0.1, 0.1), look: { painting: "stem", variant: n }, width: size, steps: 6, flex: 0.55,
          head: { painting: "flower", variant: color + 2 * Math.floor(random.next() * 2), scale: size * random.between(0.92, 1.05), nod: random.between(-0.15, 0.15), bud: { painting: "bud", variant: 0 }, bare: { painting: "bare", variant: 0 }, petal: { painting: "petal", variant: color } },
          leaves: Array.from({ length: 7 }, (_, k) => ({
            painting: "leaf", variant: k % 3, at: 0.14 + k * 0.115, angle: (k % 2 ? 1 : -1) * random.between(1, 1.45), scale: mix(0.95, 0.5, k / 6) * size, behind: k % 3 === 1,
          })),
        };
      }),
    };
  },
};
