// The slow changes in a plant: drying, drooping and flowering. Plants never die.

import { clamp, smooth } from "./random.js";

const DRY_SECONDS = 720; // From just watered to completely dry
const DROOPS_BELOW = 0.4;

export const dry = (moisture, seconds, thirst = 1) => clamp(moisture - (seconds * thirst) / DRY_SECONDS);

// 0 stands upright, 1 hangs down
export const drooping = (moisture) => 1 - smooth(0.04, DROOPS_BELOW, moisture);

// After an absence a plant is thirsty, but the visitor never finds a garden that hangs down
export const dryWhileAway = (moisture, seconds, thirst) => Math.max(Math.min(moisture, 0.3), dry(moisture, seconds, thirst));

const STAGES = [
  ["open", 0.64],
  ["falling", 0.65],
  ["bare", 0.82],
  ["bud", 0.94],
  ["opening", 1],
];

// The stage of a flower at an age in seconds, and how much of that stage has passed (0 to 1)
export function bloomAt(age, { period, offset }) {
  const t = ((age + offset) % period) / period;
  let from = 0;
  for (const [stage, until] of STAGES) {
    if (t < until) return { stage, part: (t - from) / (until - from) };
    from = until;
  }
  return { stage: "open", part: 0 };
}

// Every flower has its own rhythm; most of them are open when the garden starts
export function bloomRhythm(random) {
  const period = random.between(340, 620);
  return { period, offset: period * (random.next() < 0.8 ? random.next() * 0.6 : random.next()) };
}
