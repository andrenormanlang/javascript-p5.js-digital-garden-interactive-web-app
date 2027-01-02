// One plant in the garden: where it stands, how it moves and how it is drawn

import { clamp, makeRandom, smooth } from "./random.js";
import { SPECIES } from "./species/index.js";
import { pointAt, stemPoints, swing } from "./stem.js";

const GROW_SECONDS = 2.2;

export class Plant {
  // across and depth are shares of the meadow, 0 to 1, so a plant keeps its place when the window changes
  constructor({ species, across, depth, seed }) {
    Object.assign(this, { species, across, depth, seed, age: 0 });
    const random = makeRandom(seed);
    const shape = SPECIES[species].grow(random);
    this.base = shape.base;
    this.front = shape.front;
    this.stems = shape.stems.map((stem) => ({
      ...stem,
      state: { bend: 0, speed: 0 },
      phase: random.next() * 20,
    }));
  }

  // Asks for every painting; true as soon as all of them are ready
  ready(get) {
    if (this.complete) return true;
    const parts = [this.base, this.front, ...this.stems.flatMap((stem) => [stem.look, stem.head, ...stem.leaves])].filter(Boolean);
    let complete = true;
    for (const part of parts) {
      part.image = get(this.species, part.painting, part.variant);
      if (!part.image) complete = false;
    }
    this.complete = complete;
    return complete;
  }

  place(meadow) {
    const spot = meadow.spot(this.across, this.depth);
    this.x = spot.x;
    this.y = spot.y;
    this.scale = spot.scale;
  }

  move(seconds, wind, brush) {
    if (!this.complete) return;
    this.age += seconds;
    for (const stem of this.stems) {
      let force = wind(this.x + stem.x * 4, stem.phase);
      if (brush && stem.points) {
        // The hand pushes a stem where it crosses it, and more easily near the tip
        const hx = (brush.x - this.x) / this.scale;
        const hy = (brush.y - this.y) / this.scale;
        let near = 0;
        stem.points.forEach((point, i) => {
          const d = Math.hypot(point.x - hx, point.y - hy);
          near = Math.max(near, (1 - clamp(d / 55)) * (0.25 + (0.75 * i) / stem.points.length));
        });
        force += clamp(brush.speed / 260, -3.4, 3.4) * near * 30;
      }
      swing(stem.state, force, stem.flex, seconds);
    }
  }

  // Drawing is done in as few steps as possible: many small ones make a full garden slow
  draw(ctx, density) {
    if (!this.complete) return;
    const growth = smooth(0, GROW_SECONDS, this.age);
    const size = this.scale * density;
    const origin = [this.x * density, this.y * density, size];
    ctx.globalAlpha = clamp(this.age * 2);

    // The shadow of the whole plant falls to the right, away from the sun
    ctx.setTransform(size, 0, 0.5 * size, 0.3 * size, origin[0] + 30 * size, origin[1] + 2 * size);
    ctx.drawImage(SHADOW, -80, -80, 160, 160);
    image(ctx, origin, this.base.image, 0, 0, 0, 1);

    const { stems } = this;
    for (const stem of stems) stem.points = stemPoints(stem, stem.state.bend, 0.25 + 0.75 * growth);
    for (const stem of stems) this.drawLeaves(ctx, origin, stem, growth, true);
    for (const stem of stems) drawStem(ctx, origin, stem);
    for (const stem of stems) {
      this.drawLeaves(ctx, origin, stem, growth, false);
      const tip = stem.points[stem.points.length - 1];
      const { head } = stem;
      image(ctx, origin, head.image, tip.x, tip.y, tip.angle * 0.85 + head.nod + stem.state.speed * 0.05, head.scale * smooth(0.35, 1, growth));
    }
    if (this.front) image(ctx, origin, this.front.image, 0, 0, 0, 1);
    ctx.globalAlpha = 1;
  }

  drawLeaves(ctx, origin, stem, growth, behind) {
    for (const part of stem.leaves) {
      if (part.behind !== behind) continue;
      const p = pointAt(stem.points, part.at);
      const flutter = Math.sin(this.age * 2.1 + stem.phase + part.at * 30) * 0.025 + stem.state.speed * 0.07;
      image(ctx, origin, part.image, p.x, p.y, p.angle + part.angle + flutter, part.scale * smooth(part.at * 0.5, part.at * 0.5 + 0.5, growth));
    }
  }
}

const SHADOW = (() => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 160;
  const ctx = canvas.getContext("2d");
  const shade = ctx.createRadialGradient(80, 80, 8, 80, 80, 78);
  shade.addColorStop(0, "rgba(26,40,16,0.42)");
  shade.addColorStop(1, "rgba(26,40,16,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 160, 160);
  return canvas;
})();

// Bends the painting of a straight stem by drawing it in short pieces
function drawStem(ctx, [ox, oy, size], { look, points, width }) {
  const { canvas, left, top, width: wide } = look.image;
  const perUnit = canvas.width / wide;
  const pieces = points.length - 1;
  const share = top / pieces;
  for (let i = 0; i < pieces; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const reach = Math.hypot(b.x - a.x, b.y - a.y);
    if (reach < 0.01) continue;
    const c = Math.cos(a.angle) * size;
    const s = Math.sin(a.angle) * size;
    const stretch = reach / share;
    ctx.setTransform(c * width, s * width, -s * stretch, c * stretch, ox + a.x * size, oy + a.y * size);
    // Every piece reaches a little under the next one, so that no gaps show in a bend
    const over = i < pieces - 1 ? Math.min(1.2, share * 0.15) : 0;
    const from = Math.max(0, top - (i + 1) * share - over);
    ctx.drawImage(canvas, 0, from * perUnit, canvas.width, (share + over) * perUnit, -left, -share - over, wide, share + over);
  }
}

// Draws a painting at a point of the plant, turned and scaled
function image(ctx, [ox, oy, size], { canvas, left, top, width, height }, x, y, angle, scale) {
  if (scale < 0.02) return;
  const c = Math.cos(angle) * scale * size;
  const s = Math.sin(angle) * scale * size;
  ctx.setTransform(c, s, -s, c, ox + x * size, oy + y * size);
  ctx.drawImage(canvas, -left, -top, width, height);
}
