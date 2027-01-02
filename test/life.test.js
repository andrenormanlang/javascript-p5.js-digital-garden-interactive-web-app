import { expect, test } from "bun:test";
import { bloomAt, dry, dryWhileAway, drooping } from "../public/js/life.js";
import { Plant } from "../public/js/plant.js";
import { MOST_PLANTS, pack, unpack } from "../public/js/save.js";

const rose = { species: "rose", across: 0.3, depth: 0.5, seed: 4, age: 100, moisture: 0.9 };
const NOW = 1_800_000_000_000;

test("a watered plant stands upright and a dry one hangs down, but never below dry", () => {
  expect(drooping(1)).toBe(0);
  expect(drooping(0.5)).toBe(0);
  expect(drooping(0)).toBe(1);
  expect(dry(0.1, 100000)).toBe(0);
  expect(dry(1, 60, 1.4)).toBeLessThan(dry(1, 60, 0.6));
});

test("water brings a dry plant back", () => {
  const plant = new Plant({ ...rose, moisture: 0 });
  plant.complete = true;
  expect(plant.droop).toBe(1);
  plant.water();
  for (let i = 0; i < 600; i++) plant.move(1 / 60, () => 0, null, null);
  expect(plant.droop).toBeLessThan(0.01);
});

test("a flower goes through all stages in order and blooms again", () => {
  const rhythm = { period: 400, offset: 30 };
  const seen = [];
  for (let age = 0; age < 800; age++) {
    const { stage, part } = bloomAt(age, rhythm);
    expect(part).toBeGreaterThanOrEqual(0);
    expect(part).toBeLessThanOrEqual(1);
    if (seen.at(-1) !== stage) seen.push(stage);
  }
  const round = ["open", "falling", "bare", "bud", "opening"];
  expect(seen).toEqual([...round, ...round, "open"]);
});

test("a saved garden comes back the same", () => {
  expect(unpack(pack([rose], NOW), NOW).plants).toEqual([rose]);
});

test("the time away counts, but leaves plants only a little thirsty", () => {
  const [plant] = unpack(pack([rose], NOW), NOW + 86_400_000).plants;
  expect(plant.age).toBe(100 + 86400);
  expect(plant.moisture).toBe(0.3);
  expect(dryWhileAway(0.1, 1e9)).toBe(0.1);
});

test("a clock that was set back does no harm", () => {
  expect(unpack(pack([rose], NOW), NOW - 5000).plants).toEqual([rose]);
});

test("damaged or foreign data never breaks the garden", () => {
  for (const text of [null, "", "nonsense", "{}", "null", "[]", '{"version":9,"plants":[]}', '{"version":1,"plants":[null,3]}']) {
    expect(unpack(text, NOW)).toBeNull();
  }
  const bad = [{ ...rose, species: "constructor" }, { ...rose, species: "cactus" }, { ...rose, seed: "x" }, { ...rose, age: null }];
  expect(unpack(JSON.stringify({ version: 1, savedAt: NOW, plants: [...bad, rose] }), NOW).plants).toEqual([rose]);
  expect(unpack(pack(Array(200).fill(rose), NOW), NOW).plants).toHaveLength(MOST_PLANTS);
});
