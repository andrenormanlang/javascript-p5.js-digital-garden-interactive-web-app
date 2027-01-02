// The Nature Sounds: which recordings there are, and how loud each one is at any moment

import { clamp, mix, smooth } from "./random.js";

// Recordings in public/assets/sounds. loop is the length in seconds of the part that repeats;
// the files go on a little longer, so that the seam cannot be heard.
// The sources are in CREDITS.md.
export const RECORDINGS = {
  rain: { file: "rain.mp3", loop: 24, level: 0.5 },
  breeze: { file: "breeze.mp3", loop: 28, level: 0.45 },
  gale: { file: "gale.mp3", loop: 30, level: 0.5 },
  birds: { file: "birds.mp3", loop: 38, level: 0.35 },
  dawn: { file: "dawn.mp3", loop: 38, level: 0.4 },
  crickets: { file: "crickets.mp3", loop: 24, level: 0.28 },
  water: { file: "water.mp3", loop: 9, level: 0.4 },
  bees: { file: "bees.mp3", loop: 4, level: 0.3 },
  thunder1: { file: "thunder1.mp3", level: 0.55 },
  thunder2: { file: "thunder2.mp3", level: 0.5 },
  thunder3: { file: "thunder3.mp3", level: 0.55 },
  owl: { file: "owl.mp3", level: 0.14 },
};

const SEAM = 0.05; // Seconds

// Lets the last moment of a loop fade into what comes before its first, because compressed files
// never repeat exactly. samples is one channel; start and end are positions in it.
export function closeLoop(samples, start, end, rate) {
  const length = Math.min(start, Math.round(SEAM * rate));
  for (let i = 1; i <= length; i++) {
    const at = end - length + i - 1;
    samples[at] = mix(samples[at], samples[start - length + i - 1], i / length);
  }
}

// How loud every loop is, 0 to 1
export function loudness({ air, night, sunshine, hour, pouring, bees = 0 }) {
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
    bees: clamp(bees),
  };
}
