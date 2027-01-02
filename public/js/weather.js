// The Weather: what the air is doing, how it changes, and the Sky Events that follow from it

import { clamp, mix, smooth } from "./random.js";

// Every kind of weather, and where it usually goes next when the visitor leaves it alone
export const WEATHERS = {
  sun: { air: { cloud: 0.2, rain: 0, wind: 1, fog: 0, storm: 0 }, lasts: [150, 300], next: ["wind", "rain", "rain", "fog"] },
  wind: { air: { cloud: 0.5, rain: 0, wind: 2.3, fog: 0, storm: 0 }, lasts: [70, 130], next: ["sun", "sun", "rain"] },
  rain: { air: { cloud: 0.9, rain: 0.55, wind: 1.2, fog: 0.14, storm: 0 }, lasts: [60, 110], next: ["sun", "sun", "sun", "storm"] },
  storm: { air: { cloud: 1, rain: 1, wind: 2.7, fog: 0.1, storm: 1 }, lasts: [45, 75], next: ["rain", "sun"] },
  fog: { air: { cloud: 0.78, rain: 0, wind: 0.35, fog: 1, storm: 0 }, lasts: [70, 120], next: ["sun"] },
};

const CHANGE_SECONDS = 5; // After this time most of a change has happened
const RAINBOW_SECONDS = 75;
const AURORA_CHANCE = 0.45;
const WILD_CHANCE = 1 / 30; // That a Sky Event is a psychedelic one

export class Weather {
  constructor(random, kind = "sun") {
    this.random = random;
    this.kind = kind;
    this.chosen = false;
    this.air = { ...WEATHERS[kind].air };
    this.left = random.between(...WEATHERS[kind].lasts);
    this.wet = 0; // How much rain still hangs in the air, 0 to 1
    this.rainbow = 0;
    this.aurora = 0;
    this.bow = 0; // Seconds that a rainbow may still last
    this.dark = false;
    this.tonight = false;
    this.wild = false;
  }

  // null lets the weather change by itself again
  choose(kind) {
    this.chosen = kind !== null;
    if (kind) this.kind = kind;
    this.left = this.random.between(...WEATHERS[this.kind].lasts);
  }

  // night and sunshine come from the light, both 0 to 1
  move(seconds, { night, sunshine }) {
    const { air, random } = this;
    if (!this.chosen && (this.left -= seconds) <= 0) {
      this.kind = random.pick(WEATHERS[this.kind].next);
      this.left = random.between(...WEATHERS[this.kind].lasts);
    }
    const target = WEATHERS[this.kind].air;
    const step = 1 - Math.exp(-seconds / CHANGE_SECONDS);
    for (const part in air) air[part] = mix(air[part], target[part], step);

    // A rainbow needs drops in the air and the sun at the same time
    const raining = air.rain > 0.2;
    this.wet = raining ? clamp(this.wet + seconds / 12) : clamp(this.wet - seconds / 90);
    if (raining && !this.raining) this.wild = random.next() < WILD_CHANCE;
    this.raining = raining;
    if (raining) this.bow = this.wet > 0.6 ? RAINBOW_SECONDS : 0;
    else this.bow = Math.max(0, this.bow - seconds);
    const bow = raining ? 0 : smooth(0, 15, this.bow) * smooth(0.3, 0.7, sunshine);
    this.rainbow = mix(this.rainbow, bow, 1 - Math.exp(-seconds / 3));

    // Whether an aurora comes is decided once, when a night begins
    const dark = night > 0.9;
    if (dark && !this.dark) {
      this.tonight = random.next() < AURORA_CHANCE;
      this.wild = random.next() < WILD_CHANCE;
    }
    this.dark = dark;
    const glow = dark && this.tonight ? smooth(0.5, 0.25, air.cloud) * (1 - air.fog) : 0;
    this.aurora = mix(this.aurora, glow, 1 - Math.exp(-seconds / 4));
  }
}
