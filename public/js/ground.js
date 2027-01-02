// The ground of the garden: where plants can stand, and how many

import { clamp, mix } from "./random.js";

const BAR = 104; // Height that the tool bar takes at the bottom of the screen

export class Ground {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.horizon = height * 0.44;
    // Plants are smaller on small screens
    this.plantScale = clamp(Math.min(height / 720, 0.6 + width / 2100), 0.68, 1.4);
    this.back = height * 0.64;
    this.front = Math.max(height * 0.78, Math.min(height * 0.95, height - BAR));
    // Small screens have room for fewer plants
    this.most = clamp(Math.round((width * height) / 20000), 20, 60);
  }

  // Where a plant stands: depth 0 is far away, 1 is close
  spot(across, depth) {
    return { x: mix(0.05, 0.95, across) * this.width, y: mix(this.back, this.front, depth), scale: this.plantScale * mix(0.56, 1.08, depth) };
  }

  // The place that belongs to a point on the screen, or null for the sky
  find(x, y) {
    if (y < this.horizon) return null;
    return { across: clamp((x / this.width - 0.05) / 0.9), depth: clamp((y - this.back) / (this.front - this.back)) };
  }

  // Why a plant cannot stand at a place: "full" or "close". null when it can.
  refuses({ across, depth }, plants) {
    if (plants.length >= this.most) return "full";
    const { x, y, scale } = this.spot(across, depth);
    return plants.some((plant) => {
      const other = this.spot(plant.across, plant.depth);
      return Math.hypot(x - other.x, (y - other.y) * 2.1) < 21 * (scale + other.scale);
    }) ? "close" : null;
  }
}

// Remembers the plants that were cut, so that they can come back, the last one first
export class CutPlants {
  #plants = [];

  get any() {
    return this.#plants.length > 0;
  }

  add(plant) {
    this.#plants.push(plant);
    if (this.#plants.length > 20) this.#plants.shift();
  }

  last() {
    return this.#plants.pop();
  }
}
