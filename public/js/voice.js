// The Voice of every species, and the calm scale that all of them share

import { clamp } from "./random.js";
import { SPECIES } from "./species/index.js";

// How each species sounds. ring is the brightness at the start, colour the relation of the two tones
// that make it, rise and fall are in seconds, and loud evens out the differences.
export const VOICES = {
  sunflower: { colour: 1, ring: 2.2, rise: 0.02, fall: 2.6, loud: 1 },
  poppy: { colour: 2, ring: 1.1, rise: 0.03, fall: 1.6, loud: 0.9 },
  lavender: { colour: 3, ring: 0.7, rise: 0.05, fall: 2.2, loud: 0.75 },
  rose: { colour: 2, ring: 1.8, rise: 0.008, fall: 2.4, loud: 0.85 },
  daisy: { colour: 4, ring: 1.2, rise: 0.004, fall: 1.1, loud: 0.7 },
  foxglove: { colour: 3.5, ring: 3, rise: 0.004, fall: 3, loud: 0.65 },
  tulip: { colour: 1.5, ring: 1.5, rise: 0.012, fall: 1.9, loud: 0.85 },
  fern: { colour: 0.5, ring: 1.2, rise: 0.09, fall: 1.9, loud: 0.9 },
  lily: { colour: 2.76, ring: 2.2, rise: 0.005, fall: 3.2, loud: 0.65 },
  marigold: { colour: 3, ring: 1.9, rise: 0.004, fall: 0.9, loud: 0.75 },
  grass: { colour: 1, ring: 0.8, rise: 0.14, fall: 1.5, loud: 0.9 },
  dandelion: { colour: 5, ring: 0.9, rise: 0.004, fall: 0.8, loud: 0.6 },
};

// What an invented species can sound like
const INVENTED = {
  soft: { colour: 2, ring: 0.9, rise: 0.05, fall: 2.2, loud: 0.85 },
  bright: { colour: 4, ring: 1.6, rise: 0.005, fall: 1.4, loud: 0.65 },
  bell: { colour: 3.5, ring: 2.6, rise: 0.004, fall: 3.2, loud: 0.6 },
  wood: { colour: 1.4, ring: 1.3, rise: 0.003, fall: 0.6, loud: 0.95 },
};
export const voiceOf = (species) => VOICES[species] ?? INVENTED[SPECIES[species].recipe.voice];

// Five notes that sound well together in every order. The scale changes with Garden Time.
const SCALES = [
  { until: 5, root: 50, steps: [0, 3, 5, 7, 10] }, // Night, in D
  { until: 9, root: 55, steps: [0, 2, 4, 7, 9] }, // Dawn, in G
  { until: 17.5, root: 48, steps: [0, 2, 4, 7, 9] }, // Day, in C
  { until: 21.5, root: 45, steps: [0, 3, 5, 7, 10] }, // Evening, in A
  { until: 24, root: 50, steps: [0, 3, 5, 7, 10] },
];
const LOWEST = 45;
const TALLEST = 300;

// The pitch of a plant in hertz. Tall plants sound low, and neighbours of one species differ a little.
export function pitch({ tall, seed }, hour) {
  const { root, steps } = SCALES.find(({ until }) => hour < until) ?? SCALES[0];
  const place = Math.round((1 - clamp(tall / TALLEST)) * 11) + (Math.floor(seed) % 3);
  const start = root - 12 >= LOWEST ? root - 12 : root;
  const note = start + 12 * Math.floor(place / steps.length) + steps[place % steps.length];
  return 440 * 2 ** ((note - 69) / 12);
}

// Hears when notes of the hand rise five times in a row
export class Tune {
  #notes = [];

  add(hertz, at) {
    const last = this.#notes.at(-1);
    if (last && (hertz <= last.hertz || at - last.at > 6)) this.#notes = [];
    this.#notes.push({ hertz, at });
    if (this.#notes.length < 5) return false;
    this.#notes = [];
    return true;
  }
}

// Decides when the hand plays a note: once for every pass over a plant
export class Passes {
  #under = new Map(); // Plants under the hand, with the seconds since they were last touched

  // touched is a list of { plant, strength } for this frame. Returns the ones that sound now.
  next(touched, seconds) {
    for (const [plant, since] of this.#under) {
      if (since > 0.18) this.#under.delete(plant);
      else this.#under.set(plant, since + seconds);
    }
    return touched.filter(({ plant }) => {
      const first = !this.#under.has(plant);
      this.#under.set(plant, 0);
      return first;
    });
  }
}
