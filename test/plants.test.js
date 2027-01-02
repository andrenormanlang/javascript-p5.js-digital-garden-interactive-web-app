import { expect, test } from "bun:test";
import { Plant } from "../public/js/plant.js";
import { paintPixels } from "../public/js/paint/painter.js";
import { makeRandom } from "../public/js/random.js";
import { SPECIES } from "../public/js/species/index.js";
import { pointAt, stemPoints, swing } from "../public/js/stem.js";

const stem = { x: 3, y: -12, angle: 0.2, length: 180, curve: -0.3 };
const lengthOf = (points) =>
  points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);

test("a stem keeps its foot and its length, however far it bends", () => {
  for (const bend of [-1.1, 0, 0.6]) {
    const points = stemPoints(stem, bend);
    expect([points[0].x, points[0].y]).toEqual([3, -12]);
    expect(lengthOf(points)).toBeCloseTo(180, 5);
  }
});

test("pointAt gives the foot and the tip of a stem", () => {
  const points = stemPoints(stem);
  expect(pointAt(points, 0).y).toBeCloseTo(-12, 3);
  expect(pointAt(points, 1).y).toBeCloseTo(points.at(-1).y, 0);
});

test("a pushed stem stays within its limit and comes back to rest", () => {
  const state = { bend: 0, speed: 0 };
  for (let i = 0; i < 20; i++) {
    swing(state, 40, 1.5, 0.05);
    expect(Math.abs(state.bend)).toBeLessThanOrEqual(1.15);
  }
  for (let i = 0; i < 600; i++) swing(state, 0, 1.5, 1 / 60);
  expect(state.bend).toBeCloseTo(0, 2);
});

test("the same seed always grows the same plant", () => {
  for (const { grow } of Object.values(SPECIES)) {
    expect(grow(makeRandom(8))).toEqual(grow(makeRandom(8)));
  }
});

test("plants only ask for paintings that exist", () => {
  for (const { grow, paintings } of Object.values(SPECIES)) {
    for (let seed = 0; seed < 150; seed++) {
      const { base, front, stems } = grow(makeRandom(seed));
      const heads = stems.flatMap((s) => [s.head, ...(s.side ?? [])]).filter(Boolean);
      const parts = [base, front, ...stems.flatMap((s) => [s.look, ...s.leaves]), ...heads.flatMap((h) => [h, h.bud, h.bare, h.petal, h.stalk])];
      for (const part of parts.filter(Boolean)) {
        expect(part.variant).toBeLessThan(paintings[part.painting].count);
      }
    }
  }
});

test("every stem of every species has a real place, upright and drooping", () => {
  for (const species of Object.keys(SPECIES)) {
    for (const moisture of [0, 1]) {
      for (let seed = 1; seed < 12; seed++) {
        const plant = new Plant({ species, across: 0.5, depth: 0.5, seed, moisture });
        plant.pose(1);
        const points = plant.stems.flatMap((stem) => stem.points);
        expect({ species, broken: points.filter(({ x, y, angle }) => !Number.isFinite(x + y + angle)).length }).toEqual({ species, broken: 0 });
      }
    }
  }
});

for (const [name, { paintings }] of Object.entries(SPECIES)) {
  test(`every painting of ${name} shows something and is not cut off at its edges`, () => {
    for (const [painting, { count, draw }] of Object.entries(paintings)) {
      for (let variant = 0; variant < count; variant++) {
        const { width, height, data } = paintPixels({ ...draw(variant), scale: 1 });
        let seen = 0;
        let cut = 0;
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const alpha = data[(y * width + x) * 4 + 3];
            if (alpha > 30) seen++; // The hairs of a dandelion are very fine
            if (alpha < 128) continue;
            if (x === 0 || y === 0 || x === width - 1 || y === height - 1) cut++;
          }
        }
        expect({ painting, variant, seen: seen > 20, cut }).toEqual({ painting, variant, seen: true, cut: 0 });
      }
    }
  }, 30000);
}
