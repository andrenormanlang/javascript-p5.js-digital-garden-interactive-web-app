// The Nature Sounds: which recordings there are, and how loud each one is at any moment

import { clamp, smooth } from "./random.js";

// Recordings in public/assets/sounds. loop is the length in seconds of the part that repeats;
// the files go on a little longer, so that the seam cannot be heard.
// The sources are in CREDITS.md.
export const RECORDINGS = {};

// How loud every loop is, 0 to 1
export function loudness({ air, night, sunshine, hour, pouring }) {
  const day = 1 - night;
  const dry = 1 - smooth(0.05, 0.4, air.rain);
  const still = 1 - smooth(1.3, 2.4, air.wind);
  const early = smooth(4.5, 5.6, hour) * smooth(9, 7.5, hour);
  const gale = smooth(1.3, 2.6, air.wind);
  const birds = dry * (0.35 + 0.65 * still) * (1 - 0.5 * air.fog);
  return {
    rain: clamp(air.rain) ** 0.7,
    breeze: clamp(0.22 + 0.3 * (air.wind - 0.3)) * (1 - gale),
    gale,
    birds: birds * day * (1 - early) * (0.6 + 0.4 * sunshine),
    dawn: birds * early,
    crickets: night * dry * still,
    water: pouring ? 1 : 0,
  };
}
