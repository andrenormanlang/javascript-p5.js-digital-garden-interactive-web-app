// The light of the garden at every hour: the colours of the sky, the sun, the moon and the tint of the land

import { clamp, mix, smooth } from "./random.js";

const SUNRISE = 6;
const SUNSET = 20;

const hex = (code) => [1, 3, 5].map((i) => parseInt(code.slice(i, i + 2), 16));

// Hour, sky from top to horizon, and what the land is multiplied with
const HOURS = [
  [0, "#0c1633", "#1c3059", "#43597f", [0.33, 0.42, 0.68]],
  [4.7, "#0e1938", "#22355f", "#4b5f84", [0.34, 0.42, 0.67]],
  [5.6, "#2a4372", "#77749b", "#d9a08a", [0.56, 0.55, 0.69]],
  [6.7, "#6594c4", "#dcbcb0", "#fad8a8", [0.95, 0.82, 0.74]],
  [9, "#76add8", "#b4d5e6", "#efead8", [1, 0.98, 0.93]],
  [13, "#62a5d9", "#abd2e8", "#e6ede6", [1, 1, 0.98]],
  [17, "#7fb0d6", "#b7d3e2", "#f4ead4", [1, 0.98, 0.92]],
  [18.9, "#6289b9", "#e5bb9c", "#ffc98a", [1, 0.84, 0.68]],
  [19.9, "#3b5787", "#bd7b8c", "#f5965f", [0.8, 0.62, 0.62]],
  [20.9, "#182750", "#434875", "#8a6a8b", [0.47, 0.48, 0.67]],
  [22.3, "#0c1633", "#1c3059", "#43597f", [0.33, 0.42, 0.68]],
  [24, "#0c1633", "#1c3059", "#43597f", [0.33, 0.42, 0.68]],
].map(([hour, top, middle, low, tint]) => ({ hour, top: hex(top), middle: hex(middle), low: hex(low), tint }));

const blend = (a, b, t) => a.map((value, i) => mix(value, b[i], t));

// Clouds take the colour out of the light, and a storm makes it darker
function dull(color, cloud, storm) {
  const grey = color[0] * 0.3 + color[1] * 0.55 + color[2] * 0.15;
  return blend(color, [grey * 0.93, grey * 0.97, grey * 1.02], cloud * 0.85).map((value) => value * (1 - cloud * 0.1) * (1 - storm * 0.42));
}

// The sun and the moon stay on the left, because the plants are painted with light from there
const arc = (share) => ({ across: mix(0.07, 0.46, share), height: Math.sin(Math.PI * clamp(share)) });

export function lightAt(hour, { cloud = 0, storm = 0 } = {}) {
  const h = ((hour % 24) + 24) % 24;
  const i = HOURS.findIndex((entry) => entry.hour > h);
  const [a, b] = [HOURS[i - 1], HOURS[i]];
  const t = smooth(a.hour, b.hour, h);
  const cover = smooth(0.35, 1, cloud);
  const [top, middle, low] = ["top", "middle", "low"].map((part) => dull(blend(a[part], b[part], t), cover, storm));
  const tint = dull(blend(a.tint, b.tint, t), cover * 0.8, storm * 0.85);

  const day = (h - SUNRISE) / (SUNSET - SUNRISE);
  const up = smooth(-0.02, 0.06, day) * smooth(1.02, 0.94, day);
  const night = 1 - smooth(4.6, 6.2, h) * smooth(21.6, 20, h);
  return {
    top, middle, low, tint, night, storm,
    sun: { ...arc(day), shine: up * (1 - cover * 0.94), warm: 1 - smooth(0.1, 0.55, Math.sin(Math.PI * clamp(day))) },
    moon: { ...arc((((h - SUNSET + 24) % 24) - 0.5) / 9.5), shine: night * (1 - cover * 0.94) },
  };
}

// Garden Time: the visitor's own clock, until they choose another hour. Time goes on from there.
export class GardenTime {
  #shift = 0; // Hours between the garden and the clock
  #shown = null;

  constructor(clock = () => new Date()) {
    this.clock = clock;
  }

  get own() {
    return this.#shift === 0;
  }

  // The hour that the garden is heading for
  get hour() {
    const now = this.clock();
    return (now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600 + this.#shift + 48) % 24;
  }

  choose(hour) {
    this.#shift = 0;
    if (hour !== null) this.#shift = (((hour - this.hour) % 24) + 24) % 24;
  }

  // The hour that is shown glides to the chosen one, by the shortest way around the clock
  move(seconds) {
    const { hour } = this;
    this.#shown ??= hour;
    const way = ((hour - this.#shown + 36) % 24) - 12;
    this.#shown = (this.#shown + way * Math.min(1, seconds * 3) + 24) % 24;
    return this.#shown;
  }
}
