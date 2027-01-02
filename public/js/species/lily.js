import { OUTLINES, body, leafColor, plain, sheet, straightStem, tube } from "../paint/shapes.js";
import { makeRandom, mix, noise, smooth } from "../random.js";
import { crown } from "./base.js";
import { AWAY, GOLDEN, bareHead, groundwork, loosePetal } from "./parts.js";

const COLORS = [
  { heart: [206, 44, 106], edge: [252, 226, 232], spot: [140, 16, 62] },
  { heart: [226, 92, 20], edge: [248, 150, 52], spot: [84, 26, 18] },
  { heart: [226, 226, 160], edge: [254, 252, 244], spot: null },
];

// A stripe down the middle and dark freckles near the throat
const tepalColor = ({ heart, edge, spot }, seed) => (u, v, back, out) => {
  const stripe = smooth(0.75, 0.05, Math.abs(u)) * smooth(1, 0.55, v);
  const k = (back ? 0.94 : 1) * (0.95 + noise(u * 11 + seed, v * 2) * 0.1);
  const freckle = spot && !back && noise(u * 7 + seed * 3, v * 22 + seed) > 0.76 ? smooth(0.72, 0.5, v) * 0.85 : 0;
  for (let i = 0; i < 3; i++) out[i] = mix(mix(edge[i], heart[i], stripe * (back ? 0.5 : 0.9)) * k, spot ? spot[i] : 0, freckle);
};

function flower(variant) {
  const random = makeRandom(variant * 27 + 12);
  const color = COLORS[variant % 3];
  const tepals = Array.from({ length: 6 }, (_, i) =>
    sheet({
      azimuth: 0.4 + (i / 6) * Math.PI * 2, length: random.between(43, 48), width: i % 2 ? 21 : 16, open: [0.5, 1.6 + random.between(-0.1, 0.15)], bend: 1.1, curl: 0.75, outline: (v) => OUTLINES.leaf(Math.min(1, v * 0.94 + 0.05)),
      fold: 0.12, ruffle: 2.4, ruffles: 4, radius: 1.5, seed: random.next() * 50, nu: 18, nv: 30, color: tepalColor(color, random.next() * 50), glow: 0.6,
    })
  );
  const stamens = Array.from({ length: 6 }, (_, i) => {
    const a = 0.9 + (i / 6) * Math.PI * 2;
    const path = (v) => [Math.cos(a) * v * v * 15, v * 32, Math.sin(a) * v * v * 15];
    const end = path(1);
    return [
      tube({ path, thickness: () => 0.5, nu: 6, nv: 10, color: plain([196, 210, 150]), glow: 0.5 }),
      body({ origin: [end[0] - Math.sin(a) * 4, end[1], end[2] + Math.cos(a) * 4], direction: [Math.sin(a), 0.1, -Math.cos(a)], length: 8, radius: 1.5, nu: 8, nv: 6, color: plain([164, 78, 26]) }),
    ];
  }).flat();
  const pistil = [tube({ path: (v) => [0, v * 36, 0], thickness: () => 0.75, nu: 6, nv: 4, color: plain([170, 192, 120]) }), body({ origin: [0, 35, 0], direction: [0, 1, 0], length: 3, radius: 2, nu: 9, nv: 5, color: plain([138, 108, 122]) })];
  return { surfaces: [...tepals, ...stamens, ...pistil], left: 50, right: 50, top: 50, bottom: 50, tilt: [0.95, 0.7, 1.15][Math.floor(variant / 3) % 3] };
}

const bud = (variant) => ({
  surfaces: [
    body({
      origin: [0, 0, 0], direction: [0, 1, 0], length: 38, radius: 5.6, nu: 24, nv: 18, profile: (v) => Math.sin(Math.PI * v ** 0.8) ** 0.6 * mix(0.75, 1, v),
      color: (u, v, back, out) => {
        const groove = 0.84 + 0.16 * Math.abs(Math.cos(u * Math.PI * 1.5));
        for (let i = 0; i < 3; i++) out[i] = mix([148, 174, 102][i], COLORS[variant].edge[i], smooth(0.15, 0.9, v) * 0.75) * groove;
      },
      glow: 0.3,
    }),
  ],
  left: 9, right: 9, top: 41, bottom: 2, tilt: 0.15,
});

// Many narrow leaves stand around the stem, all the way up
function stem(variant) {
  const random = makeRandom(variant + 62);
  const length = 210;
  const leaves = Array.from({ length: 34 }, (_, i) => {
    const v = 0.05 + (i / 34) * 0.84;
    return sheet({
      azimuth: i * GOLDEN, length: mix(44, 20, v) * random.between(0.85, 1.1), width: mix(9.5, 6.5, v), open: [0.75, 1.7], outline: OUTLINES.leaf, cup: 0.25, origin: [0, v * length, 0], radius: 1.5, seed: i, nu: 8, nv: 14,
      color: leafColor({ upper: [66, 112, 54], under: [110, 146, 86], vein: [128, 162, 92], veins: 0.01, seed: i }), glow: 0.5, gloss: 0.1,
    });
  });
  return { surfaces: [straightStem({ length, thickness: [3.3, 2.1], colors: [[112, 126, 74], [110, 146, 78]], seed: variant, glow: 0.4 }), ...leaves], left: 42, right: 42, top: length + 2, bottom: 12, tilt: 0.12 };
}

// Scales of the bulb around the foot of the stem
const scales = (x, z, seed) =>
  Array.from({ length: 9 }, (_, i) =>
    sheet({ azimuth: i * GOLDEN + seed, length: 15 - i * 0.5, width: 11, open: [0.95, -0.35], bend: 0.6, wrap: 0.9, outline: OUTLINES.leaf, radius: 6 - i * 0.5, origin: [x, 1, z], nu: 8, nv: 10, color: plain([216, 190, 146], 0.16), glow: 0.3 })
  );

export const lily = {
  name: "Lily",
  depth: [0.1, 0.8],
  paintings: {
    flower: { count: 9, draw: flower },
    bud: { count: 3, draw: bud },
    bare: { count: 1, draw: () => bareHead({ radius: 4.2, color: [156, 170, 100] }) },
    petal: { count: 3, draw: (variant) => loosePetal(tepalColor(COLORS[variant], 2), 27, 11) },
    stalk: { count: 1, draw: () => ({ surfaces: [straightStem({ length: 27, thickness: [1.5, 1.4], colors: [[112, 142, 80], [122, 152, 88]], glow: 0.4 })], left: 3, right: 3, top: 28, bottom: 1 }) },
    stem: { count: 3, draw: stem },
    base: {
      count: 3,
      draw: (variant) => {
        const seed = variant * 5 + 61;
        return groundwork({ size: 60, seed, root: { count: 9, reach: 38, thickness: 1.8, color: [206, 182, 142], top: 4 } }, [[-11, 2], [11, 5]].flatMap(([x, z], i) => [crown({ x, z, width: 3.6, rise: 15, color: [150, 132, 92], tint: [112, 128, 72], seed: seed + i }), ...scales(x, z, i)]));
      },
    },
  },
  grow(random) {
    const color = Math.floor(random.next() * 3);
    const face = () => color + 3 * Math.floor(random.next() * 3);
    return {
      base: { painting: "base", variant: Math.floor(random.next() * 3) },
      stems: [-11, 11].map((x, i) => {
        const angle = x * 0.008 + random.between(-0.05, 0.05);
        const head = (scale, nod, extra) => ({ painting: "flower", variant: face(), scale, nod, bud: { painting: "bud", variant: color }, bare: { painting: "bare", variant: 0 }, petal: { painting: "petal", variant: color }, ...extra });
        return {
          x, y: -15, angle, length: random.between(168, 226), curve: random.between(-0.15, 0.15), look: { painting: "stem", variant: (i + color) % 3 }, width: 0.92, steps: 6, flex: 0.7,
          head: head(random.between(0.8, 0.95), random.between(-0.2, 0.2)),
          // More flowers stand lower, on both sides of the stem
          side: [-1, 1].slice(0, 1 + (i % 2)).map((side) => head(random.between(0.66, 0.8), side * 0.75, { at: random.between(0.84, 0.9), stalk: { painting: "stalk", variant: 0 }, out: 26 })),
          leaves: [],
        };
      }),
    };
  },
};
