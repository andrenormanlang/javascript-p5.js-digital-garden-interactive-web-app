import { expect, test } from "bun:test";
import { patiently } from "../src/server/services/gemini.js";

const failing = (status, times) => {
  const ask = async () => {
    ask.calls++;
    if (ask.calls <= times) throw Object.assign(new Error("no"), { status });
    return "plant";
  };
  ask.calls = 0;
  return ask;
};

test("a busy AI is asked again", async () => {
  const ask = failing(503, 2);
  expect(await patiently(ask, [1, 1])).toBe("plant");
  expect(ask.calls).toBe(3);
});

test("an AI that stays busy ends in the error", async () => {
  const ask = failing(503, 9);
  await expect(patiently(ask, [1, 1])).rejects.toThrow("no");
  expect(ask.calls).toBe(3);
});

test("other errors, such as a spent quota, are not repeated", async () => {
  const ask = failing(429, 1);
  await expect(patiently(ask, [1, 1])).rejects.toThrow("no");
  expect(ask.calls).toBe(1);
});
