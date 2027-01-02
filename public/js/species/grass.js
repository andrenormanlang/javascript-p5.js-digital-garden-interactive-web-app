import { body, plain, sheet, straightStem, tube } from "../paint/shapes.js";
import { makeRandom, mix, smooth } from "../random.js";
import { crown } from "./base.js";
import { AWAY, groundwork, striped } from "./parts.js";

const blade = (variant) => ({
  surfaces: [
    sheet({
      azimuth: AWAY + [0.5, -0.4, 0.1][variant], length: 170, width: 7.5, open: [0, 0.35], outline: (v) => Math.min(1, v * 9 + 0.5) * (1 - v ** 2.2), fold: 0.3, ruffle: 0.8, seed: variant, nu: 8, nv: 40,
      color: striped([[128, 154, 74], [146, 162, 84], [112, 144, 76]][variant], 5, variant), glow: 0.7,
    }),
  ],
  left: 20, right: 20, top: 172, bottom: 1, tilt: 0.05,
});

// A feathery plume of hundreds of small seeds on a thin stalk
function plume(variant) {
  const random = makeRandom(variant + 92);
  const length = 230;
  const color = [[206, 178, 138], [184, 146, 142]][variant % 2];
  const surfaces = [straightStem({ length: length * 0.97, thickness: [1.2, 0.5], colors: [[146, 160, 88], [190, 170, 116]], seed: variant, glow: 0.5 })];
  for (let i = 0; i < 300; i++) {
    const t = random.next();
    const y = length * mix(0.64, 0.99, t);
    const a = random.next() * Math.PI * 2;
    const reach = 9 * Math.sin(Math.PI * mix(0.12, 0.93, t)) * random.between(0.35, 1);
    const tone = random.between(0.82, 1.16);
    const from = [Math.cos(a) * reach, y + reach * 0.5, Math.sin(a) * reach];
    const direction = [Math.cos(a) * 0.5, 0.9, Math.sin(a) * 0.5];
    surfaces.push(body({ origin: from, direction, length: 4.4, radius: 0.8, nu: 5, nv: 4, color: plain(color.map((c) => c * tone), 0.08), glow: 0.9 }));
    if (i % 2) surfaces.push(tube({ path: (v) => from.map((value, n) => value + direction[n] * (4 + v * 6)), thickness: () => 0.17, nu: 3, nv: 2, color: plain([232, 214, 180], 0.05), glow: 1 }));
  }
  return { surfaces, left: 15, right: 15, top: length + 9, bottom: 1, tilt: 0.1, ink: 0.14 };
}

export const grass = {
  name: "Tall grass",
  depth: [0.05, 0.8],
  paintings: {
    blade: { count: 3, draw: blade },
    plume: { count: 2, draw: plume },
    base: {
      count: 3,
      draw: (variant) => {
        const seed = variant * 6 + 91;
        const random = makeRandom(seed);
        const stubs = Array.from({ length: 46 }, () => {
          const a = random.next() * Math.PI * 2;
          const r = Math.sqrt(random.next());
          return sheet({ azimuth: a, length: random.between(16, 32), width: 3.4, open: [0.1 + r * 0.3, 0.5 + r * 0.7], outline: (v) => 1 - v ** 2, origin: [Math.cos(a) * r * 15, 4, Math.sin(a) * r * 10], nu: 4, nv: 8, color: striped(random.pick([[150, 156, 84], [184, 166, 108], [124, 146, 72]]), 4, a), glow: 0.5 });
        });
        return groundwork({ size: 56, seed, root: { count: 16, reach: 38, thickness: 1.25, color: [196, 174, 128], top: 4 } }, crown({ width: 9, rise: 8, color: [158, 138, 92], tint: [150, 146, 84], seed }), stubs);
      },
    },
  },
  grow(random) {
    const blades = Array.from({ length: 17 }, (_, i) => {
      const spread = mix(-1, 1, (i * 0.618 + 0.4) % 1);
      return { x: spread * 13, y: -8, angle: spread * 0.4 + random.between(-0.05, 0.05), length: random.between(92, 168), curve: spread * random.between(0.5, 1.3), look: { painting: "blade", variant: i % 3 }, width: random.between(0.75, 1.05), steps: 4, flex: 1.5, leaves: [] };
    });
    const variant = Math.floor(random.next() * 2);
    const plumes = Array.from({ length: 6 }, (_, i) => {
      const spread = mix(-1, 1, (i * 0.618 + 0.1) % 1);
      return { x: spread * 9, y: -8, angle: spread * 0.24, length: random.between(182, 246), curve: spread * random.between(0.2, 0.55), look: { painting: "plume", variant }, width: random.between(0.85, 1.05), steps: 6, flex: 1.5, leaves: [] };
    });
    return { base: { painting: "base", variant: Math.floor(random.next() * 3) }, stems: [...plumes, ...blades] };
  },
};
