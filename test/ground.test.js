import { expect, test } from "bun:test";
import { CutPlants, Ground } from "../public/js/ground.js";
import { Plant } from "../public/js/plant.js";
import { pack, unpack } from "../public/js/save.js";

const SIZES = [[1440, 860], [390, 844], [844, 390], [2560, 1300]];

test("a point on the ground and the place of a plant match, on every screen", () => {
  for (const [width, height] of SIZES) {
    const ground = new Ground(width, height);
    for (const [across, depth] of [[0, 0], [0.3, 0.8], [1, 1]]) {
      const { x, y } = ground.spot(across, depth);
      const found = ground.find(x, y);
      expect(found.across).toBeCloseTo(across);
      expect(found.depth).toBeCloseTo(depth);
      expect(y).toBeLessThan(height);
    }
    expect(ground.find(width / 2, ground.horizon - 1)).toBeNull();
  }
});

test("points beside the ground are moved onto it", () => {
  const ground = new Ground(1440, 860);
  expect(ground.find(-50, 2000)).toEqual({ across: 0, depth: 1 });
  expect(ground.find(1440, ground.horizon + 1)).toEqual({ across: 1, depth: 0 });
});

test("plants need room, and a garden can be full", () => {
  const ground = new Ground(1440, 860);
  const plants = [{ across: 0.5, depth: 0.5 }];
  expect(ground.refuses({ across: 0.51, depth: 0.5 }, plants)).toBe("close");
  expect(ground.refuses({ across: 0.7, depth: 0.5 }, plants)).toBeNull();
  expect(ground.refuses({ across: 0.7, depth: 0.5 }, Array(60).fill({ across: 0.1, depth: 0 }))).toBe("full");
});

test("the largest garden fits on every screen", () => {
  for (const [width, height] of SIZES) {
    const ground = new Ground(width, height);
    const plants = [];
    for (let i = 0; i < 20000 && plants.length < ground.most; i++) {
      const place = { across: (i * 0.618) % 1, depth: (i * 0.7549) % 1 };
      if (!ground.refuses(place, plants)) plants.push(place);
    }
    expect({ width, height, planted: plants.length }).toEqual({ width, height, planted: ground.most });
  }
});

test("cut plants come back, the last one first", () => {
  const cut = new CutPlants();
  expect(cut.any).toBe(false);
  cut.add("rose");
  cut.add("fern");
  expect([cut.last(), cut.last(), cut.last(), cut.any]).toEqual(["fern", "rose", undefined, false]);
});

test("a plant that is being cut is not saved, and an emptied garden stays empty", () => {
  const plant = new Plant({ species: "rose", across: 0.5, depth: 0.5, seed: 4 });
  plant.leave({ petals() {} });
  expect(unpack(pack([plant], 0), 0).plants).toEqual([]);
  plant.comeBack();
  expect(unpack(pack([plant], 0), 0).plants).toHaveLength(1);
});
