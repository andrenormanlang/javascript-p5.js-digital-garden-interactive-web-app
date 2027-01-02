// Starts the garden and keeps it moving

import { makeBatch } from "./batch.js";
import { Drift } from "./drift.js";
import { Meadow } from "./meadow.js";
import { makePace } from "./pace.js";
import { makeStudio } from "./paint/studio.js";
import { Plant } from "./plant.js";
import { clamp, makeRandom, mix, noise } from "./random.js";
import { MOST_PLANTS, load, save } from "./save.js";
import { SPECIES } from "./species/index.js";

// p5.js checks every call for mistakes unless told not to, which costs time
p5.disableFriendlyErrors = true;

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const address = new URLSearchParams(location.search);
// For tests: ?plants=60 shows a garden of that size, ?new starts again and ?plain draws without WebGL
const asked = Number(address.get("plants"));
const hint = document.querySelector("#hint");

const garden = { plants: [], meadow: null, scene: [], drift: new Drift() };
let hand = null; // Where the visitor's pointer is and how fast it moves
let time = 0;
const pace = makePace();
let detail = 1; // Share of full sharpness, lower on slow devices

// The first garden: plants spread evenly, with all species mixed
function firstPlants(width) {
  const count = clamp(asked || Math.round(4 + width / 95), 1, MOST_PLANTS);
  const random = makeRandom(2027);
  const names = Object.keys(SPECIES);
  return Array.from({ length: count }, (_, i) => {
    const species = names[(i + Math.floor(i / names.length)) % names.length];
    return new Plant({
      species,
      across: clamp((i + 0.5) / count + random.between(-0.25, 0.25) / count),
      // Neighbours stand at different depths, tall species further back
      depth: mix(...SPECIES[species].depth, (i * 0.618 + 0.35) % 1),
      seed: i * 45 + 24, // Gives neighbours of one species different colours
    });
  });
}

// Everything that stands in the meadow, from back to front
function arrange(p) {
  garden.meadow = new Meadow(p.width, p.height, p.pixelDensity());
  const { meadow, plants } = garden;
  plants.forEach((plant) => plant.place(meadow));
  const clear = (tuft) => plants.every((plant) => Math.hypot(tuft.x - plant.x, (tuft.y - plant.y) * 2.1) > 50 * plant.scale);
  garden.scene = [
    ...plants.map((plant) => ({ y: plant.y, plant })),
    ...meadow.tufts.filter(clear).map((tuft) => ({ y: tuft.y, tuft })),
    ...plants.flatMap((plant) => meadow.grassAround(plant)).map((tuft) => ({ y: tuft.y, tuft })),
  ].sort((a, b) => a.y - b.y);
}

// Gusts travel over the meadow from left to right
const wind = (x, phase) => {
  const gust = noise(x * 0.0022 - time * 0.34, 4) - 0.34;
  const flutter = Math.sin(time * 1.7 + phase + x * 0.01) * 0.35;
  return (gust * 7 + flutter) * (calm.matches ? 0.25 : 1);
};

// Until the watering can exists, a tap waters the nearest plant
function water(x, y) {
  const [nearest] = garden.plants.map((plant) => ({ plant, far: plant.distanceTo(x, y) })).sort((a, b) => a.far - b.far);
  if (!nearest || nearest.far > 55) return;
  const { plant } = nearest;
  plant.water();
  garden.drift.drops(plant.x, Math.min(y, plant.y - 40 * plant.scale), plant.y, plant.scale);
  hint.classList.add("gone");
  if (!asked) save(garden.plants);
}

// Tells the visitor what to do when the first plant droops
let helped = false;
function helpThirsty() {
  if (helped || !garden.plants.some((plant) => plant.complete && plant.droop > 0.3)) return;
  helped = true;
  hint.textContent = "Tap a drooping plant to water it";
  hint.classList.remove("gone");
}

function watchHand(canvas) {
  canvas.addEventListener("pointermove", (event) => {
    const now = performance.now();
    const seconds = hand ? Math.max(0.008, (now - hand.at) / 1000) : 1;
    const speed = hand && seconds < 0.2 ? (event.offsetX - hand.x) / seconds : 0;
    hand = { x: event.offsetX, y: event.offsetY, speed, at: now };
    if (!helped && Math.abs(speed) > 200 && event.offsetY > garden.meadow.horizon) hint.classList.add("gone");
  });
  const release = () => (hand = null);
  canvas.addEventListener("pointerleave", release);
  canvas.addEventListener("pointerup", (event) => event.pointerType !== "mouse" && release());
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("click", ({ offsetX: x, offsetY: y }) => water(x, y));
}

new p5((p) => {
  let studio;
  const batch = address.has("plain") ? null : makeBatch();

  p.setup = () => {
    p.pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
    const canvas = p.createCanvas(p.windowWidth, p.windowHeight).elt;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "A sunny meadow with flowers, fern and tall grass that sway in the wind");
    watchHand(canvas);
    const saved = asked || address.has("new") ? null : load();
    garden.plants = saved ? saved.map((plant) => new Plant(plant)) : firstPlants(p.width);
    arrange(p);
    studio = makeStudio(Math.min(2.2, garden.meadow.plantScale * 1.12 * p.pixelDensity()));
    if (asked) return;
    setInterval(() => save(garden.plants), 10000);
    document.addEventListener("visibilitychange", () => document.hidden && save(garden.plants));
    addEventListener("pagehide", () => save(garden.plants));
  };

  p.windowResized = () => {
    p.resizeCanvas(p.windowWidth, p.windowHeight);
    arrange(p);
  };

  p.draw = () => {
    const seconds = Math.min(0.05, p.deltaTime / 1000);
    time += seconds;
    if (hand && performance.now() - hand.at > 90) hand.speed = 0;
    const ctx = p.drawingContext;
    const { meadow, plants, scene, drift } = garden;

    for (const plant of plants) {
      plant.ready(studio);
      plant.move(seconds, wind, hand?.speed ? hand : null, drift);
    }
    if (!garden.standing && plants.every((plant) => plant.complete)) {
      garden.standing = true;
      performance.mark("garden-standing"); // How long visitors wait, for tests
    }
    drift.move(seconds, wind);
    helpThirsty();
    ctx.drawImage(meadow.back, 0, 0, p.width, p.height);
    ctx.save();
    if (garden.standing) detail = pace(p.deltaTime / 1000);
    // Never below one pixel per point, and always full on a plain canvas
    const density = batch ? Math.max(meadow.density * detail, Math.min(meadow.density, 1)) : meadow.density;
    const [wide, high] = [Math.round(p.width * density), Math.round(p.height * density)];
    batch?.begin(wide, high);
    const target = batch ?? ctx;
    for (const { plant, tuft } of scene) {
      if (plant) plant.draw(target, density);
      else meadow.drawTuft(target, tuft, wind, density);
    }
    drift.draw(target, density);
    batch?.end();
    ctx.restore();
    if (batch) ctx.drawImage(batch.canvas, 0, 0, p.width, p.height);
    ctx.drawImage(meadow.light, 0, 0, p.width, p.height);
  };
}, document.querySelector("#garden"));
