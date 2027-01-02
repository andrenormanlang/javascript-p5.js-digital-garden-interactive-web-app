import { expect, test } from "bun:test";
import { Ground } from "../public/js/ground.js";
import { Plant } from "../public/js/plant.js";
import { makeRandom } from "../public/js/random.js";
import { Tune } from "../public/js/voice.js";
import { WEATHERS, Weather } from "../public/js/weather.js";
import { Wildlife, openFlowers, visitors } from "../public/js/wildlife.js";

const meadow = new Ground(1400, 800);
const grown = (species, across, seed = 5) => {
  const plant = new Plant({ species, across, depth: 0.5, seed, moisture: 1 });
  plant.place(meadow);
  plant.complete = true;
  plant.shown = 9;
  plant.bloom();
  plant.pose(1);
  for (const stem of plant.stems) for (const head of stem.heads) head.place = stem.points.at(-1);
  return plant;
};
const plants = ["rose", "daisy", "poppy", "tulip", "marigold", "lily"].map((species, i) => grown(species, 0.1 + i * 0.15));
const air = WEATHERS.sun.air;
const run = (wildlife, seconds, changes) => {
  for (let i = 0; i < seconds * 30; i++) wildlife.move(1 / 30, { plants, meadow, air, night: 0, hand: null, rest: null, calm: false, ...changes });
};

test("animals come at the right time and in the right weather", () => {
  const at = (changes) => visitors({ flowers: 40, width: 1400, night: 0, ...air, ...changes });
  expect(at().bee).toBeGreaterThan(3);
  expect(at().butterfly).toBeGreaterThan(1);
  expect(at().firefly).toBe(0);
  expect(at({ night: 1 })).toMatchObject({ bee: 0, butterfly: 0 });
  expect(at({ night: 1 }).firefly).toBeGreaterThan(8);
  for (const kind of ["rain", "storm"]) expect(Object.values(visitors({ flowers: 40, width: 1400, night: 1, ...WEATHERS[kind].air }))).toEqual([0, 0, 0]);
  expect(at({ flowers: 0 })).toMatchObject({ bee: 0, butterfly: 0 });
});

test("bees and butterflies land on open flowers, and leave when it rains", () => {
  const wildlife = new Wildlife();
  let landed = 0;
  for (let i = 0; i < 60; i++) {
    run(wildlife, 1);
    for (const flyer of wildlife.flyers) {
      expect(Number.isFinite(flyer.x + flyer.y)).toBe(true);
      if (flyer.sitting > 0) {
        landed++;
        expect(openFlowers(plants).some(({ plant }) => plant === flyer.target.plant)).toBe(true);
      }
    }
  }
  expect(landed).toBeGreaterThan(30);
  run(wildlife, 40, { air: WEATHERS.rain.air });
  expect(wildlife.flyers).toHaveLength(0);
});

test("a quick hand chases an animal away, a slow one does not", () => {
  for (const [speed, stays] of [[100, true], [900, false]]) {
    const wildlife = new Wildlife();
    let sitting;
    for (let i = 0; i < 2000 && !sitting; i++) {
      run(wildlife, 0.05);
      sitting = wildlife.flyers.find((flyer) => flyer.sitting > 2);
    }
    wildlife.move(1 / 30, { plants, meadow, air, night: 0, hand: { x: sitting.x + 10, y: sitting.y, speed }, rest: null, calm: false });
    expect(sitting.sitting > 0).toBe(stays);
  }
});

test("five rising notes make a tune", () => {
  const play = (...notes) => {
    const tune = new Tune();
    return notes.map((hertz, i) => tune.add(hertz, i)).indexOf(true);
  };
  expect(play(100, 120, 150, 180, 200)).toBe(4);
  expect(play(100, 120, 150, 150, 180, 200)).toBe(-1);
  expect(play(300, 100, 120, 150, 180, 200)).toBe(5);
  const slow = new Tune();
  expect([1, 2, 3, 4, 5].some((hertz) => slow.add(hertz, hertz * 10))).toBe(false);
});

test("a wave opens every flower, and seeds only fly from ripe dandelions", () => {
  const daisy = grown("daisy", 0.5);
  daisy.age += 300;
  daisy.flower();
  daisy.burst();
  expect(daisy.stems.every(({ heads }) => heads.every(({ bloom }) => bloom.stage === "open"))).toBe(true);
  const dandelion = grown("dandelion", 0.5);
  const heads = dandelion.stems.flatMap((stem) => stem.heads);
  for (const head of heads) head.petal.image = {};
  expect(dandelion.blow()).toHaveLength(0);
  heads[0].bloom = { stage: "bare", part: 0.5 };
  expect(dandelion.blow()).toEqual([heads[0]]);
  // The seed heads are bare now and grow new buds, once
  dandelion.stems[0].heads[0].bloom = { stage: "bare", part: 0.5 };
  expect(dandelion.flower()).toContain(heads[0]);
  expect(dandelion.blow()).not.toContain(heads[0]);
});

test("psychedelic sky events are rare", () => {
  let wild = 0;
  for (let seed = 1; seed <= 600; seed++) {
    const weather = new Weather(makeRandom(seed * 7), "sun");
    weather.move(0.1, { night: 0, sunshine: 1 });
    weather.move(0.1, { night: 1, sunshine: 0 });
    if (weather.wild) wild++;
  }
  expect(wild).toBeGreaterThan(4);
  expect(wild).toBeLessThan(45);
});
