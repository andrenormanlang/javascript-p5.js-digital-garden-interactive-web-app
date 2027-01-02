// Starts the garden and keeps it moving

import { Meadow } from "./meadow.js";
import { makeStudio } from "./paint/studio.js";
import { Plant } from "./plant.js";
import { clamp, makeRandom, noise } from "./random.js";
import { SPECIES } from "./species/index.js";

// p5.js checks every call for mistakes unless told not to, which costs time
p5.disableFriendlyErrors = true;

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const asked = Number(new URLSearchParams(location.search).get("plants"));
const hint = document.querySelector("#hint");

const garden = { plants: [], meadow: null, scene: [] };
let hand = null; // Where the visitor's pointer is and how fast it moves
let time = 0;

// The first garden: plants spread evenly, with the species in small groups
function firstPlants(width) {
  const count = clamp(asked || Math.round(4 + width / 95), 1, 60);
  const random = makeRandom(2027);
  const names = Object.keys(SPECIES);
  return Array.from({ length: count }, (_, i) => {
    const species = names[(i + Math.floor(i / names.length)) % names.length];
    return new Plant({
      species,
      across: clamp((i + 0.5) / count + random.between(-0.25, 0.25) / count),
      // Neighbours stand at different depths, and roses a little further back
      depth: clamp(((i * 0.618 + 0.35) % 1) * (species === "rose" ? 0.7 : 1)),
      seed: i * 9 + 4,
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

function watchHand(canvas) {
  canvas.addEventListener("pointermove", (event) => {
    const now = performance.now();
    const seconds = hand ? Math.max(0.008, (now - hand.at) / 1000) : 1;
    const speed = hand && seconds < 0.2 ? (event.offsetX - hand.x) / seconds : 0;
    hand = { x: event.offsetX, y: event.offsetY, speed, at: now };
    if (Math.abs(speed) > 200 && event.offsetY > garden.meadow.horizon) hint.classList.add("gone");
  });
  const release = () => (hand = null);
  canvas.addEventListener("pointerleave", release);
  canvas.addEventListener("pointerup", (event) => event.pointerType !== "mouse" && release());
  canvas.addEventListener("pointercancel", release);
}

new p5((p) => {
  let studio;

  p.setup = () => {
    p.pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
    const canvas = p.createCanvas(p.windowWidth, p.windowHeight).elt;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "A sunny meadow with roses, poppies and lavender that sway in the wind");
    watchHand(canvas);
    garden.plants = firstPlants(p.width);
    arrange(p);
    studio = makeStudio(garden.meadow.plantScale * 1.12 * p.pixelDensity());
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
    const { meadow, plants, scene } = garden;

    for (const plant of plants) {
      plant.ready(studio);
      plant.move(seconds, wind, hand?.speed ? hand : null);
    }
    ctx.drawImage(meadow.back, 0, 0, p.width, p.height);
    ctx.save();
    for (const { plant, tuft } of scene) {
      if (plant) plant.draw(ctx, meadow.density);
      else meadow.drawTuft(ctx, tuft, wind);
    }
    ctx.restore();
    ctx.drawImage(meadow.light, 0, 0, p.width, p.height);
  };
}, document.querySelector("#garden"));
