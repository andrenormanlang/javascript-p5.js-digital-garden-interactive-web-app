// Parts that several species share

import { OUTLINES, body, plain, sheet, tube } from "../paint/shapes.js";
import { mix, noise, smooth } from "../random.js";
import { GROUND_TILT, pebbles, roots, soil } from "./base.js";

export const GOLDEN = 2.39996;
export const AWAY = -Math.PI / 2; // The direction of a leaf that shows its upper side

// Bare soil with pebbles and roots, and whatever grows out of it
export function groundwork({ size, seed, stones = 11, root, top = 66 }, ...growing) {
  return {
    surfaces: [soil({ size, seed }), ...roots({ seed, size, ...root }), ...pebbles({ count: stones, size, seed }), ...growing.flat()],
    left: size + 3, right: size + 3, top, bottom: size * 0.42 + 13, tilt: GROUND_TILT,
  };
}

// The heart of a daisy or sunflower: florets in the spiral that real flowers use
export function disc({ count, radius, dome, size, height = 0, color }) {
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    const a = i * GOLDEN;
    const r = radius * Math.sqrt(t);
    const lean = Math.sqrt(t) * 0.6;
    return body({
      origin: [Math.cos(a) * r, height + dome * (1 - t), Math.sin(a) * r], direction: [Math.cos(a) * lean, 1, Math.sin(a) * lean],
      length: size * 2.1, radius: size, nu: 6, nv: 4, color: plain(color(t, i), 0.08),
    });
  });
}

// A closed bud in green leaves with the colour of the flower at its tip
export function closedBud({ color, green = [104, 138, 72], length = 15, radius = 5 }) {
  const petals = Array.from({ length: 5 }, (_, i) =>
    sheet({ azimuth: i * GOLDEN, length, width: radius * 2.3, open: [0.55, -0.5], bend: 0.7, wrap: 1, round: 0.3, radius: radius * 0.3, nu: 10, nv: 10, color: plain(color, 0.14), glow: 0.5 })
  );
  const leaves = Array.from({ length: 6 }, (_, i) =>
    sheet({ azimuth: (i / 6) * Math.PI * 2, length: length * 0.72, width: radius * 1.3, open: [0.75, -0.25], bend: 0.7, outline: OUTLINES.leaf, wrap: 0.8, radius: radius * 0.45, nu: 6, nv: 10, color: plain(green, 0.14), glow: 0.3 })
  );
  return { surfaces: [...petals, ...leaves, cup(radius * 0.75, green)], left: radius * 2 + 2, right: radius * 2 + 2, top: length + 4, bottom: radius + 4, tilt: 0.25 };
}

// The green cup under a flower
export const cup = (radius, green = [104, 138, 72], length = radius * 1.5) =>
  body({ origin: [0, -length * 0.7, 0], direction: [0, 1, 0], length, radius, color: plain(green, 0.12), nu: 14, nv: 8 });

// What stays when the petals have fallen
export function bareHead({ radius = 5, color = [136, 128, 76], green = [112, 138, 76] }) {
  const leaves = Array.from({ length: 8 }, (_, i) =>
    sheet({ azimuth: (i / 8) * Math.PI * 2, length: radius * 1.9, width: radius * 0.8, open: [1.1, 1.7], outline: OUTLINES.leaf, radius: radius * 0.4, nu: 5, nv: 8, color: plain(green, 0.14), glow: 0.3 })
  );
  return {
    surfaces: [cup(radius, green), ...disc({ count: 40, radius: radius * 0.9, dome: radius * 0.6, size: radius * 0.16, color: () => color }), ...leaves],
    left: radius * 2.8, right: radius * 2.8, top: radius * 2.4, bottom: radius * 2.4, tilt: 0.7,
  };
}

// One petal that falls to the ground
export const loosePetal = (color, length = 13, width = 11) => ({
  surfaces: [sheet({ azimuth: AWAY, length, width, open: [-0.5, 0.7], cup: 0.35, round: 0.3, origin: [0, -length / 2, 0], nu: 10, nv: 10, color, glow: 0.6 })],
  left: width, right: width, top: length, bottom: length, tilt: 0.5,
});

// The colour of long narrow leaves, with lines from foot to tip
export const striped = ([r, g, b], lines = 9, seed = 1) => (u, v, back, out) => {
  const k = (0.9 + 0.1 * Math.cos(u * lines * 3.1)) * (0.88 + noise(u * 2 + seed, v * 5 + seed) * 0.26) * (back ? 1.1 : 1) + smooth(0.1, 0, Math.abs(u)) * 0.1;
  out[0] = r * k;
  out[1] = g * k;
  out[2] = b * k;
};

// Leaflets in pairs along a stalk, like the leaf of a marigold or a fern
export function feather({ length, pairs, leaflet, reach, width, angle = 1.1, sway = 0, color, stalk, thickness = [1, 0.5], from = 0.15 }) {
  const path = (v) => [Math.sin(v * 2) * sway, v * length, v * v * length * 0.06];
  const surfaces = [tube({ path, thickness: (v) => mix(thickness[0], thickness[1], v), color: plain(stalk, 0.1), nu: 8, nv: 24 })];
  for (let i = 0; i < pairs; i++) {
    const v = mix(from, 0.985, i / (pairs - 1));
    for (const side of [-1, 1]) {
      const size = reach(v);
      surfaces.push(
        sheet({
          azimuth: AWAY + side * 0.25, length: size, width: width(v), open: [0.1, 0.65], outline: OUTLINES.leaf, origin: path(v),
          turn: side * mix(angle, angle * 0.5, v ** 3), seed: i * 3 + side, nu: 8, nv: 24, color, glow: 0.5, ...leaflet,
        })
      );
    }
  }
  return surfaces;
}
