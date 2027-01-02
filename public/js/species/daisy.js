import { OUTLINES, leafColor, petalColor, sheet, straightStem } from "../paint/shapes.js";
import { makeRandom, mix } from "../random.js";
import { crown } from "./base.js";
import { AWAY, bareHead, closedBud, cup, disc, groundwork, loosePetal } from "./parts.js";

const WHITE = { base: [226, 226, 196], middle: [248, 247, 238], edge: [255, 254, 248], back: [226, 226, 222] };

function flower(variant) {
  const random = makeRandom(variant * 9 + 2);
  const rays = Array.from({ length: 23 }, (_, i) =>
    sheet({
      azimuth: (i / 23) * Math.PI * 2 + random.between(-0.05, 0.05), length: random.between(19, 23), width: random.between(6, 7.4), open: [1.2 + (i % 2) * 0.12, 1.5 + random.between(-0.1, 0.22)],
      round: 0.16, cup: -0.22, notch: 0.07, radius: 6.5, seed: random.next() * 40, nu: 10, nv: 12, color: petalColor({ ...WHITE, lines: 0.07, seed: i }), glow: 0.5,
    })
  );
  const heart = disc({ count: 130, radius: 8, dome: 4, size: 0.72, height: 0.6, color: (t) => [mix(214, 246, t), mix(170, 192, t), mix(40, 48, t)] });
  return { surfaces: [...rays, ...heart, cup(6.5)], left: 32, right: 32, top: 30, bottom: 30, tilt: [0.75, 1, 0.55][variant % 3] };
}

const leaf = (random, options) =>
  sheet({
    outline: (v) => OUTLINES.leaf(v ** 1.7) * 0.92 + 0.1 * (1 - v), teeth: 0.17, toothCount: 9, fold: -0.15, seed: random.next() * 30, nu: 10, nv: 40, glow: 0.4,
    color: leafColor({ upper: [74, 112, 54], under: [118, 148, 92], vein: [138, 166, 98], veins: 5, seed: random.next() * 30 }), ...options,
  });

function base(variant) {
  const seed = variant * 6 + 12;
  const random = makeRandom(seed);
  const leaves = Array.from({ length: 22 }, (_, i) =>
    leaf(random, { azimuth: i * 2.4, length: random.between(22, 36), width: random.between(9, 12), open: [0.4 + random.next() * 0.5, 1.35], origin: [Math.cos(i * 2.4) * 5, 7, Math.sin(i * 2.4) * 4] })
  );
  return groundwork({ size: 54, seed, root: { count: 9, reach: 36, thickness: 1.9, color: [172, 148, 112], top: 4 } }, crown({ width: 5, rise: 7, color: [140, 120, 84], tint: [104, 128, 70], seed }), leaves);
}

export const daisy = {
  name: "Daisy",
  depth: [0.45, 1],
  paintings: {
    flower: { count: 3, draw: flower },
    bud: { count: 1, draw: () => closedBud({ color: [240, 238, 214], length: 9, radius: 4.6 }) },
    bare: { count: 1, draw: () => bareHead({ radius: 6, color: [190, 156, 62] }) },
    petal: { count: 1, draw: () => loosePetal(petalColor({ ...WHITE, lines: 0.06 }), 14, 6) },
    leaf: { count: 2, draw: (variant) => ({ surfaces: [leaf(makeRandom(variant + 3), { azimuth: AWAY, length: 24, width: 8, open: [0.1, 0.9] })], left: 9, right: 9, top: 26, bottom: 3, tilt: 0.1 }) },
    stem: { count: 2, draw: (variant) => ({ surfaces: [straightStem({ length: 110, thickness: [1.9, 1.3], colors: [[104, 128, 68], [120, 148, 82]], seed: variant, glow: 0.4 })], left: 4, right: 4, top: 111, bottom: 1 }) },
    base: { count: 3, draw: base },
  },
  grow(random) {
    const count = 6 + Math.floor(random.next() * 3);
    return {
      base: { painting: "base", variant: Math.floor(random.next() * 3) },
      stems: Array.from({ length: count }, (_, i) => {
        const angle = mix(-0.5, 0.5, (i * 0.618 + 0.3) % 1);
        return {
          x: angle * 14, y: -10, angle, length: random.between(66, 118), curve: -angle * 0.5 + random.between(-0.2, 0.2), look: { painting: "stem", variant: i % 2 }, width: 1, steps: 4, flex: 1.3,
          head: { painting: "flower", variant: Math.floor(random.next() * 3), scale: random.between(0.78, 1), nod: random.between(-0.25, 0.25), bud: { painting: "bud", variant: 0 }, bare: { painting: "bare", variant: 0 }, petal: { painting: "petal", variant: 0 } },
          leaves: [{ painting: "leaf", variant: i % 2, at: random.between(0.15, 0.4), angle: random.pick([-0.8, 0.8]), scale: random.between(0.6, 0.9), behind: i % 2 === 0 }],
        };
      }),
    };
  },
};
