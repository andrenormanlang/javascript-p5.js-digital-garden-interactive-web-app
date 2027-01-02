// Draws the species of a recipe, from the same petals, leaves and soil as the garden's own

import { OUTLINES, body, leafColor, petalColor, plain, sheet, straightStem, tube } from "../paint/shapes.js";
import { makeRandom, mix, smooth } from "../random.js";
import { crown } from "./base.js";
import { AWAY, GOLDEN, bareHead, closedBud, cup, disc, groundwork, loosePetal } from "./parts.js";

const rgb = (code) => [1, 3, 5].map((i) => parseInt(code.slice(i, i + 2), 16));
const towards = (a, b, t) => a.map((value, i) => mix(value, b[i], t));
const PALE = [250, 246, 232];

// The form of one petal; wide is its width for a length of 1
const PETALS = {
  round: { wide: 0.86, round: 0.4, cup: 0.12, notch: 0.03 },
  pointed: { wide: 0.5, outline: OUTLINES.leaf, fold: 0.12 },
  long: { wide: 0.3, round: 0.16, cup: -0.2, notch: 0.05 },
  ruffled: { wide: 0.96, round: 0.28, ruffle: 4.5, ruffles: 4, notch: 0.1 },
};

export function makeSpecies(recipe) {
  const { id, name, flower, petal, stem, leaves, petals, layers, height, size } = recipe;
  const own = [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 99991, 7); // The same for every drawing of this species
  const [heart, middle, edge] = [recipe.heart, recipe.color, recipe.edge].map(rgb);
  const { wide, ...form } = PETALS[petal];
  const character = makeRandom(own);
  const green = character.pick([[84, 122, 62], [98, 130, 88], [70, 108, 66], [112, 134, 72]]);
  const narrow = character.next() < 0.45;
  const toothed = character.next() < 0.5;

  const color = (seed, darker = 1) => petalColor({ base: towards(middle, heart, 0.45).map((c) => c * darker), middle: middle.map((c) => c * darker), edge, back: towards(middle, PALE, 0.2), lines: 0.1, seed });
  const onePetal = (random, options) => sheet({ ...form, width: options.length * wide, seed: random.next() * 50, nu: 14, nv: 16, glow: 0.6, color: color(random.next() * 50), ...options });

  // A small flower that looks at the visitor
  const floret = (random, [x, y, z], reach, count = Math.min(petals, 7)) => [
    ...Array.from({ length: count }, (_, i) =>
      onePetal(random, { azimuth: AWAY, length: reach, width: Math.max(reach * wide, (reach * 3.4) / count), open: [0.16, 0.5], origin: [x, y, z + (i % 2) * 0.3], turn: (i / count) * Math.PI * 2 + random.between(-0.1, 0.1), nu: 7, nv: 8 })
    ),
    body({ origin: [x, y, z - 0.6], direction: [0, 0, 1], length: reach * 0.42, radius: reach * 0.2, color: plain(heart, 0.15), nu: 8, nv: 5 }),
  ];

  const paintHead = {
    // Rings of petals around a small heart
    single(random) {
      const rings = Array.from({ length: layers }, (_, ring) => {
        const t = layers === 1 ? 0 : ring / (layers - 1); // 0 is the outer ring
        const count = Math.max(4, Math.round((petals / layers) * mix(1.25, 0.8, t)));
        const length = 30 * size * mix(1, 0.6, t);
        return Array.from({ length: count }, (_, i) =>
          onePetal(random, {
            azimuth: ((i + (ring % 2) * 0.5) / count) * Math.PI * 2 + random.between(-0.08, 0.08), length: length * random.between(0.94, 1.06), width: Math.max(length * wide, (length * 4.6) / count),
            open: [mix(0.8, 0.15, t), mix(1.42, 0.55, t) + random.between(-0.08, 0.12)], radius: mix(3.4, 1.6, t), color: color(random.next() * 50, mix(1, 0.86, t)),
          })
        );
      });
      return [...rings.flat(), ...disc({ count: 46, radius: 4.6 * size, dome: 4, size: 0.85, height: 2, color: (t) => towards(heart, PALE, t * 0.25) }), cup(4.4 * size)];
    },
    // Many rays around a broad heart
    daisy(random) {
      const rings = Math.min(layers, 3);
      const count = Math.max(11, petals);
      const rays = Array.from({ length: count * rings }, (_, i) => {
        const ring = Math.floor(i / count);
        const length = 22 * size * (1 - ring * 0.16);
        return onePetal(random, {
          azimuth: ((i + ring * 0.5) / count) * Math.PI * 2 + random.between(-0.05, 0.05), length: length * random.between(0.92, 1.06), width: Math.min(length * wide, (length * 9) / count), open: [1.2 - ring * 0.25, 1.5 - ring * 0.2 + random.between(-0.1, 0.14)], radius: 7.5 * size, nu: 9, nv: 12,
        });
      });
      return [...rays, ...disc({ count: 150, radius: 9 * size, dome: 4.5, size: 0.8 * size, height: 0.6, color: (t) => towards(heart.map((c) => c * 0.72), heart, t) }), cup(7 * size)];
    },
    // A dome of small flowers on their own stalks
    cluster(random) {
      const count = 7 + layers * 3;
      return Array.from({ length: count }, (_, i) => {
        const t = (i + 0.5) / count;
        const [a, r] = [i * GOLDEN, 21 * size * Math.sqrt(t)];
        const at = [Math.cos(a) * r, 15 * size * (1 - t * 0.75), Math.sin(a) * r * 0.8];
        return [tube({ path: (v) => at.map((value, n) => value * v ** (n === 1 ? 0.8 : 1.3) - (n === 1 ? 5 * (1 - v) : 0)), thickness: () => 0.7, nu: 6, nv: 8, color: plain(green) }), ...floret(random, at, 9.5 * size, Math.min(petals, 6))];
      }).flat();
    },
  }[flower];

  // Flowers that grow along the upper part of the stem belong to its picture
  const paintStem = {
    spike(random) {
      const count = 14 + layers * 4;
      return Array.from({ length: count }, (_, i) => {
        const t = i / (count - 1);
        const side = Math.sin(i * GOLDEN);
        const reach = mix(10.5, 3, t ** 1.3) * size;
        return floret(random, [side * reach * 1.05, mix(0.42, 0.985, t ** 0.95) * height, Math.cos(i * GOLDEN) * 4 + 4], reach, Math.min(petals, 5));
      }).flat();
    },
    bell(random) {
      const count = 5 + layers * 2;
      return Array.from({ length: count }, (_, i) => {
        const t = i / (count - 1);
        const side = i % 2 ? 1 : -1;
        const big = mix(1, 0.5, t) * size * random.between(0.94, 1.06);
        const [x, y, z] = [side * mix(11, 3, t ** 2) * size, mix(0.5, 1, t) * height, 2 + (i % 3)];
        const lip = petal === "pointed" || petal === "long" ? 5.5 : 3.4; // Narrow petals make a wider, star-like mouth
        return [
          tube({ path: (v) => [x * v, y - 3 + Math.sin(v * Math.PI * 0.8) * 5 * big, z * v], thickness: () => 0.8, nu: 6, nv: 8, color: plain(green) }),
          tube({
            path: (v) => [x + side * v * 2.4, y - v * 21 * big, z + v * 2], thickness: (v) => big * (2 + 5.2 * smooth(0, 0.5, v) + lip * smooth(0.74, 1, v)), nu: 22, nv: 20, glow: 0.7,
            color: (u, v, outer, out) => {
              const line = 0.93 + 0.07 * Math.cos(u * Math.PI * 6);
              for (let n = 0; n < 3; n++) out[n] = (outer ? mix(middle[n], edge[n], smooth(0.55, 1, v)) : mix(heart[n], edge[n], smooth(0.3, 1, v) * 0.6)) * line;
            },
          }),
          body({ origin: [x + side * 2, y - 10 * big, z + 1], direction: [side * 0.1, -1, 0.1], length: 12 * big, radius: 1.3 * big, color: plain(heart), nu: 8, nv: 5 }),
          body({ origin: [x, y + 2, z], direction: [0, -1, 0], length: 6 * big, radius: 3 * big, color: plain(green), nu: 10, nv: 6 }),
        ];
      }).flat();
    },
  }[flower];

  const leafSize = leaves === "basal" ? { length: 70, width: narrow ? 13 : 26 } : { length: 42, width: narrow ? 9 : 19 };
  const paintings = {
    leaf: {
      count: 2,
      draw: (variant) => ({
        surfaces: [sheet({ azimuth: AWAY + (variant ? 0.35 : -0.35), ...leafSize, open: [0.08, 0.95], outline: narrow ? OUTLINES.narrow : OUTLINES.leaf, fold: -0.18, teeth: toothed ? 0.14 : 0, toothCount: 11, ruffle: 1.6, seed: own + variant, nu: 14, nv: 44, glow: 0.45, color: leafColor({ upper: green, under: towards(green, PALE, 0.3), vein: towards(green, PALE, 0.42), veins: 6, seed: variant + 2 }) })],
        left: 22, right: 22, top: leafSize.length + 3, bottom: 4, tilt: 0.1,
      }),
    },
    stem: {
      count: 2,
      draw: (variant) => ({
        surfaces: [straightStem({ length: height, thickness: [mix(2, 3.4, height / 260), 1.5], colors: [towards(green, [150, 120, 84], 0.3), towards(green, PALE, 0.16)], seed: variant + 3, glow: 0.4 }), ...(paintStem?.(makeRandom(own + variant * 13)) ?? [])],
        left: paintStem ? 14 + 27 * size : 5, right: paintStem ? 14 + 27 * size : 5, top: height + (paintStem ? 20 : 1), bottom: 2, tilt: paintStem ? 0.1 : 0,
      }),
    },
    base: {
      count: 2,
      draw: (variant) => groundwork({ size: 58, seed: (own % 60) + variant * 3, root: { count: 9, reach: 42, thickness: 2.6, color: [164, 138, 102], top: 5 } }, crown({ width: 5.6, rise: 9, color: [140, 116, 80], tint: green, seed: variant })),
    },
  };
  if (paintHead) {
    const reach = 46 * size;
    Object.assign(paintings, {
      flower: { count: 3, draw: (variant) => ({ surfaces: paintHead(makeRandom(own + variant * 17)), left: reach, right: reach, top: reach, bottom: reach, tilt: flower === "cluster" ? 0.25 : [0.75, 0.95, 0.5][variant] }) },
      bud: { count: 1, draw: () => closedBud({ color: middle, green, length: 15 * size, radius: 5.2 * size }) },
      bare: { count: 1, draw: () => bareHead({ radius: 5 * size, color: towards(heart, [130, 106, 70], 0.6), green }) },
      petal: { count: 1, draw: () => loosePetal(color(3), 15 * size, 15 * size * Math.max(0.4, wide)) },
    });
  }

  const LEAVES = {
    basal: (random) => [-1, 1, -1].map((side, k) => ({ at: 0.01 + k * 0.03, angle: side * random.between(0.4, 0.95), scale: random.between(0.75, 1), behind: k === 0 })),
    alternate: (random) => Array.from({ length: 5 }, (_, k) => ({ at: 0.08 + k * 0.09, angle: (k % 2 ? 1 : -1) * random.between(0.8, 1.2), scale: 1 - k * 0.09, behind: k % 3 === 0 })),
    opposite: (random) => Array.from({ length: 6 }, (_, k) => ({ at: 0.1 + Math.floor(k / 2) * 0.14, angle: (k % 2 ? 1 : -1) * random.between(0.9, 1.15), scale: 1 - Math.floor(k / 2) * 0.13, behind: k % 2 === 0 })),
    whorled: (random) => Array.from({ length: 8 }, (_, k) => ({ at: 0.18 + Math.floor(k / 4) * 0.2, angle: [-1.45, -0.7, 0.7, 1.45][k % 4] + random.between(-0.1, 0.1), scale: 0.85 - Math.floor(k / 4) * 0.15, behind: k % 4 === 1 })),
  };
  const spread = { straight: 0.16, curved: 0.24, branching: 0.62 }[stem];
  const count = (stem === "branching" ? 5 : 3) + (size < 0.85 ? 2 : 0);

  return {
    name, recipe, paintings,
    depth: height > 150 ? [0, 0.6] : [0.4, 1],
    grow(random) {
      return {
        base: { painting: "base", variant: Math.floor(random.next() * 2) },
        stems: Array.from({ length: count }, (_, i) => {
          const angle = mix(-spread, spread, count === 1 ? 0.5 : i / (count - 1)) + random.between(-0.05, 0.05);
          const lean = stem === "curved" ? (Math.sign(angle) || 1) * random.between(0.35, 0.6) : -angle * random.between(0.3, 0.8);
          return {
            x: angle * 16, y: -11, angle, length: height * random.between(0.74, 1) * (1 - Math.abs(angle) * 0.25), curve: lean, look: { painting: "stem", variant: i % 2 }, width: 1, steps: 6, flex: mix(1.25, 0.75, height / 260),
            ...(paintHead && {
              head: { painting: "flower", variant: Math.floor(random.next() * 3), scale: random.between(0.85, 1.05), nod: random.between(-0.2, 0.2), bud: { painting: "bud", variant: 0 }, bare: { painting: "bare", variant: 0 }, petal: { painting: "petal", variant: 0 } },
            }),
            leaves: LEAVES[leaves](random).slice(0, stem === "branching" ? 4 : 8).map((leaf, k) => ({ painting: "leaf", variant: k % 2, ...leaf })),
          };
        }),
      };
    },
  };
}
