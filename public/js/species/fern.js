import { leafColor, plain, tube } from "../paint/shapes.js";
import { makeRandom, mix, smooth } from "../random.js";
import { crown } from "./base.js";
import { feather, groundwork } from "./parts.js";

// A frond: two rows of cut leaflets that are longest below the middle
function frond(variant) {
  const length = 170;
  return {
    surfaces: feather({
      length, pairs: 24, from: 0.13, angle: 1.32, stalk: [126, 120, 66], thickness: [1.7, 0.5],
      reach: (v) => 40 * smooth(0.04, 0.34, v) * (1 - v ** 1.5) + 2, width: (v) => mix(8.6, 3.2, v),
      leaflet: { lobes: 0.55, lobeCount: 9, nu: 8, nv: 46, seed: variant * 3 },
      color: leafColor({ upper: [[78, 128, 50], [92, 142, 58]][variant % 2], under: [126, 162, 88], vein: [150, 178, 92], veins: 9, seed: variant }),
    }),
    left: 44, right: 44, top: length + 6, bottom: 2, tilt: 0.1,
  };
}

// A young frond, still rolled up
function fiddlehead() {
  const path = (v) => {
    const k = smooth(0, 0.45, v);
    if (v < 0.45) return [0, k * 34, 0];
    const t = (v - 0.45) / 0.55;
    const r = mix(7.5, 0.8, t ** 0.8);
    const a = Math.PI - t * 13;
    return [7.5 + Math.cos(a) * r, 34 + Math.sin(a) * r, t * 1.5];
  };
  return { surfaces: [tube({ path, thickness: (v) => mix(2, 1.1, v), rough: 0.25, nu: 12, nv: 110, color: plain([140, 156, 76], 0.25, 9), glow: 0.3 })], left: 5, right: 17, top: 45, bottom: 2, tilt: 0.1 };
}

const SCALES = [116, 76, 44];

export const fern = {
  name: "Fern",
  thirst: 1.4,
  depth: [0.25, 1],
  paintings: {
    frond: { count: 2, draw: frond },
    young: { count: 1, draw: fiddlehead },
    base: {
      count: 3,
      draw: (variant) => groundwork({ size: 58, seed: variant * 5 + 81, root: { count: 12, reach: 36, thickness: 1.7, color: [92, 66, 46], top: 5 } },
        Array.from({ length: 7 }, (_, i) => crown({ x: Math.cos(i * 2.4) * i * 1.3, z: Math.sin(i * 2.4) * i, width: 3.2, rise: 13, lean: Math.cos(i * 2.4) * 0.5, color: SCALES, tint: [124, 112, 60], seed: variant * 7 + i }))),
    },
  },
  grow(random) {
    const fronds = Array.from({ length: 10 }, (_, i) => {
      const spread = mix(-1, 1, (i * 0.618 + 0.25) % 1);
      return {
        x: spread * 8, y: -12, angle: spread * 0.55, length: random.between(104, 160), curve: spread * random.between(0.75, 1.25) + random.between(-0.15, 0.15),
        look: { painting: "frond", variant: i % 2 }, width: random.between(0.72, 0.95), steps: 6, flex: 1, leaves: [],
      };
    });
    const young = Array.from({ length: 2 }, (_, i) => ({
      x: i ? 6 : -5, y: -9, angle: i ? 0.2 : -0.15, length: random.between(36, 52), look: { painting: "young", variant: 0 }, width: 1, steps: 1, flex: 0.5, leaves: [],
    }));
    return { base: { painting: "base", variant: Math.floor(random.next() * 3) }, stems: [...fronds, ...young] };
  },
};
