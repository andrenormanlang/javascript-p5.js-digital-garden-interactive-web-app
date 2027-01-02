// The pictures of the Wildlife: a bumblebee from the side and butterfly wings from above

import { clamp, mix, noise, smooth } from "../random.js";
import { OUTLINES, body, plain, sheet, tube } from "./shapes.js";
import { AWAY } from "../species/parts.js";

const DARK = [44, 34, 28];
const GOLD = [226, 166, 42];

// Flies to the right; the flight direction is x
function bee() {
  const fur = (bands) => (u, v, back, out) => {
    const k = 0.8 + noise(u * 22, v * 16) * 0.45;
    const color = bands(v);
    for (let i = 0; i < 3; i++) out[i] = color[i] * k;
  };
  const limb = (...points) => tube({ path: (v) => points[0].map((value, i) => mix(mix(value, points[1][i], clamp(v * 2)), points[2][i], clamp(v * 2 - 1))), thickness: () => 0.32, nu: 5, nv: 8, color: plain(DARK) });
  return {
    surfaces: [
      body({ origin: [0.5, 0.2, 0], direction: [-1, -0.16, 0], length: 11, radius: 4.1, nu: 20, nv: 24, color: fur((v) => (v > 0.82 ? [240, 232, 212] : v > 0.24 && v < 0.5 ? GOLD : DARK)) }),
      body({ origin: [-1.6, 0.6, 0], direction: [1, 0.02, 0], length: 7, radius: 3.7, nu: 20, nv: 16, color: fur((v) => (v > 0.5 ? GOLD : DARK)) }),
      body({ origin: [4.2, 0, 0], direction: [1, -0.25, 0], length: 3.8, radius: 2, nu: 12, nv: 10, color: plain(DARK), gloss: 0.3 }),
      ...[-2, 0.4, 2.8].map((x) => limb([x, -2.4, 2], [x - 1, -4.6, 2.6], [x - 2.2, -5.8, 2.6])),
      limb([7, 0.6, 0.6], [8.6, 2.2, 0.8], [10, 1.8, 0.8]),
    ],
    left: 13, right: 12, top: 6, bottom: 8, ink: 0.15,
  };
}

const beeWing = () => ({
  surfaces: [
    sheet({
      azimuth: AWAY, length: 11, width: 5, open: [0.05, 0.2], outline: OUTLINES.leaf, nu: 10, nv: 16, glow: 1, gloss: 0.2,
      color: (u, v, back, out) => {
        const vein = smooth(0.1, 0.02, Math.abs(Math.abs(u) - 0.45)) * 0.3;
        for (let i = 0; i < 3; i++) out[i] = mix([232, 236, 240][i], 110, vein);
        out[3] = 0.55;
      },
    }),
  ],
  left: 4, right: 4, top: 13, bottom: 2, ink: 0.3,
});

const WINGS = [
  { inner: [150, 62, 26], middle: [232, 120, 34], border: [46, 32, 28], dots: [126, 164, 222], spots: true }, // Tortoiseshell
  { inner: [140, 178, 228], middle: [92, 140, 214], border: [54, 56, 84], dots: [244, 246, 250] }, // Blue
  { inner: [246, 232, 140], middle: [240, 218, 92], border: [232, 196, 76], dots: [226, 140, 50] }, // Brimstone
  { inner: [232, 232, 220], middle: [250, 248, 238], border: [86, 80, 76], dots: [250, 248, 238], tip: true }, // Large white
];

// The wings of the right side, opened flat. The garden mirrors them for the left side.
function wing(variant) {
  const { inner, middle, border, dots, spots, tip } = WINGS[variant];
  const half = (from, to, reach, z, front) => ({
    nu: 26, nv: 20, glow: 0.7,
    at: (u, v) => {
      const a = mix(from, to, (u + 1) / 2);
      const r = reach(a) * v;
      return [Math.cos(a) * r + 0.6, Math.sin(a) * r + (front ? 0.6 : -0.6), z + Math.sin(v * 2.4) * 0.8];
    },
    color: (u, v, back, out) => {
      const wave = 0.03 * Math.sin(u * 14);
      const edge = smooth(0.78, 0.86, v + wave) * (tip ? (front ? smooth(-0.1, 0.5, u) : 0) : 1);
      const vein = smooth(0.13, 0.03, Math.abs(((u * 3.5 + 9) % 1) - 0.5)) * smooth(0.2, 0.5, v) * 0.28;
      const dot = smooth(0.035, 0.02, Math.hypot((((u * 4.5 + 9) % 1) - 0.5) * 0.17, v - 0.91));
      const spot = (spots && front ? smooth(0.1, 0.07, Math.hypot((u - 0.45) * 0.5, v - 0.55)) + smooth(0.08, 0.05, Math.hypot((u + 0.1) * 0.5, v - 0.62)) : 0) || (tip && front ? smooth(0.08, 0.05, Math.hypot((u + 0.2) * 0.5, v - 0.6)) : 0);
      const grain = 0.94 + noise(u * 12 + variant, v * 12) * 0.12;
      for (let i = 0; i < 3; i++) out[i] = mix(mix(mix(inner[i], middle[i], smooth(0.1, 0.6, v)), border[i], clamp(Math.max(edge, spot, vein))), dots[i], dot * edge) * grain;
    },
  });
  const bump = (a, at, width) => Math.exp(-(((a - at) / width) ** 2));
  return {
    surfaces: [half(-1.35, 0.25, (a) => 9 + 5.5 * bump(a, -0.55, 0.6), 0, false), half(-0.08, 1.25, (a) => 9 + 11 * bump(a, 0.72, 0.5), 0.6, true)],
    left: 2, right: 20, top: 20, bottom: 17, ink: 0.4,
  };
}

const butterfly = () => ({
  surfaces: [
    body({ origin: [0, 5, 1], direction: [0, -1, 0], length: 15, radius: 1.3, nu: 10, nv: 14, color: plain([70, 54, 44], 0.25) }),
    ...[-1, 1].map((side) => tube({ path: (v) => [side * v * 3.6, 4.6 + v * 6.5 - v * v * 1.2, 1], thickness: (v) => 0.25 + 0.3 * smooth(0.85, 1, v), nu: 5, nv: 8, color: plain([60, 46, 38]) })),
  ],
  left: 5, right: 5, top: 12, bottom: 12, ink: 0.15,
});

export const ANIMALS = {
  paintings: { bee: { count: 1, draw: bee }, beeWing: { count: 1, draw: beeWing }, wing: { count: 4, draw: wing }, butterfly: { count: 1, draw: butterfly } },
};
