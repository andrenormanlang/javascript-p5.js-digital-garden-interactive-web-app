import { expect, test } from "bun:test";
import { GardenTime, lightAt } from "../public/js/light.js";
import { makeRandom } from "../public/js/random.js";
import { WEATHERS, Weather } from "../public/js/weather.js";

const DAY = { night: 0, sunshine: 1 };
const NIGHT = { night: 1, sunshine: 0 };
const run = (weather, seconds, light) => {
  for (let i = 0; i < seconds * 10; i++) weather.move(0.1, light);
};
const at = (hours, minutes = 0) => () => new Date(2027, 0, 2, hours, minutes);

test("the light never jumps, not even at midnight", () => {
  const values = (hour) => {
    const { top, middle, low, tint, night, sun, moon } = lightAt(hour);
    return [...[...top, ...middle, ...low].map((value) => value / 255), ...tint, night, sun.shine, moon.shine];
  };
  for (let hour = 0; hour < 24; hour += 0.01) {
    const [now, next] = [values(hour), values(hour + 0.01)];
    now.forEach((value, i) => {
      expect(Number.isFinite(value)).toBe(true);
      expect(Math.abs(value - next[i])).toBeLessThan(0.05);
    });
  }
});

test("the sun shines by day, the moon by night, and clouds cover both", () => {
  expect(lightAt(13).sun.shine).toBe(1);
  expect(lightAt(13).moon.shine).toBe(0);
  expect(lightAt(1).sun.shine).toBe(0);
  expect(lightAt(1).moon.shine).toBe(1);
  expect(lightAt(13, { cloud: 1 }).sun.shine).toBeLessThan(0.1);
  expect(lightAt(13, { cloud: 1, storm: 1 }).tint[1]).toBeLessThan(lightAt(13, { cloud: 1 }).tint[1]);
});

test("Garden Time follows the clock until another hour is chosen", () => {
  const time = new GardenTime(at(14, 30));
  expect(time.hour).toBe(14.5);
  time.choose(3);
  expect(time.hour).toBeCloseTo(3);
  expect(time.own).toBe(false);
  time.choose(null);
  expect(time.hour).toBe(14.5);
  expect(time.own).toBe(true);
});

test("the shown hour takes the short way over midnight", () => {
  const time = new GardenTime(at(23));
  time.move(0);
  time.choose(1);
  for (let i = 0; i < 600; i++) {
    const hour = time.move(1 / 60);
    expect(hour >= 23 - 1e-6 || hour <= 1 + 1e-6).toBe(true);
  }
  expect(time.move(0)).toBeCloseTo(1, 1);
});

test("the weather changes by itself and stays what the visitor chose", () => {
  const weather = new Weather(makeRandom(3));
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    run(weather, 10, DAY);
    seen.add(weather.kind);
    Object.values(weather.air).forEach((value) => expect(value).toBeGreaterThanOrEqual(0));
  }
  expect([...seen].sort()).toEqual(Object.keys(WEATHERS).sort());
  weather.choose("fog");
  run(weather, 1200, DAY);
  expect(weather.kind).toBe("fog");
  expect(weather.air.fog).toBeGreaterThan(0.95);
  weather.choose(null);
  run(weather, 130, DAY);
  expect(weather.kind).not.toBe("fog");
});

test("a rainbow comes when the sun returns after rain, and goes again", () => {
  const weather = new Weather(makeRandom(3));
  weather.choose("sun");
  run(weather, 30, DAY);
  expect(weather.rainbow).toBeLessThan(0.01);
  weather.choose("rain");
  run(weather, 40, { night: 0, sunshine: 0.1 });
  expect(weather.rainbow).toBeLessThan(0.01);
  weather.choose("sun");
  run(weather, 30, DAY);
  expect(weather.rainbow).toBeGreaterThan(0.8);
  run(weather, 90, DAY);
  expect(weather.rainbow).toBeLessThan(0.05);
});

test("rain at night brings no rainbow", () => {
  const weather = new Weather(makeRandom(3));
  weather.choose("rain");
  run(weather, 40, NIGHT);
  weather.choose("sun");
  run(weather, 30, NIGHT);
  expect(weather.rainbow).toBeLessThan(0.01);
});

test("an aurora comes on some clear nights, never by day or through clouds", () => {
  const weather = new Weather(makeRandom(8));
  weather.choose("sun");
  let nights = 0;
  for (let i = 0; i < 60; i++) {
    run(weather, 30, DAY);
    expect(weather.aurora).toBeLessThan(0.01);
    run(weather, 30, NIGHT);
    if (weather.aurora > 0.9) nights++;
  }
  expect(nights).toBeGreaterThan(12);
  expect(nights).toBeLessThan(45);
  weather.choose("storm");
  run(weather, 60, NIGHT);
  expect(weather.aurora).toBeLessThan(0.01);
});
