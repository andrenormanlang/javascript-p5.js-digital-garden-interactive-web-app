// The Seed Tray: a picture of every species that can be planted

import { Plant } from "./plant.js";
import { SPECIES } from "./species/index.js";

const WIDTH = 76;
const HEIGHT = 84;
const SEEDS = { sunflower: 24, poppy: 159, lavender: 9, rose: 69, daisy: 204, foxglove: 249, tulip: 834, fern: 339, lily: 384, marigold: 429, grass: 474, dandelion: 519 };

export class Tray {
  #waiting = null;

  constructor(chosen) {
    this.panel = document.querySelector("#tray");
    this.list = this.panel.querySelector(".choices");
    for (const [id, { name }] of Object.entries(SPECIES)) {
      const label = document.createElement("label");
      const input = Object.assign(document.createElement("input"), { type: "radio", name: "seed", value: id, checked: id === chosen });
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      label.append(input, canvas, name);
      this.list.append(label);
    }
  }

  get open() {
    return this.panel.matches(":popover-open");
  }

  show() {
    if (!this.open) this.panel.showPopover();
    // The pictures are painted the first time that the tray opens
    this.#waiting ??= Object.keys(SPECIES).map((species) => {
      const plant = new Plant({ species, across: 0, depth: 0, seed: SEEDS[species], moisture: 1 });
      plant.bloom();
      return plant;
    });
  }

  hide() {
    if (this.open) this.panel.hidePopover();
  }

  // Draws every picture whose paintings are ready
  paint(studio) {
    if (!this.#waiting?.length) return;
    this.#waiting = this.#waiting.filter((plant) => {
      if (!plant.ready(studio)) return true;
      const canvas = this.list.querySelector(`[value="${plant.species}"]`).nextElementSibling;
      const density = Math.min(2, devicePixelRatio || 1);
      canvas.width = WIDTH * density;
      canvas.height = HEIGHT * density;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      plant.portrait(ctx, WIDTH, HEIGHT, density);
      return false;
    });
  }
}
