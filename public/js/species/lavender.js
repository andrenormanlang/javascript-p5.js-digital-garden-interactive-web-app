import { OUTLINES, body, plain, sheet, straightStem } from "../paint/shapes.js";
import { makeRandom, mix, noise } from "../random.js";
import { GROUND_TILT, crown, pebbles, roots, soil } from "./base.js";

const COLORS = [
  { cup: [156, 130, 200], flower: [204, 178, 246] },
  { cup: [130, 118, 200], flower: [172, 160, 246] },
];

const leafLook = (random) => ({
  color: (u, v, back, out) => {
    const k = 0.86 + noise(u * 3 + random, v * 6) * 0.26 + (Math.abs(u) < 0.14 ? 0.1 : 0);
    const [r, g, b] = back ? [164, 178, 152] : [126, 148, 116];
    out[0] = r * k;
    out[1] = g * k;
    out[2] = b * k;
  },
  glow: 0.8,
});

// Rings of small cups on one stalk; some of them carry an open floret
export function lavenderSpike(variant) {
  const random = makeRandom(variant * 29 + 6);
  const color = COLORS[variant % COLORS.length];
  const surfaces = [
    body({ origin: [0, -2, 0], direction: [0, 1, 0], length: 56, radius: 0.9, profile: () => 1, nu: 6, nv: 4, color: plain([122, 138, 104]) }),
  ];
  const rings = 11;
  for (let ring = 0; ring < rings; ring++) {
    const t = ring / (rings - 1);
    // The lowest ring sits apart from the others, as on a real plant
    const y = ring === 0 ? 1 : 10 + Math.pow(t, 0.95) * 40;
    const count = ring === 0 ? 6 : Math.round(mix(11, 6, t));
    const size = mix(1, 0.72, t);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.7 + random.between(-0.15, 0.15);
      const up = mix(0.95, 2.4, t) * random.between(0.7, 1.35);
      const height = y + random.between(-1.6, 1.6);
      const l = Math.hypot(1, up);
      const direction = [Math.cos(a) / l, up / l, Math.sin(a) / l];
      const tone = random.between(0.8, 1.2);
      const length = 7.4 * size;
      surfaces.push(
        body({
          origin: [Math.cos(a) * 0.8, height, Math.sin(a) * 0.8], direction, length, radius: 1.8 * size, nu: 8, nv: 6,
          profile: (v) => mix(0.55, 1, Math.sin(Math.PI * Math.min(0.86, v * 0.8 + 0.06))), color: plain(color.cup.map((c) => c * tone), 0.16), glow: 0.9,
        })
      );
      if (random.next() < 0.5) {
        const mouth = direction.map((value, k) => value * length * 0.92 + [Math.cos(a) * 0.8, height, Math.sin(a) * 0.8][k]);
        for (const turn of [-0.75, 0.75, 2.5]) {
          surfaces.push(
            sheet({
              azimuth: a + turn, length: 3.6 * size, width: 3.3 * size, open: [0.9, 1.5], origin: mouth, nu: 5, nv: 5, cup: 0.2,
              color: plain(color.flower.map((c) => Math.min(255, c * tone)), 0.1), glow: 0.5,
            })
          );
        }
      }
    }
  }
  return { surfaces, left: 13, right: 13, top: 60, bottom: 5, tilt: 0.28 };
}

// Lavender is a small shrub: a twisted woody foot under a cushion of narrow grey leaves
function foliage(variant, front) {
  const random = makeRandom(variant * 9 + 4);
  return Array.from({ length: 330 }, () => {
    const a = random.next() * Math.PI * 2;
    const ring = Math.sqrt(random.next());
    return {
      front: Math.sin(a) * ring > 0.25,
      leaf: sheet({
        azimuth: a + random.between(-0.4, 0.4), length: random.between(11, 19), width: random.between(1.8, 2.7),
        open: [0.1 + ring * 0.75 * random.between(0.5, 1.2), 0.3 + ring * random.between(0.7, 1.3)], outline: OUTLINES.narrow, cup: -0.3, nu: 3, nv: 6,
        origin: [Math.cos(a) * ring * 36, 15 + (1 - ring * ring) * 24 * random.between(0.45, 1.05), Math.sin(a) * ring * 22],
        ...leafLook(random.next() * 30),
      }),
    };
  }).filter((entry) => entry.front === front).map((entry) => entry.leaf);
}

// The leaves in front of the flower stems
export const lavenderFront = (variant) => ({ surfaces: foliage(variant, true), left: 66, right: 66, top: 76, bottom: 36, tilt: GROUND_TILT });

export function lavenderBase(variant) {
  const seed = variant * 9 + 4;
  const size = 70;
  const WOOD = [154, 134, 112];
  const branches = [-0.85, -0.45, 0, 0.42, 0.8].map((lean, i) =>
    crown({ x: lean * 9, z: 5 - Math.abs(lean) * 5, width: 3.3, rise: 19 - Math.abs(lean) * 5, lean, color: WOOD, tint: [126, 128, 98], seed: seed + i })
  );
  return {
    surfaces: [
      soil({ size, seed }),
      ...roots({ count: 7, reach: 54, thickness: 4.2, color: WOOD, seed, size, top: 6 }),
      ...pebbles({ count: 14, size, seed }),
      ...branches,
      ...foliage(variant, false),
    ],
    left: size + 4, right: size + 4, top: 76, bottom: 40, tilt: GROUND_TILT,
  };
}

// The stem carries a few pairs of narrow leaves near its foot
export function lavenderStem(variant) {
  const random = makeRandom(variant + 50);
  const leaves = [0.05, 0.17, 0.33].flatMap((v) =>
    [-1, 1].map((side) =>
      sheet({
        azimuth: -Math.PI / 2 + side * 0.4, length: random.between(15, 22) * (1 - v * 0.6), width: 3, open: [0.1, 0.6], outline: OUTLINES.narrow,
        turn: side * random.between(0.35, 0.65), origin: [0, v * 100, 0], nu: 4, nv: 10, ...leafLook(variant + v),
      })
    )
  );
  return {
    surfaces: [straightStem({ length: 100, thickness: [1.5, 1], colors: [[122, 140, 102], [132, 150, 114]], seed: variant, glow: 0.5 }), ...leaves],
    left: 17, right: 17, top: 101, bottom: 1,
  };
}

export const lavender = {
  name: "Lavender",
  depth: [0.35, 1],
  soft: 0.6,
  thirst: 0.6, // It is used to dry ground
  paintings: {
    spike: { count: 6, draw: lavenderSpike },
    stem: { count: 3, draw: lavenderStem },
    base: { count: 3, draw: lavenderBase },
    front: { count: 3, draw: lavenderFront },
  },
  grow(random) {
    const color = Math.floor(random.next() * 2);
    const variant = Math.floor(random.next() * 3);
    const count = 19 + Math.floor(random.next() * 5);
    return {
      base: { painting: "base", variant },
      front: { painting: "front", variant },
      stems: Array.from({ length: count }, (_, i) => {
        const spread = ((i * 0.618 + 0.3) % 1) * 2 - 1;
        return {
          x: spread * 21, y: -30 - (1 - spread * spread) * 7, angle: spread * 0.52 + random.between(-0.06, 0.06),
          length: random.between(72, 112) * (1 - Math.abs(spread) * 0.16), curve: -spread * 0.2 + random.between(-0.12, 0.12),
          look: { painting: "stem", variant: i % 3 }, width: 1, steps: 3, flex: 1.15,
          head: { painting: "spike", variant: color + 2 * Math.floor(random.next() * 3), scale: random.between(0.72, 1), nod: 0 },
          leaves: [],
        };
      }),
    };
  },
};
