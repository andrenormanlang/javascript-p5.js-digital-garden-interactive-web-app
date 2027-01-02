// The Seed Tray: a picture of every species that can be planted, and the place where new ones are invented

import { invent } from "./inventor.js";
import { Plant } from "./plant.js";
import { makeRandom } from "./random.js";
import { MOST_INVENTED } from "./save.js";
import { cross } from "./species/cross.js";
import { OWN, SPECIES } from "./species/index.js";
import { newId, readRecipe } from "./species/recipe.js";

const WIDTH = 76;
const HEIGHT = 84;
const SEEDS = { sunflower: 24, poppy: 159, lavender: 9, rose: 69, daisy: 204, foxglove: 249, tulip: 834, fern: 339, lily: 384, marigold: 429, grass: 474, dandelion: 519 };

export class Tray {
  #waiting = [];
  #unpainted = []; // Species whose picture is made the next time that the tray is open

  // chosen is the species that is selected first. invented are the recipes that the visitor already has.
  // onNew(recipe) is called for every new one.
  constructor(chosen, invented, onNew) {
    this.panel = document.querySelector("#tray");
    this.list = this.panel.querySelector(".choices");
    this.said = this.panel.querySelector("#invent-said");
    this.inventButton = this.panel.querySelector("#invent");
    this.crossButton = this.panel.querySelector("#cross");
    this.onNew = onNew;
    for (const id of OWN) this.#add(id, id === chosen);
    for (const { id } of invented.slice(-MOST_INVENTED)) this.#add(id);
    this.inventButton.addEventListener("click", () => this.#invent());
    this.crossButton.addEventListener("click", () => this.#cross());
  }

  get chosen() {
    return this.list.querySelector(":checked")?.value ?? OWN[0];
  }

  #add(id, checked = false) {
    const label = document.createElement("label");
    const input = Object.assign(document.createElement("input"), { type: "radio", name: "seed", value: id, checked });
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    // append() adds the name as plain text, never as HTML
    label.append(input, canvas, SPECIES[id].name);
    this.list.append(label);
    this.#unpainted.push(id);
    return label;
  }

  // A new species joins the tray; the oldest invented one makes room
  #welcome(recipe) {
    this.onNew(recipe);
    const label = this.#add(recipe.id, true);
    const invented = [...this.list.querySelectorAll('[value^="invented-"]')];
    if (invented.length > MOST_INVENTED) invented[0].closest("label").remove();
    this.#order();
    label.scrollIntoView({ block: "nearest" });
    label.querySelector("input").dispatchEvent(new Event("change", { bubbles: true }));
    this.said.textContent = `${recipe.name} is ready. Tap its picture to plant it.`;
  }

  async #invent() {
    if (this.busy) return;
    this.busy = true;
    this.inventButton.setAttribute("aria-disabled", "true");
    this.crossButton.hidden = true;
    this.said.textContent = "The AI is thinking of a new flower…";
    try {
      this.#welcome(await invent());
    } catch (error) {
      this.said.textContent = `${error.message} You can cross two of your own species instead.`;
      this.crossButton.hidden = false;
    }
    this.busy = false;
    this.inventButton.removeAttribute("aria-disabled");
  }

  #cross() {
    this.#welcome(readRecipe(cross(makeRandom(Math.floor(Math.random() * 1e6)), this.chosen), newId()));
  }

  get open() {
    return this.panel.matches(":popover-open");
  }

  show() {
    if (!this.open) this.panel.showPopover();
    this.#order();
  }

  // Asks for the pictures that are still missing
  #order() {
    for (const species of this.#unpainted.splice(0)) {
      const plant = new Plant({ species, across: 0, depth: 0, seed: SEEDS[species] ?? 24, moisture: 1 });
      plant.bloom();
      this.#waiting.push(plant);
    }
  }

  hide() {
    if (this.open) this.panel.hidePopover();
  }

  // Draws every picture whose paintings are ready
  paint(studio) {
    if (!this.#waiting.length) return;
    this.#waiting = this.#waiting.filter((plant) => {
      if (!plant.ready(studio)) return true;
      const canvas = this.list.querySelector(`[value="${plant.species}"]`)?.nextElementSibling;
      if (!canvas) return false; // It has left the tray already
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
