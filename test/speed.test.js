import { expect, test } from "bun:test";
import { makePace } from "../public/js/pace.js";
import { crop } from "../public/js/paint/painter.js";

const run = (pace, rate, seconds) => {
  let detail;
  for (let i = 0; i < rate * seconds; i++) detail = pace(1 / rate);
  return detail;
};

test("cropping keeps every visible pixel and says how much it cut", () => {
  const data = new Uint8ClampedArray(6 * 5 * 4);
  const show = (x, y, alpha) => data.set([x, y, 7, alpha], (y * 6 + x) * 4);
  show(2, 1, 255);
  show(4, 3, 9);
  const cut = crop({ width: 6, height: 5, data });
  expect([cut.x, cut.y, cut.width, cut.height]).toEqual([2, 1, 3, 3]);
  expect([...cut.data.slice(0, 4)]).toEqual([2, 1, 7, 255]);
  expect([...cut.data.slice(-4)]).toEqual([4, 3, 7, 9]);
});

test("an empty picture stays as it is", () => {
  expect(crop({ width: 2, height: 2, data: new Uint8ClampedArray(16) }).width).toBe(2);
});

test("a fast device keeps full sharpness, a slow one loses some, step by step", () => {
  expect(run(makePace(), 60, 30)).toBe(1);
  const pace = makePace();
  expect(run(pace, 40, 3)).toBe(0.75);
  expect(run(pace, 60, 20)).toBe(0.75);
  expect(run(pace, 20, 30)).toBe(0.6);
});

test("a phone that saves power and a page that was hidden are not slow", () => {
  expect(run(makePace(), 30, 30)).toBe(1);
  const pace = makePace();
  for (let i = 0; i < 20; i++) {
    run(pace, 60, 1);
    expect(pace(40)).toBe(1);
  }
});
