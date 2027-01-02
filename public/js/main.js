// Starts the garden and keeps it moving

import { Air } from "./air.js";
import { makeBatch } from "./batch.js";
import { Discoveries } from "./discoveries.js";
import { Drift } from "./drift.js";
import { GardenTime, lightAt } from "./light.js";
import { Meadow } from "./meadow.js";
import { makePace } from "./pace.js";
import { makeStudio } from "./paint/studio.js";
import { Plant } from "./plant.js";
import { clamp, makeRandom, mix, noise } from "./random.js";
import { MOST_PLANTS, load, save } from "./save.js";
import { Sky } from "./sky.js";
import { openSkyPanel } from "./sky-panel.js";
import { Sound } from "./sound.js";
import { OWN, SPECIES, learn } from "./species/index.js";
import { Tools } from "./tools.js";
import { Passes } from "./voice.js";
import { WEATHERS, Weather } from "./weather.js";
import { Wildlife } from "./wildlife.js";
import { say } from "./words.js";

// p5.js checks every call for mistakes unless told not to, which costs time
p5.disableFriendlyErrors = true;

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const address = new URLSearchParams(location.search);
// For tests: ?plants=60 shows a garden of that size, ?new starts again, ?plain draws without WebGL,
// ?hour=21.5, ?weather=rain and ?event=rainbow or aurora choose the sky, and ?wild makes that event psychedelic
const asked = Number(address.get("plants"));

const garden = {
  plants: [],
  invented: [], // Recipes of the species that the AI or a Cross has made, the newest last
  meadow: null,
  scene: [],
  drift: new Drift(),
  add(plant) {
    plant.place(this.meadow);
    this.plants.push(plant);
    changed();
  },
  cut(plant) {
    plant.leave(this.drift);
    keep();
  },
  invent(recipe) {
    learn(recipe);
    this.invented.push(recipe);
    keep();
  },
};

const keep = () => asked || save(garden.plants, garden.invented);
function changed() {
  setScene();
  keep();
}
let time = 0;

const gardenTime = new GardenTime();
if (address.has("hour")) gardenTime.choose(Number(address.get("hour")) || 0);
const wanted = Object.hasOwn(WEATHERS, address.get("weather") ?? "") ? address.get("weather") : null;
const weather = new Weather(makeRandom(Date.now() % 100000), wanted ?? "sun");
if (wanted) weather.choose(wanted);
const event = address.get("event");
let light = lightAt(gardenTime.hour, weather.air);
const pace = makePace();
let detail = 1; // Share of full sharpness, lower on slow devices

// The first garden: plants spread evenly, with all species mixed
function firstPlants(width) {
  const count = clamp(asked || Math.round(4 + width / 95), 1, MOST_PLANTS);
  const random = makeRandom(2027);
  const names = OWN;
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

// Paints the landscape for the size of the window and puts the plants in it
function arrange(p) {
  garden.meadow = new Meadow(p.width, p.height, p.pixelDensity());
  const { meadow, plants } = garden;
  garden.sky = new Sky(p.width, p.height, meadow.horizon, p.pixelDensity());
  garden.air = new Air(p.width, p.height, meadow.plantScale);
  painted = ""; // Everything needs its light again
  plants.forEach((plant) => plant.place(meadow));
  setScene();
}

// Everything that stands in the meadow, from back to front
function setScene() {
  const { meadow, plants, air } = garden;
  const clear = (tuft) => plants.every((plant) => Math.hypot(tuft.x - plant.x, (tuft.y - plant.y) * 2.1) > 50 * plant.scale);
  garden.scene = [
    ...plants.map((plant) => ({ y: plant.y, plant })),
    ...meadow.tufts.filter(clear).map((tuft) => ({ y: tuft.y, tuft })),
    ...plants.flatMap((plant) => meadow.grassAround(plant)).map((tuft) => ({ y: tuft.y, tuft })),
    ...air.banks.map((bank) => ({ y: bank.y, bank })),
  ].sort((a, b) => a.y - b.y);
}

// Gusts travel over the meadow from left to right
const wind = (x, phase) => {
  const gust = noise(x * 0.0022 - time * 0.34, 4) - 0.34;
  const flutter = Math.sin(time * 1.7 + phase + x * 0.01) * 0.35;
  // A strong wind also leans on everything all the time
  return (gust * 7 + flutter + Math.max(0, weather.air.wind - 1) * 0.9) * weather.air.wind * (calm.matches ? 0.25 : 1);
};

// Works out the light of this moment, and paints it again when it has visibly changed
let painted = "";
let paintedAt = 0;
function relight(hour) {
  const next = lightAt(hour, weather.air);
  const { sun, moon } = next;
  const look = [...next.top, ...next.middle, ...next.low, ...next.tint.map((value) => value * 120), sun.across * 400, sun.shine * 40, moon.across * 400, moon.shine * 40].map(Math.round).join();
  const now = performance.now();
  if (look === painted || (painted && now - paintedAt < 80)) return;
  painted = look;
  paintedAt = now;
  light = next;
  garden.sky.relight(light);
  garden.land = garden.meadow.lit(light.tint);
  // Words on the sky turn light when it is dark, at night or in a storm
  const [r, g, b] = light.middle;
  document.documentElement.dataset.dark = r * 0.3 + g * 0.55 + b * 0.15 < 125;
}

// Tells visitors who cannot see the garden what the sky is like
const SAID = { sun: "in clear weather", wind: "in a strong wind", rain: "in the rain", storm: "in a thunderstorm", fog: "in the fog" };
let said = "";
function describe() {
  const part = light.night > 0.45 ? "at night" : light.sun.warm > 0.5 ? "in the low sun" : "by day";
  const text = `A meadow with flowers, fern and tall grass, ${part}, ${SAID[weather.kind]}${weather.rainbow > 0.5 ? ", with a rainbow" : ""}${weather.aurora > 0.5 ? ", with an aurora" : ""}`;
  if (text !== said) document.querySelector("#garden").setAttribute("aria-label", (said = text));
}

// Rain waters every plant, and a strong wind carries petals away
function weatherOnPlants(seconds) {
  const { rain, wind: strength } = weather.air;
  if (rain > 0.05) garden.plants.forEach((plant) => plant.water((rain * seconds) / 20));
  if (strength > 1.7 && Math.random() < seconds * 0.9 * (calm.matches ? 0.2 : 1)) {
    const loose = garden.plants[Math.floor(Math.random() * garden.plants.length)]?.looseHead();
    if (loose) garden.drift.blown(loose.image, loose.x, loose.y, garden.meadow.plantScale);
  }
}

// Tells the visitor what to do when the first plant droops
let helped = false;
function helpThirsty() {
  if (helped || !garden.plants.some((plant) => plant.complete && plant.droop > 0.3)) return;
  helped = true;
  if (tools.tool !== "can") say("Some plants are thirsty. Take the watering can");
}

let tools;
const passes = new Passes();
const wildlife = new Wildlife();
const discoveries = new Discoveries(garden);
const sound = new Sound(document.querySelector("#sound-button"));

new p5((p) => {
  let studio;
  const batch = makeBatch(address.has("plain"));

  p.setup = () => {
    p.pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
    const canvas = p.createCanvas(p.windowWidth, p.windowHeight).elt;
    const surface = document.querySelector("#garden");
    openSkyPanel(gardenTime, weather);
    const saved = asked || address.has("new") ? null : load();
    garden.invented = saved?.invented ?? [];
    garden.invented.forEach(learn);
    garden.plants = saved ? saved.plants.map((plant) => new Plant(plant)) : firstPlants(p.width);
    arrange(p);
    tools = new Tools(surface, canvas, garden);
    if (!garden.plants.length) say("Choose a seed and plant it");
    studio = makeStudio(Math.min(2.2, garden.meadow.plantScale * 1.12 * p.pixelDensity()));
    if (asked) return;
    setInterval(keep, 10000);
    document.addEventListener("visibilitychange", () => document.hidden && keep());
    addEventListener("pagehide", keep);
  };

  p.windowResized = () => {
    p.resizeCanvas(p.windowWidth, p.windowHeight);
    arrange(p);
  };

  p.draw = () => {
    const seconds = Math.min(0.05, p.deltaTime / 1000);
    time += seconds;
    tools.move(seconds, studio);
    if (garden.plants.some((plant) => plant.leaving && plant.gone >= 1)) {
      garden.plants = garden.plants.filter((plant) => !(plant.leaving && plant.gone >= 1));
      changed();
    }
    const ctx = p.drawingContext;
    const { meadow, sky, air, plants, scene, drift } = garden;

    for (const plant of plants) {
      plant.ready(studio);
      plant.move(seconds, wind, tools.hand?.speed ? tools.hand : null, drift);
    }
    if (!garden.standing && plants.every((plant) => plant.complete)) {
      garden.standing = true;
      performance.mark("garden-standing"); // How long visitors wait, for tests
    }
    drift.move(seconds, wind);
    helpThirsty();

    const hour = gardenTime.move(seconds);
    relight(hour);
    weather.move(seconds, { night: light.night, sunshine: light.sun.shine });
    if (event === "rainbow" || event === "aurora") weather[event] = 1;
    if (address.has("wild")) weather.wild = true;
    weatherOnPlants(seconds);
    sky.move(seconds, weather, calm.matches);
    air.move(seconds);

    const touched = plants.filter((plant) => plant.touch > 0.12).map((plant) => ({ plant, strength: clamp(plant.touch) }));
    const brushed = passes.next(touched, seconds);
    const { rest } = tools;
    if (tools.tool === "hand") discoveries.brushed(brushed, hour);
    discoveries.move(seconds, tools.spray, light.sun.shine);
    wildlife.move(seconds, { plants, meadow, air: weather.air, night: light.night, hand: tools.hand, rest, calm: calm.matches });
    sound.move(seconds, { brushed, width: p.width, weather, light, hour, pouring: tools.pouring, struck: sky.struck, bees: wildlife.hum(rest, p.width) });
    describe();

    sky.draw(ctx, weather);
    ctx.drawImage(garden.land, 0, 0, p.width, p.height);
    sky.drawMist(ctx, weather);

    if (garden.standing) detail = pace(p.deltaTime / 1000);
    // Never below one pixel per point, and always full without WebGL
    const density = batch.plain ? meadow.density : Math.max(meadow.density * detail, Math.min(meadow.density, 1));
    batch.begin(Math.round(p.width * density), Math.round(p.height * density), light.tint);
    const shade = Math.max(light.sun.shine, light.moon.shine * 0.5);
    for (const { plant, tuft, bank } of scene) {
      if (plant) plant.draw(batch, density, shade);
      else if (tuft) meadow.drawTuft(batch, tuft, wind, density);
      else air.drawBank(batch, density, bank, weather.air, sky.drift);
    }
    drift.draw(batch, density);
    wildlife.draw(batch, density, studio, meadow.plantScale);
    air.drawRain(batch, density, weather.air, calm.matches);
    batch.end();
    ctx.drawImage(batch.canvas, 0, 0, p.width, p.height);
    sky.drawOver(ctx);
    discoveries.draw(ctx, meadow.plantScale);
    wildlife.drawGlow(ctx, meadow.plantScale);
  };
}, document.querySelector("#garden"));
