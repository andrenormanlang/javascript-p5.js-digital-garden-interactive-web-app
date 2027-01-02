// What the visitor does in the garden: brushing, planting, watering and cutting,
// with a mouse, a finger or the keyboard

import { CutPlants } from "./ground.js";
import { clamp } from "./random.js";
import { Plant } from "./plant.js";
import { SPECIES } from "./species/index.js";
import { Tray } from "./tray.js";
import { hush, say, tell } from "./words.js";

const REACH = 48; // How close the pointer must be to a plant, in pixels
const SHORTEST_POUR = 0.7; // Seconds, so that a quick tap also waters
const FULL_POUR = 1.3; // Seconds to water a dry plant completely

const HELP = { seeds: "Tap the ground to plant", can: "Hold the can over a plant", shears: "Tap a plant to remove it" };
const KEYS_HELP = "Arrow keys choose, Enter uses the tool";
const REFUSED = { close: "There is no room here", full: "The garden is full. Remove a plant to make room" };

const nameOf = (plant) => SPECIES[plant.species].name;
const $ = (selector) => document.querySelector(selector);

export class Tools {
  tool = "hand";
  seed = "poppy";
  hand = null; // Where the pointer is and how fast it moves
  #garden;
  #tray;
  #cut = new CutPlants();
  #helped = new Set();
  #pour = null;
  #named = null;
  #namedFor = 0; // Seconds that the name still shows
  #namedAt = 0;
  #place = null; // Where the keyboard would plant
  #byKeys = false;
  #still = null; // Where the pointer rests, and since when
  #sprayed = null; // Where the keyboard has just watered

  constructor(surface, canvas, garden) {
    this.#garden = garden;
    this.#tray = new Tray(this.seed, garden.invented, (recipe) => garden.invent(recipe));
    this.surface = surface;
    this.label = $("#name");
    this.mark = $("#mark");
    this.can = $("#can");
    this.undo = $("#undo");
    this.#watchBar();
    this.#watchPointer(canvas);
    this.#watchKeys(surface);
  }

  #watchBar() {
    const bar = $("#tools");
    const seeds = bar.querySelector('[value="seeds"]');
    // A second tap on the seeds closes the tray; the tap itself has already closed it by then
    let wasOpen = false;
    bar.addEventListener("pointerdown", () => (wasOpen = this.#tray.open), true);
    bar.addEventListener("change", ({ target }) => this.take(target.value));
    seeds.addEventListener("click", () => {
      if (!wasOpen) this.#tray.show();
      wasOpen = false;
    });
    this.#tray.list.addEventListener("change", ({ target }) => (this.seed = target.value));
    this.#tray.list.addEventListener("click", ({ target, detail }) => {
      // Arrow keys also send a click, but without a count; then the tray stays open
      if (target.name === "seed" && detail) this.#seedTaken();
    });
    this.#tray.list.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      this.#seedTaken();
      this.surface.focus();
    });
    this.undo.addEventListener("click", () => this.bringBack());
  }

  #seedTaken() {
    this.#tray.hide();
    say(HELP.seeds, 6);
  }

  take(tool) {
    this.tool = tool;
    this.surface.dataset.tool = tool;
    this.hand = this.#pour = null;
    this.#hideMark();
    this.can.hidden = true;
    if (tool !== "seeds") this.#tray.hide();
    if (HELP[tool] && tool !== "seeds" && !this.#helped.has(tool)) say(HELP[tool], 6);
    else hush();
    this.#showUndo();
  }

  // ---- Mouse and finger

  #watchPointer(canvas) {
    let down = null;
    const at = ({ offsetX: x, offsetY: y }) => ({ x, y });
    const release = () => {
      this.hand = this.#still = null;
      this.#stopPouring();
      this.#hideMark();
      this.can.hidden = true;
    };
    canvas.addEventListener("pointerdown", (event) => {
      this.#byKeys = false;
      down = at(event);
      this.#still = { ...down, since: performance.now() };
      if (this.tool !== "can" || event.button) return;
      canvas.setPointerCapture(event.pointerId);
      this.#pour = { ...this.#spout(event), for: 0, ending: false };
      this.#holdCan(event);
    });
    canvas.addEventListener("pointermove", (event) => {
      this.#byKeys = false;
      const now = performance.now();
      const { x, y } = at(event);
      if (!this.#still || Math.hypot(x - this.#still.x, y - this.#still.y) > 9) this.#still = { x, y, since: now };
      if (this.tool === "hand") {
        const seconds = this.hand ? Math.max(0.008, (now - this.hand.at) / 1000) : 1;
        const speed = this.hand && seconds < 0.2 ? (x - this.hand.x) / seconds : 0;
        this.hand = { x, y, speed, at: now };
        if (Math.abs(speed) > 200 && y > this.#garden.meadow.horizon) this.#learned("hand");
      }
      if (this.tool === "can") {
        if (this.#pour && !this.#pour.ending) Object.assign(this.#pour, this.#spout(event));
        this.#holdCan(event);
      }
      if (this.tool === "seeds") this.#aim(this.#garden.meadow.find(x, y));
      else this.#point(this.#nearest(x, y));
    });
    canvas.addEventListener("pointerup", (event) => {
      this.#stopPouring();
      if (event.pointerType !== "mouse") release();
    });
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("pointerleave", release);
    canvas.addEventListener("click", (event) => {
      const { x, y } = at(event);
      // The end of a drag is not a tap
      if (down && Math.hypot(x - down.x, y - down.y) > 14) return;
      if (this.tool === "seeds") this.plant(this.#garden.meadow.find(x, y));
      else if (this.tool === "shears") this.cut(this.#nearest(x, y));
      else {
        const plant = this.#nearest(x, y);
        this.#point(plant);
        if (this.tool === "hand") plant?.nudge(2);
      }
    });
  }

  get pouring() {
    return Boolean(this.#pour);
  }

  // Where water falls at this moment, or null
  get spray() {
    return this.#pour ?? this.#sprayed;
  }

  // Where the visitor points without moving, and for how many seconds. The keyboard points at a plant.
  get rest() {
    const keysHere = this.#byKeys && document.activeElement === this.surface;
    const plant = keysHere ? this.#named : null;
    if (plant) return { x: plant.x, y: plant.top() + 30, for: (performance.now() - this.#namedAt) / 1000 };
    return this.#still && !keysHere ? { x: this.#still.x, y: this.#still.y, for: (performance.now() - this.#still.since) / 1000 } : null;
  }

  #nearest(x, y) {
    // Of the plants right under the pointer, the one in front counts
    const near = this.#standing.map((plant) => ({ plant, far: Math.max(18, plant.distanceTo(x, y)) })).filter(({ far }) => far < REACH);
    return near.sort((a, b) => a.far - b.far || b.plant.y - a.plant.y)[0]?.plant ?? null;
  }

  // A finger would hide the can, so it floats above the finger
  #spout({ offsetX: x, offsetY: y, pointerType }) {
    return { x, y: pointerType === "touch" ? y - 56 : y, aim: { x, y } };
  }

  #holdCan(event) {
    const { x, y } = this.#spout(event);
    this.can.hidden = event.pointerType === "touch" && !this.#pour;
    this.can.style.translate = `${x}px ${y}px`;
  }

  #stopPouring() {
    if (this.#pour) this.#pour.ending = true;
  }

  // ---- Keyboard

  #watchKeys(surface) {
    surface.addEventListener("focus", () => {
      if (!surface.matches(":focus-visible")) return;
      say(KEYS_HELP, 6);
      this.#byKeys = true;
      this.#keyTarget(0, 0);
    });
    surface.addEventListener("blur", () => this.#hideMark());
    const ways = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    surface.addEventListener("keydown", (event) => {
      if (ways[event.key]) {
        event.preventDefault();
        this.#byKeys = true;
        this.#keyTarget(...ways[event.key]);
      } else if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
        event.preventDefault();
        this.#byKeys = true;
        this.#useByKey();
      }
    });
    addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === "z" && this.#cut.any) {
        event.preventDefault();
        this.bringBack();
      }
    });
  }

  // Moves the place for a seed, or goes from plant to plant
  #keyTarget(dx, dy) {
    const { meadow } = this.#garden;
    if (this.tool === "seeds") {
      this.#place ??= { across: 0.5, depth: 0.5 };
      this.#place = { across: clamp(this.#place.across + dx * 0.04), depth: clamp(this.#place.depth + dy * 0.1) };
      this.#aim(this.#place);
      if (dx || dy) tell(`${Math.round(this.#place.across * 100)}% from the left, ${Math.round((1 - this.#place.depth) * 100)}% back${meadow.refuses(this.#place, this.#standing) ? ", no room" : ""}`);
      return;
    }
    const plants = this.#standing.sort((a, b) => a.across - b.across);
    if (!plants.length) return;
    const now = plants.indexOf(this.#named);
    const step = dx || dy;
    this.#point(plants[now < 0 ? 0 : (now + step + plants.length) % plants.length], true);
  }

  #useByKey() {
    if (this.tool === "seeds") {
      if (!this.#place) this.#keyTarget(0, 0);
      this.plant(this.#place);
      return;
    }
    const plant = this.#named;
    if (!plant) return this.#keyTarget(0, 0);
    if (this.tool === "hand") {
      plant.nudge(5);
      this.#point(plant, true);
    } else if (this.tool === "can") {
      plant.water();
      this.#garden.drift.drops(plant.x, plant.y - 50 * plant.scale, plant.y, plant.scale);
      this.#sprayed = { x: plant.x, y: plant.y - 110 * plant.scale, left: 2 };
      this.#learned("can");
      tell(`${nameOf(plant)} watered`);
    } else {
      const plants = this.#standing.sort((a, b) => a.across - b.across);
      const next = plants[(plants.indexOf(plant) + 1) % plants.length];
      this.cut(plant);
      if (next !== plant) this.#point(next);
    }
  }

  // ---- Actions

  get #standing() {
    return this.#garden.plants.filter((plant) => !plant.leaving);
  }

  plant(place) {
    if (!place) return say("Plant it on the ground", 4);
    const refused = this.#garden.meadow.refuses(place, this.#standing);
    if (refused) return say(REFUSED[refused], 4);
    const plant = new Plant({ species: this.seed, ...place, seed: Math.floor(Math.random() * 1e6), moisture: 1 });
    this.#garden.add(plant);
    plant.pushed = 0.35; // It says hello with its Voice
    this.#learned("seeds");
    tell(`${nameOf(plant)} planted`);
  }

  cut(plant) {
    if (!plant) return;
    this.#cut.add(plant);
    this.#garden.cut(plant);
    this.#learned("shears");
    if (this.#named === plant) this.#point(null);
    this.#showUndo();
    say(`${nameOf(plant)} removed`, 4);
  }

  bringBack() {
    const plant = this.#cut.last();
    if (!plant) return;
    const { plants } = this.#garden;
    plant.comeBack();
    if (!plants.includes(plant)) this.#garden.add(plant);
    say(`${nameOf(plant)} is back`, 4);
    const focused = document.activeElement === this.undo;
    this.#showUndo();
    if (focused && this.undo.hidden) this.surface.focus();
  }

  #showUndo() {
    this.undo.hidden = !(this.tool === "shears" && this.#cut.any);
  }

  // The visitor knows how a tool works, so its hint can go
  #learned(tool) {
    if (this.#helped.has(tool)) return;
    this.#helped.add(tool);
    hush();
  }

  // ---- What is shown beside the plants

  #point(plant, aloud = false) {
    if (plant && aloud) tell(this.#describe(plant));
    if (plant && plant !== this.#named) this.#namedAt = performance.now();
    if (plant) [this.#named, this.#namedFor] = [plant, 1.6];
    else if (this.#byKeys) this.#named = null;
    else this.#namedFor = Math.min(this.#namedFor, 0.25);
  }

  #describe(plant) {
    return nameOf(plant) + (plant.droop > 0.3 ? ", thirsty" : "");
  }

  #aim(place) {
    if (!place) return this.#hideMark();
    const { meadow } = this.#garden;
    const { x, y, scale } = meadow.spot(place.across, place.depth);
    this.#showMark(x, y, scale, Boolean(meadow.refuses(place, this.#standing)));
  }

  #showMark(x, y, scale, refused = false) {
    this.mark.hidden = false;
    this.mark.dataset.refused = refused;
    this.mark.style.translate = `${x}px ${y}px`;
    this.mark.style.scale = scale;
  }

  #hideMark() {
    this.mark.hidden = true;
  }

  // Called for every frame
  move(seconds, studio) {
    if (this.hand && performance.now() - this.hand.at > 90) this.hand.speed = 0;
    this.#tray.paint(studio);
    if (this.#sprayed && (this.#sprayed.left -= seconds) <= 0) this.#sprayed = null;
    this.#moveWater(seconds);

    const keysHere = this.#byKeys && document.activeElement === this.surface;
    if (!keysHere) this.#namedFor -= seconds;
    const plant = this.#named;
    const show = plant && !plant.leaving && plant.complete && (keysHere ? this.tool !== "seeds" : this.#namedFor > 0);
    this.label.classList.toggle("gone", !show);
    if (show) {
      const text = this.#describe(plant);
      if (this.label.textContent !== text) this.label.textContent = text;
      const { width } = this.#garden.meadow;
      const half = this.label.offsetWidth / 2 + 10;
      this.label.style.translate = `${clamp(plant.x, half, width - half)}px ${Math.max(44, plant.top() - 12)}px`;
      if (this.tool === "shears" || keysHere) this.#showMark(plant.x, plant.y, plant.scale);
    } else {
      if (!keysHere && this.#namedFor <= 0) this.#named = null;
      if (this.tool !== "seeds") this.#hideMark();
    }
  }

  #moveWater(seconds) {
    const pour = this.#pour;
    this.can.classList.toggle("pouring", Boolean(pour));
    if (!pour) return;
    pour.for += seconds;
    const { meadow, drift } = this.#garden;
    const plant = this.#nearest(pour.aim.x, pour.aim.y);
    const ground = plant ? plant.y : clamp(pour.y + 60, meadow.back, meadow.height);
    drift.pour(pour.x, pour.y, Math.max(ground, pour.y + 10), plant?.scale ?? meadow.plantScale, seconds);
    if (plant) {
      plant.water(seconds / FULL_POUR);
      this.#learned("can");
      this.#point(plant);
    }
    if (pour.ending && pour.for >= SHORTEST_POUR) this.#pour = null;
  }
}
