// The Wildlife: bees and butterflies that visit open flowers by day, and fireflies at night

import { clamp, mix, noise, smooth } from "./random.js";
import { pointAt } from "./stem.js";

const NO_NECTAR = new Set(["fern", "grass"]);
const KINDS = {
  bee: { speed: 120, turn: 3.4, sits: [2.5, 7], size: 0.95, above: 5, shy: 90 },
  butterfly: { speed: 62, turn: 2, sits: [4, 11], size: 0.9, above: 3, shy: 130 },
};
const QUICK = 420; // Faster movements of the hand chase animals away, in pixels per second
const STILL = 2.5; // Seconds of rest before fireflies become curious

const any = (min, max) => min + Math.random() * (max - min);

// How many animals come, from the number of open flowers and the state of the air
export function visitors({ flowers, width, night, rain, wind, fog }) {
  const fair = (1 - smooth(0.05, 0.3, rain)) * (1 - smooth(1.4, 2.1, wind));
  const day = fair * (1 - smooth(0.1, 0.4, night)) * (1 - smooth(0.3, 0.8, fog));
  const room = clamp(width / 1200, 0.5, 1.2);
  return {
    bee: Math.round(clamp(flowers / 6, 0, 7) * day * room),
    butterfly: Math.round(clamp(flowers / 9, 0, 4) * day * room),
    firefly: Math.round(18 * room * fair * smooth(0.55, 0.9, night) * (1 - 0.6 * fog)),
  };
}

// The places where an animal can land now
export function openFlowers(plants) {
  const places = [];
  for (const plant of plants) {
    if (!plant.complete || plant.leaving || plant.droop > 0.6 || plant.shown < 3 || NO_NECTAR.has(plant.species)) continue;
    for (const stem of plant.stems) {
      if (!stem.heads.length) places.push({ plant, stem });
      for (const head of stem.heads) if (head.place && head.bloom.stage === "open") places.push({ plant, stem, head });
    }
  }
  return places;
}

// Where that place is on the screen at this moment, or null when the flower has gone
function spotOf({ plant, stem, head, aside }) {
  if (plant.leaving || (head && head.bloom.stage !== "open")) return null;
  const at = head ? head.place : stem.points && pointAt(stem.points, 0.78);
  return at && { x: plant.x + (at.x + aside) * plant.scale, y: plant.y + at.y * plant.scale };
}

export class Wildlife {
  #flyers = [];
  #fireflies = [];
  #untilNext = 1;
  #time = 0;

  get flyers() {
    return this.#flyers;
  }

  // hand is the moving pointer, rest is where a still pointer waits ({ x, y, for }); both can be null
  move(seconds, { plants, meadow, air, night, hand, rest, calm }) {
    this.#time += seconds;
    const open = openFlowers(plants);
    const want = visitors({ flowers: open.length, width: meadow.width, night, ...air });
    if (calm) for (const kind in want) want[kind] = Math.ceil(want[kind] / 2);

    if ((this.#untilNext -= seconds) <= 0) {
      this.#untilNext = any(0.4, 1.6);
      for (const kind in KINDS) {
        const here = this.#flyers.filter((flyer) => flyer.kind === kind && !flyer.leaving);
        if (here.length < want[kind]) this.#arrive(kind, meadow);
        else if (here.length > want[kind]) this.#go(here[0], meadow);
      }
    }
    for (const flyer of this.#flyers) this.#fly(flyer, seconds, { open, meadow, air, hand, calm });
    this.#flyers = this.#flyers.filter((flyer) => !(flyer.leaving && (flyer.x < -40 || flyer.x > meadow.width + 40)));
    this.#glow(seconds, want.firefly, meadow, hand, rest);
  }

  #arrive(kind, { width, horizon, back }) {
    const fromLeft = Math.random() < 0.5;
    this.#flyers.push({ kind, variant: Math.floor(Math.random() * 4), x: fromLeft ? -20 : width + 20, y: any(horizon * 0.8, back), vx: fromLeft ? 60 : -60, vy: 0, phase: any(0, 9), flap: any(0, 6), turn: 0, scale: 1, target: null, sitting: 0, scared: 0 });
  }

  #go(flyer, { width }) {
    Object.assign(flyer, { leaving: true, sitting: 0, target: null, way: flyer.x < width / 2 ? -1 : 1 });
  }

  #fly(flyer, seconds, { open, meadow, air, hand, calm }) {
    const { speed, turn, sits, above, shy } = KINDS[flyer.kind];
    flyer.scared = Math.max(0, flyer.scared - seconds);
    flyer.flap += seconds * (flyer.kind === "bee" ? 70 : flyer.sitting > 0 ? 1.6 : 13) * (calm ? 0.5 : 1);

    // A quick hand chases it away
    if (hand && Math.abs(hand.speed) > QUICK && !flyer.scared) {
      const [dx, dy] = [flyer.x - hand.x, flyer.y - hand.y];
      const far = Math.hypot(dx, dy) || 1;
      if (far < shy) Object.assign(flyer, { scared: 1.6, sitting: 0, target: null, vx: (dx / far) * speed * 2.6, vy: (dy / far) * speed * 1.6 - 60 });
    }

    let spot = flyer.target && spotOf(flyer.target);
    if (!spot) flyer.target = null;
    if (flyer.sitting > 0 && spot) {
      // It moves along with the flower
      flyer.sitting -= seconds;
      Object.assign(flyer, { x: spot.x, y: spot.y - above * flyer.scale, vx: 0, vy: 0 });
      flyer.turn += ((flyer.kind === "bee" ? 0.1 : flyer.rests) - flyer.turn) * Math.min(1, seconds * 5);
      if (flyer.sitting > 0) return;
      flyer.target = null;
      spot = null;
      flyer.vy = -40;
    }
    flyer.sitting = 0;
    if (!flyer.target && !flyer.scared && !flyer.leaving && open.length) {
      // The next flower is usually a near one
      const choices = Array.from({ length: 4 }, () => open[Math.floor(Math.random() * open.length)]);
      const near = ({ plant }) => Math.hypot(plant.x - flyer.x, plant.y - flyer.y) + (Math.abs(plant.x - flyer.x) < 12 ? 300 : 0);
      flyer.target = { ...choices.sort((a, b) => near(a) - near(b))[0], aside: any(-7, 7) };
      spot = spotOf(flyer.target);
    }

    const t = this.#time;
    const wander = flyer.kind === "bee" ? 46 : 74;
    let [wx, wy] = flyer.leaving ? [flyer.way * speed * 1.3, -20] : [flyer.vx * 0.6, -6];
    if (spot) {
      const [dx, dy] = [spot.x - flyer.x, spot.y - above * flyer.scale - flyer.y];
      const far = Math.hypot(dx, dy);
      if (far < 5 && !flyer.scared) Object.assign(flyer, { sitting: any(...sits), rests: any(-0.5, 0.5), scale: flyer.target.plant.scale });
      const pace = speed * clamp(far / 70, 0.28, 1);
      [wx, wy] = [(dx / (far || 1)) * pace, (dy / (far || 1)) * pace];
      flyer.scale = mix(flyer.scale, flyer.target.plant.scale, Math.min(1, seconds * 1.5));
    }
    // Close to a flower it flies straight, otherwise in an uneven line
    const loose = wander * (spot ? clamp(Math.hypot(spot.x - flyer.x, spot.y - flyer.y) / 90) : 1);
    wx += (noise(t * 1.3 + flyer.phase * 7, 1) - 0.5) * 2 * loose + (air.wind - 1) * 8;
    wy += (noise(t * 1.7 + flyer.phase * 5, 9) - 0.5) * 2 * loose + (flyer.kind === "butterfly" ? Math.sin(flyer.flap) * 26 * clamp(loose / 60) : 0);
    if (flyer.y < meadow.horizon * 0.5) wy += 60;
    const grip = Math.min(1, seconds * (flyer.scared ? 0.8 : turn));
    flyer.vx += (wx - flyer.vx) * grip;
    flyer.vy += (wy - flyer.vy) * grip;
    flyer.x += flyer.vx * seconds;
    flyer.y += flyer.vy * seconds;
    flyer.turn += (clamp(flyer.kind === "bee" ? flyer.vy / 260 : flyer.vx / 120, -0.6, 0.6) - flyer.turn) * Math.min(1, seconds * 4);
  }

  // How near the nearest bee is to the pointer, 0 to 1, for its hum
  hum(pointer, width) {
    const bees = this.#flyers.filter(({ kind }) => kind === "bee");
    if (!bees.length) return 0;
    const near = pointer ? Math.max(...bees.map((bee) => 1 - clamp(Math.hypot(bee.x - pointer.x, bee.y - pointer.y) / Math.min(260, width * 0.3)))) : 0;
    return 0.12 + 0.88 * near;
  }

  draw(ctx, density, studio, size) {
    const get = (painting, variant = 0) => studio("animals", painting, variant);
    for (const flyer of this.#flyers) {
      const scale = KINDS[flyer.kind].size * size * mix(0.75, 1, clamp(flyer.scale / size)) * density;
      const [x, y] = [flyer.x * density, flyer.y * density];
      if (flyer.kind === "bee") {
        const [bee, wing] = [get("bee"), get("beeWing")];
        if (!bee || !wing) continue;
        if (Math.abs(flyer.vx) > 12) flyer.side = Math.sign(flyer.vx);
        const side = flyer.side ?? 1;
        const flaps = flyer.sitting > 0 ? [-1.25, -1.05] : [Math.sin(flyer.flap) * 0.75 - 0.25, Math.sin(flyer.flap + 0.5) * 0.75 - 0.5];
        put(ctx, wing, x, y, scale, side, flyer.turn, [-0.6, -3], flaps[1]);
        put(ctx, bee, x, y, scale, side, flyer.turn);
        put(ctx, wing, x, y, scale, side, flyer.turn, [0.6, -3], flaps[0]);
      } else {
        const [wing, body] = [get("wing", flyer.variant), get("butterfly")];
        if (!wing || !body) continue;
        const open = flyer.sitting > 0 ? 0.55 + 0.4 * Math.sin(flyer.flap) : 0.6 + 0.4 * Math.sin(flyer.flap);
        for (const side of [-1, 1]) put(ctx, wing, x, y, scale, side * Math.max(0.12, open), flyer.turn);
        put(ctx, body, x, y, scale, 1, flyer.turn);
      }
    }
  }

  // ---- Fireflies

  #glow(seconds, want, { width, height, horizon }, hand, rest) {
    const flies = this.#fireflies;
    if (flies.length < want) flies.push({ x: any(0, width), y: any(horizon * 1.15, height * 0.9), home: [Math.random(), Math.random()], phase: any(0, 60), rhythm: any(3.5, 6.5), shown: 0, near: 0, orbit: any(24, 74) });
    const t = this.#time;
    flies.forEach((fly, i) => {
      fly.shown = clamp(fly.shown + (i < want ? seconds : -seconds) / 3);
      const curious = rest && rest.for > STILL + (i % 9) * 0.5 && i < 14;
      fly.near += ((curious ? 1 : 0) - fly.near) * Math.min(1, seconds * (curious ? 0.5 : 1.2));
      let x = mix(0.03, 0.97, fly.home[0]) * width + (noise(t * 0.09 + fly.phase, 3) - 0.5) * 260;
      let y = mix(horizon * 1.15, height * 0.88, fly.home[1]) + (noise(t * 0.11 + fly.phase, 8) - 0.5) * 150;
      if (curious) fly.around = rest;
      if (fly.around) {
        // They circle slowly around the visitor
        const a = t * (i % 2 ? 0.5 : -0.4) + fly.phase;
        x = mix(x, fly.around.x + Math.cos(a) * fly.orbit, fly.near);
        y = mix(y, fly.around.y + Math.sin(a * 1.2) * fly.orbit * 0.7, fly.near);
      }
      if (hand && Math.abs(hand.speed) > QUICK) {
        const far = Math.hypot(fly.x - hand.x, fly.y - hand.y);
        if (far < 120) fly.near = 0;
      }
      const grip = Math.min(1, seconds * 0.9);
      fly.x += (x - fly.x) * grip;
      fly.y += (y - fly.y) * grip;
    });
    this.#fireflies = flies.filter((fly, i) => i < want || fly.shown > 0);
  }

  // Their light lies over the dark garden
  drawGlow(ctx, size) {
    if (!this.#fireflies.length) return;
    ctx.globalCompositeOperation = "lighter";
    for (const { x, y, phase, rhythm, shown, near } of this.#fireflies) {
      // Each light swells and fades slowly; quick flashes can harm people
      const light = smooth(-0.35, 0.8, Math.sin(((this.#time + phase) / rhythm) * Math.PI * 2));
      const wide = 46 * size;
      ctx.globalAlpha = shown * Math.max(light, near * 0.45);
      if (ctx.globalAlpha > 0.01) ctx.drawImage(glow(), x - wide / 2, y - wide / 2, wide, wide);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
}

// Draws a part of an animal; side mirrors it, and at and angle place it on the body
function put(ctx, { on, left, top, width, height }, x, y, scale, side, turn, at = [0, 0], angle = 0) {
  const body = turn * Math.sign(side);
  const [c, s] = [Math.cos(body) * scale, Math.sin(body) * scale];
  const [pc, ps] = [Math.cos(angle), Math.sin(angle)];
  // The matrix of the body, mirrored, times the one of the part
  const [a, b, d, e] = [c * side, s * Math.abs(side), -s * Math.sign(side), c];
  ctx.setTransform(a * pc + d * ps, b * pc + e * ps, -a * ps + d * pc, -b * ps + e * pc, x + a * at[0] + d * at[1], y + b * at[0] + e * at[1]);
  ctx.drawImage(on.canvas, on.x, on.y, on.w, on.h, -left, -top, width, height);
}

let light;
function glow() {
  if (light) return light;
  light = document.createElement("canvas");
  light.width = light.height = 64;
  const ctx = light.getContext("2d");
  const shine = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, color] of [[0, "rgba(255,255,214,1)"], [0.07, "rgba(240,250,140,0.95)"], [0.16, "rgba(200,226,80,0.42)"], [0.45, "rgba(150,190,50,0.11)"], [1, "rgba(120,160,40,0)"]]) shine.addColorStop(at, color);
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, 64, 64);
  return light;
}
