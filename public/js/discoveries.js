// Small surprises that visitors find by playing. They are never announced.
// The fireflies that come to a still hand are in wildlife.js, the psychedelic sky in weather.js.

import { Plant } from "./plant.js";
import { clamp } from "./random.js";
import { Tune, pitch } from "./voice.js";
import { tell } from "./words.js";

const WAVE_SECONDS = 2.4; // From one side of the garden to the other
const WAVE_REST = 60; // Seconds before the next wave can come
const ONE_NOTE = 0.25; // Seconds

export class Discoveries {
  #garden;
  #tune = new Tune();
  #time = 0;
  #wave = [];
  #quiet = 0;
  #heard = -1;
  #spray = null;
  #shine = 0;

  constructor(garden) {
    this.#garden = garden;
  }

  // The plants that the hand has just brushed
  brushed(list, hour) {
    for (const { plant, strength } of list) if (strength > 0.3) this.#blow(plant);
    // Neighbours that are touched in passing do not count for the tune
    if (!list.length || this.#time < this.#quiet || this.#time - this.#heard < ONE_NOTE) return;
    this.#heard = this.#time;
    const { plant } = list.reduce((most, one) => (one.strength > most.strength ? one : most));
    if (this.#tune.add(pitch(plant, hour), this.#time)) this.startWave(plant);
  }

  // Five rising notes: the garden blooms in a wave that starts at the last plant
  startWave(first) {
    const { plants, meadow } = this.#garden;
    this.#quiet = this.#time + WAVE_REST;
    this.#wave = plants.filter((plant) => !plant.leaving).map((plant) => ({ plant, at: this.#time + 0.4 + (Math.hypot(plant.x - first.x, plant.y - first.y) / meadow.width) * WAVE_SECONDS }));
    tell("The whole garden blooms");
  }

  // A brushed dandelion lets its seeds fly, and one of them grows
  #blow(plant) {
    const [head] = plant.blow();
    if (!head) return;
    const { meadow, drift, plants } = this.#garden;
    const from = { x: plant.x + head.place.x * plant.scale, y: plant.y + head.place.y * plant.scale };
    for (let i = 0; i < 30; i++) {
      const way = Math.random() < 0.7 ? 1 : -1;
      const place = { across: clamp(plant.across + way * (0.04 + Math.random() * 0.3)), depth: clamp(plant.depth + (Math.random() - 0.5) * 0.6) };
      if (meadow.refuses(place, plants)) continue;
      const to = meadow.spot(place.across, place.depth);
      drift.sow(head.petal.image, from, to, plant.scale, () => {
        // Something else may stand there by now
        if (this.#garden.meadow.refuses(place, this.#garden.plants)) return;
        this.#garden.add(new Plant({ species: plant.species, ...place, seed: Math.floor(Math.random() * 1e6), moisture: 1 }));
        tell("A new dandelion grows");
      });
      return;
    }
  }

  // spray is where water leaves the can, or null; sunshine is 0 to 1
  move(seconds, spray, sunshine) {
    this.#time += seconds;
    const due = this.#wave.filter(({ at }) => at <= this.#time);
    if (due.length) {
      this.#wave = this.#wave.filter(({ at }) => at > this.#time);
      for (const { plant } of due) plant.burst();
    }
    if (spray) this.#spray = spray;
    this.#shine = clamp(this.#shine + (spray && sunshine > 0.35 ? seconds / 1.2 : -seconds / 0.9));
  }

  // The small rainbow in the water drops
  draw(ctx, size) {
    if (this.#shine <= 0) return;
    const { x, y } = this.#spray;
    const wide = 190 * size;
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = this.#shine * 0.85;
    ctx.drawImage(smallBow(), x - wide * 0.62, y - wide * 0.12, wide, wide / 2);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
}

let bow;
function smallBow() {
  if (bow) return bow;
  bow = document.createElement("canvas");
  [bow.width, bow.height] = [400, 200];
  const ctx = bow.getContext("2d");
  const colors = ctx.createRadialGradient(200, 200, 138, 200, 200, 196);
  ["120,70,200,0", "110,80,220,0.5", "50,120,230,0.6", "50,190,120,0.65", "240,220,70,0.7", "250,140,50,0.65", "235,60,50,0.5", "235,60,50,0"].forEach((color, i, { length }) => colors.addColorStop(i / (length - 1), `rgba(${color})`));
  ctx.fillStyle = colors;
  ctx.fillRect(0, 0, 400, 200);
  // It fades towards both ends
  const ends = ctx.createLinearGradient(0, 0, 0, 200);
  ends.addColorStop(0.35, "rgba(0,0,0,0)");
  ends.addColorStop(1, "rgba(0,0,0,1)");
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = ends;
  ctx.fillRect(0, 0, 400, 200);
  return bow;
}
