import { expect, test } from "bun:test";
import { lightAt } from "../public/js/light.js";
import { RECORDINGS, closeLoop, loudness } from "../public/js/nature.js";
import { Plant } from "../public/js/plant.js";
import { SPECIES } from "../public/js/species/index.js";
import { Passes, VOICES, pitch } from "../public/js/voice.js";
import { WEATHERS } from "../public/js/weather.js";

const noteOf = (hertz) => Math.round(69 + 12 * Math.log2(hertz / 440));
const plants = Object.keys(SPECIES).flatMap((species) => Array.from({ length: 20 }, (_, seed) => new Plant({ species, across: 0.5, depth: 0.5, seed: seed * 7 })));
const mixAt = (hour, kind, pouring = false) => {
  const { air } = WEATHERS[kind];
  const light = lightAt(hour, air);
  return loudness({ air, night: light.night, sunshine: light.sun.shine, hour, pouring });
};

test("every species has a voice", () => {
  expect(Object.keys(VOICES).sort()).toEqual(Object.keys(SPECIES).sort());
});

test("at every hour all plants share one scale of five notes, in a pleasant range", () => {
  for (let hour = 0; hour < 24; hour += 0.5) {
    const pitches = plants.map((plant) => pitch(plant, hour));
    expect(new Set(pitches.map((hertz) => noteOf(hertz) % 12)).size).toBeLessThanOrEqual(5);
    expect(Math.min(...pitches)).toBeGreaterThan(100);
    expect(Math.max(...pitches)).toBeLessThan(1100);
  }
});

test("taller plants sound lower", () => {
  expect(pitch({ tall: 280, seed: 3 }, 12)).toBeLessThan(pitch({ tall: 150, seed: 3 }, 12));
  expect(pitch({ tall: 150, seed: 3 }, 12)).toBeLessThan(pitch({ tall: 60, seed: 3 }, 12));
});

test("one pass of the hand plays one note, and a second pass plays another", () => {
  const passes = new Passes();
  const touch = [{ plant: "rose", strength: 1 }];
  const count = (touched, frames) => Array.from({ length: frames }, () => passes.next(touched, 1 / 60).length).reduce((a, b) => a + b);
  expect(count(touch, 40)).toBe(1);
  expect(count([], 5) + count(touch, 10)).toBe(0); // Only a short gap
  expect(count([], 20) + count(touch, 10)).toBe(1);
});

test("the sounds follow the weather and the hour", () => {
  for (const kind in WEATHERS) {
    for (let hour = 0; hour < 24; hour++) for (const level of Object.values(mixAt(hour, kind))) expect(level >= 0 && level <= 1).toBe(true);
  }
  expect(mixAt(13, "sun").birds).toBeGreaterThan(0.8);
  expect(mixAt(13, "sun").rain).toBe(0);
  expect(mixAt(13, "sun").crickets).toBe(0);
  expect(mixAt(13, "storm").birds).toBe(0);
  expect(mixAt(13, "storm").rain).toBe(1);
  expect(mixAt(13, "wind").gale).toBeGreaterThan(mixAt(13, "wind").breeze);
  expect(mixAt(6.5, "sun").dawn).toBeGreaterThan(0.8);
  expect(mixAt(0.5, "sun").crickets).toBeGreaterThan(0.9);
  expect(mixAt(0.5, "sun").birds).toBe(0);
  expect(mixAt(13, "sun", true).water).toBe(1);
});

test("a loop ends where it begins", () => {
  const samples = Float32Array.from({ length: 2000 }, (_, i) => Math.sin(i * 0.05) + (i > 1000 ? 0.4 : 0));
  const before = samples.slice();
  closeLoop(samples, 200, 1900, 2000);
  expect(samples[1899]).toBeCloseTo(samples[199], 5);
  expect(samples.slice(0, 1800)).toEqual(before.slice(0, 1800));
  const steps = Array.from({ length: 99 }, (_, i) => Math.abs(samples[1801 + i] - samples[1800 + i]));
  expect(Math.max(...steps)).toBeLessThan(0.1);
});

test("every recording is in the project and credited", async () => {
  const credits = Object.keys(RECORDINGS).length ? await Bun.file(new URL("../CREDITS.md", import.meta.url)).text() : "";
  for (const { file } of Object.values(RECORDINGS)) {
    expect(await Bun.file(new URL(`../public/assets/sounds/${file}`, import.meta.url)).exists()).toBe(true);
    expect(credits).toContain(file);
  }
});
