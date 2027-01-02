import { expect, test } from "bun:test";
import { paintPixels } from "../public/js/paint/painter.js";
import { ANIMALS } from "../public/js/paint/animals.js";
import { Plant } from "../public/js/plant.js";
import { makeRandom } from "../public/js/random.js";
import { MOST_INVENTED, pack, unpack } from "../public/js/save.js";
import { PARENTS, cross } from "../public/js/species/cross.js";
import { OWN, SPECIES, learn } from "../public/js/species/index.js";
import { CHOICES, COLORS, RANGES, readRecipe } from "../public/js/species/recipe.js";
import { voiceOf } from "../public/js/voice.js";
import { SCHEMA } from "../src/server/services/aiPlantGenerator.js";

const NOW = 1_800_000_000_000;
const GOOD = { name: "Dusk Bell", flower: "bell", petal: "round", stem: "curved", leaves: "basal", voice: "bell", petals: 6, layers: 2, height: 150, size: 1, heart: "#ffeeaa", color: "#8060c0", edge: "#C0A0F0" };
const recipe = (number, changes) => readRecipe({ ...GOOD, ...changes }, `invented-t${number}`);

test("a recipe is checked before the garden uses it", () => {
  expect(recipe(1)).toEqual({ ...GOOD, id: "invented-t1", edge: "#c0a0f0" });
  // Numbers outside the limits are pulled back, and extra parts are dropped
  expect(recipe(1, { height: 9000, petals: 5.6, evil: "x" })).toEqual({ ...GOOD, id: "invented-t1", edge: "#c0a0f0", height: 260, petals: 6 });
  for (const bad of [{ flower: "toString" }, { petal: undefined }, { height: "150" }, { size: NaN }, { color: "red" }, { color: "url(x)" }, { name: "  " }, { name: 7 }]) expect(recipe(1, bad)).toBeNull();
  for (const id of ["rose", "__proto__", "invented-", "invented-<b>", undefined]) expect(readRecipe(GOOD, id)).toBeNull();
  for (const nothing of [null, undefined, "x", [], 4]) expect(readRecipe(nothing, "invented-t1")).toBeNull();
  expect(recipe(1, { name: "A\n\tvery  long name that never seems to end at all" }).name).toBe("A very long name that never");
});

test("the AI is asked for exactly what the garden can draw", () => {
  const { properties } = SCHEMA;
  for (const [part, values] of Object.entries(CHOICES)) expect(properties[part].enum).toEqual(values);
  for (const [part, [min, max]] of Object.entries(RANGES)) expect(properties[part]).toMatchObject({ minimum: min, maximum: max });
  expect(Object.keys(properties).sort()).toEqual(["name", ...Object.keys(CHOICES), ...Object.keys(RANGES), ...COLORS].sort());
});

test("every kind of invented flower can be painted and planted", () => {
  let number = 100;
  for (const flower of CHOICES.flower) {
    for (const petal of CHOICES.petal) {
      const made = recipe(++number, { flower, petal, stem: CHOICES.stem[number % 3], leaves: CHOICES.leaves[number % 4], voice: CHOICES.voice[number % 4], size: number % 2 ? 1.4 : 0.6, height: number % 2 ? 260 : 60 });
      learn(made);
      const { paintings } = SPECIES[made.id];
      for (const { count, draw } of Object.values(paintings)) {
        const picture = draw(count - 1);
        const { width, height, data } = paintPixels({ ...picture, scale: 0.6 });
        expect(data.some((value) => value > 0)).toBe(true);
        // Nothing may be cut off at the edges of the picture
        let cut = 0;
        for (let y = 0; y < height; y++) for (const x of [0, width - 1]) if (data[(y * width + x) * 4 + 3] > 120) cut++;
        for (let x = 0; x < width; x++) if (data[x * 4 + 3] > 120) cut++;
        expect(cut).toBeLessThan(3);
      }
      const plant = new Plant({ species: made.id, across: 0.5, depth: 0.5, seed: number });
      plant.pose(1);
      for (const { points, look, leaves, heads } of plant.stems) {
        for (const point of points) expect(Number.isFinite(point.x + point.y + point.angle)).toBe(true);
        for (const part of [look, ...leaves, ...heads, ...heads.flatMap(({ bud, bare, petal: one }) => [bud, bare, one])]) expect(part.variant).toBeLessThan(paintings[part.painting].count);
      }
      expect(voiceOf(made.id).loud).toBeGreaterThan(0);
    }
  }
});

test("a cross is a valid species with something of both parents", () => {
  const names = new Set();
  for (let seed = 1; seed < 200; seed++) {
    const mixed = readRecipe(cross(makeRandom(seed)), "invented-x");
    const [a, b] = mixed.name.split(" × ").map((name) => Object.values(PARENTS).find((parent) => parent.name === name));
    expect(a).not.toBe(b);
    expect([a.color, b.color].sort()).toEqual([mixed.color, mixed.edge].sort());
    names.add(mixed.name);
  }
  expect(names.size).toBeGreaterThan(40);
  expect(cross(makeRandom(3), "rose").name).toStartWith("Rose × ");
  expect(cross(makeRandom(3), "fern").name).toContain(" × ");
  for (const [id, { name }] of Object.entries(PARENTS)) expect(SPECIES[id].name).toBe(name);
  expect(OWN).toHaveLength(12);
});

test("invented species are saved: the newest twelve, and those that still grow", () => {
  const all = Array.from({ length: 20 }, (_, i) => recipe(200 + i));
  const plant = { species: all[1].id, across: 0.5, depth: 0.5, seed: 1, age: 10, moisture: 1 };
  const saved = unpack(pack([plant], NOW, all), NOW);
  expect(saved.plants).toEqual([plant]);
  expect(saved.invented).toEqual([all[1], ...all.slice(-MOST_INVENTED)]);
  // A damaged recipe takes its plants with it, and nothing else
  const text = JSON.stringify({ version: 1, savedAt: NOW, invented: [{ ...all[0], color: "x" }, null, all[2]], plants: [{ ...plant, species: all[0].id }, { ...plant, species: all[2].id }] });
  expect(unpack(text, NOW)).toEqual({ invented: [all[2]], plants: [{ ...plant, species: all[2].id }] });
});

test("the animals can be painted", () => {
  for (const { count, draw } of Object.values(ANIMALS.paintings)) {
    for (let variant = 0; variant < count; variant++) expect(paintPixels({ ...draw(variant), scale: 2 }).data.some((value) => value > 0)).toBe(true);
  }
});
