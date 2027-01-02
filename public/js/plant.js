// One plant in the garden: where it stands, how it moves and how it is drawn

import { bloomAt, bloomRhythm, drooping, dry } from "./life.js";
import { clamp, makeRandom, mix, smooth } from "./random.js";
import { SPECIES } from "./species/index.js";
import { pointAt, stemPoints, swing } from "./stem.js";

const GROW_SECONDS = 2.2;
const LEAVE_SECONDS = 0.7;

export class Plant {
  // across and depth are shares of the meadow, 0 to 1, so a plant keeps its place when the window changes.
  // age is in seconds and moisture goes from 1, just watered, to 0, completely dry.
  constructor({ species, across, depth, seed, age = 0, moisture }) {
    const random = makeRandom(seed);
    const kind = SPECIES[species];
    Object.assign(this, { species, across, depth, seed, age, moisture: moisture ?? random.between(0.7, 1), shown: 0, soft: kind.soft ?? 1, thirst: kind.thirst ?? 1 });
    this.droop = drooping(this.moisture);
    this.touch = 0;
    const shape = kind.grow(makeRandom(seed));
    this.base = shape.base;
    this.front = shape.front;
    this.stems = shape.stems.map((stem) => ({
      curve: 0,
      ...stem,
      heads: [stem.head, ...(stem.side ?? [])].filter(Boolean).map((head) => ({ ...head, rhythm: bloomRhythm(random) })),
      // A dry stem hangs to the side it already leans to
      hangs: Math.sign(stem.angle + (stem.curve ?? 0) * 0.5) || 1,
      state: { bend: 0, speed: 0 },
      phase: random.next() * 20,
    }));
    this.tall = Math.max(...shape.stems.map((stem) => stem.length));
    this.flower();
  }

  // Asks for every painting that is visible now; true as soon as all of them are ready.
  // The pictures for later stages follow when the plant is already standing.
  ready(get) {
    if (this.stocked) return true;
    const fetch = (parts) => {
      let all = true;
      for (const part of parts) {
        part.image ??= get(this.species, part.painting, part.variant);
        if (!part.image) all = false;
      }
      return all;
    };
    const heads = this.stems.flatMap((stem) => stem.heads);
    this.complete ||= fetch([this.base, this.front, ...this.stems.flatMap((stem) => [stem.look, ...stem.leaves]), ...heads.flatMap((head) => [head.stalk, picture(head)])].filter(Boolean));
    if (this.complete) this.stocked = fetch(heads.flatMap((head) => [head, head.bud, head.bare, head.petal]).filter(Boolean));
    return this.complete;
  }

  // All flowers open, for a picture in the Seed Tray
  bloom() {
    for (const stem of this.stems) {
      stem.hooked = 0;
      for (const head of stem.heads) head.bloom = { stage: "open", part: 0 };
    }
  }

  place(meadow) {
    const spot = meadow.spot(this.across, this.depth);
    this.x = spot.x;
    this.y = spot.y;
    this.scale = spot.scale;
  }

  water(amount = 1) {
    this.moisture = Math.min(1, this.moisture + amount);
  }

  // A push, as if a hand went by
  nudge(strength) {
    this.pushed = 0.5;
    for (const stem of this.stems) stem.state.speed += strength * stem.flex;
  }

  // Opens every flower at once, as part of a wave through the garden
  burst() {
    this.pop = 0;
    this.pushed = 0.35;
    for (const { heads } of this.stems) {
      for (const head of heads) {
        if (head.bloom.stage === "open") continue;
        head.rhythm.offset += head.rhythm.period * 0.01 - ((this.age + head.rhythm.offset) % head.rhythm.period);
        head.bloom = bloomAt(this.age, head.rhythm);
      }
    }
  }

  // Lets the wind take the ripe seeds. Returns the heads that they came from.
  blow() {
    const ripe = this.stems.flatMap(({ heads }) => heads).filter((head) => head.seeds && head.bloom.stage === "bare" && head.place && head.petal.image);
    for (const { rhythm } of ripe) rhythm.offset += rhythm.period * 0.8201 - ((this.age + rhythm.offset) % rhythm.period);
    return ripe;
  }

  // Cut by the visitor; the garden takes it away when it is gone
  leave(drift) {
    this.leaving = true;
    this.gone = 0;
    for (const stem of this.stems) {
      for (const head of stem.heads) {
        if (head.bloom.stage !== "open" || !head.petal?.image || !head.place || head.seeds) continue;
        drift.petals(head.petal.image, this.x + head.place.x * this.scale, this.y + head.place.y * this.scale, this.y, this.scale);
      }
    }
  }

  comeBack() {
    this.leaving = false;
    this.gone = this.shown = 0;
  }

  // The highest point on the screen
  top() {
    let top = 0;
    for (const { points = [] } of this.stems) for (const point of points) top = Math.min(top, point.y);
    return this.y + (top - 24) * this.scale;
  }

  // Looks up the stage of every flower and returns what has just fallen off
  flower() {
    const fallen = [];
    for (const stem of this.stems) {
      for (const head of stem.heads) {
        const before = head.bloom?.stage;
        head.bloom = bloomAt(this.age, head.rhythm);
        const { stage } = head.bloom;
        if (before === "open" && stage === "falling" && !head.seeds) fallen.push(head);
        if (before === "bare" && stage === "bud" && head.seeds) fallen.push(head);
      }
      // A poppy hangs its head until it opens
      const [{ bud, bloom } = {}] = stem.heads;
      if (stem.hook) stem.hooked = !bud?.hanging ? 0 : bloom.stage === "bud" ? smooth(0, 0.3, bloom.part) : bloom.stage === "opening" ? 1 - smooth(0, 0.45, bloom.part) : 0;
    }
    return fallen;
  }

  move(seconds, wind, brush, drift) {
    if (!this.complete) return;
    if (this.leaving) this.gone = Math.min(1, this.gone + seconds / LEAVE_SECONDS);
    this.shown += seconds;
    this.age += seconds;
    if (this.pop < 1) this.pop += seconds / 1.3;
    this.moisture = dry(this.moisture, seconds, this.thirst);
    // Standing up again takes a few seconds
    this.droop += (drooping(this.moisture) - this.droop) * Math.min(1, seconds * 0.9);
    for (const head of this.flower()) {
      if (!head.petal?.image || !head.place) continue;
      const x = this.x + head.place.x * this.scale;
      const y = this.y + head.place.y * this.scale;
      if (head.seeds) drift.seeds(head.petal.image, x, y, this.scale);
      else drift.petals(head.petal.image, x, y, this.y, this.scale);
    }
    this.touch = this.pushed ?? 0; // How strongly the hand touches it in this frame, 0 and up
    this.pushed = 0;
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
        this.touch = Math.max(this.touch, near * clamp(Math.abs(brush.speed) / 900, 0, 1.4));
      }
      swing(stem.state, force, stem.flex, seconds);
    }
  }

  // An open flower from which the wind can take a petal, with its place on the screen
  looseHead() {
    const open = this.stems.flatMap((stem) => stem.heads).filter((head) => head.petal?.image && head.place && !head.seeds && head.bloom.stage === "open");
    const head = open[Math.floor(Math.random() * open.length)];
    return head && { image: head.petal.image, x: this.x + head.place.x * this.scale, y: this.y + head.place.y * this.scale };
  }

  // How far a point on the screen is from this plant, in pixels
  distanceTo(x, y) {
    let nearest = Math.hypot((x - this.x) * 0.8, (y - this.y) * 1.3);
    for (const { points = [] } of this.stems) {
      for (const point of points) nearest = Math.min(nearest, Math.hypot(this.x + point.x * this.scale - x, this.y + point.y * this.scale - y));
    }
    return nearest;
  }

  // Drawing is done in as few steps as possible: many small ones make a full garden slow
  // shade is how clearly the sun throws shadows, 0 to 1; null leaves the shadow out
  draw(ctx, density, shade = 1) {
    if (!this.complete) return;
    const gone = this.gone ?? 0;
    const growth = smooth(0, GROW_SECONDS, this.shown) * (1 - gone * 0.6);
    const size = this.scale * density;
    const origin = [this.x * density, this.y * density, size];
    const droop = this.droop * this.soft;
    const visible = clamp(this.shown * 2) * (1 - gone);
    ctx.globalAlpha = shade === null ? 0 : visible * mix(0.45, 1, shade);

    // The shadow of the whole plant falls to the right, away from the sun
    ctx.setTransform(size, 0, 0.5 * size, 0.3 * size, origin[0] + 30 * size, origin[1] + 2 * size);
    ctx.drawImage(softShadow(), -80, -80, 160, 160);
    ctx.globalAlpha = visible;
    image(ctx, origin, this.base.image, 0, 0, 0, 1);

    const { stems } = this;
    this.pose(growth);
    for (const stem of stems) this.drawLeaves(ctx, origin, stem, growth, droop, true);
    for (const stem of stems) drawStem(ctx, origin, stem);
    for (const stem of stems) {
      this.drawLeaves(ctx, origin, stem, growth, droop, false);
      for (const head of stem.heads) this.drawHead(ctx, origin, stem, head, growth, droop);
    }
    if (this.front) image(ctx, origin, this.front.image, 0, 0, 0, 1);
    ctx.globalAlpha = 1;
  }

  // Works out the line of every stem
  pose(growth) {
    const droop = this.droop * this.soft;
    for (const stem of this.stems) {
      const hook = (stem.hook ?? 0) * (stem.hooked ?? 0);
      const shape = { ...stem, hook, steps: Math.abs(hook) > 0.3 ? 14 : stem.steps + (droop > 0.25 ? 2 : 0), curve: stem.curve + stem.hangs * droop * 1.75 };
      stem.points = stemPoints(shape, stem.state.bend * (1 - droop * 0.5), 0.25 + 0.75 * growth);
    }
  }

  // Draws the whole plant into a small picture of the given size
  portrait(ctx, width, height, density) {
    Object.assign(this, { x: 0, y: 0, scale: 1, shown: 9 });
    this.pose(1);
    // Everything must fit: the soil, the tips of the stems and the whole flowers
    let [wide, high] = [62, 0];
    for (const { points, heads } of this.stems) {
      for (const point of points) [wide, high] = [Math.max(wide, Math.abs(point.x) + 20), Math.max(high, 8 - point.y)];
      for (const head of heads) {
        const tip = pointAt(points, head.at ?? 1);
        const size = (Math.max(head.image.height, head.image.width) * head.scale) / 2 + (head.out ?? 0);
        [wide, high] = [Math.max(wide, Math.abs(tip.x) + size), Math.max(high, size - tip.y, head.image.top * head.scale + 4 - tip.y)];
      }
    }
    const base = 34;
    const scale = Math.min(width / 2 / wide, height / (base + high));
    Object.assign(this, { x: width / 2, y: height - base * scale, scale });
    this.draw(ctx, density, null);
  }

  drawLeaves(ctx, origin, stem, growth, droop, behind) {
    for (const part of stem.leaves) {
      if (part.behind !== behind) continue;
      const p = pointAt(stem.points, part.at);
      const flutter = Math.sin(this.shown * 2.1 + stem.phase + part.at * 30) * 0.025 + stem.state.speed * 0.07;
      const hang = (Math.sign(part.angle) || 1) * droop * 0.85;
      image(ctx, origin, part.image, p.x, p.y, p.angle + part.angle + hang + flutter, part.scale * smooth(part.at * 0.5, part.at * 0.5 + 0.5, growth));
    }
  }

  drawHead(ctx, origin, stem, head, growth, droop) {
    let { x, y, angle } = pointAt(stem.points, head.at ?? 1);
    const turn = angle + head.nod;
    if (head.stalk) {
      image(ctx, origin, head.stalk.image, x, y, turn, 1);
      x += Math.sin(turn) * head.out;
      y -= Math.cos(turn) * head.out;
    }
    head.place = { x, y };
    const shown = picture(head);
    const painting = shown.image ?? head.image;
    if (!painting) return;
    const hanging = shown.hanging ? -Math.sign(stem.hook) * Math.PI : head.nod;
    const facing = angle * 0.85 + hanging + stem.hangs * droop * 0.45 + stem.state.speed * 0.05;
    image(ctx, origin, painting, x, y, facing, head.scale * fullness(head) * smooth(0.35, 1, growth) * (this.pop < 1 ? 1 + 0.35 * Math.sin(Math.PI * this.pop) : 1));
  }
}

// Which painting a flower shows at its stage
function picture(head) {
  const { stage, part } = head.bloom;
  if (stage === "bare") return head.bare ?? head;
  if (stage === "bud" || (stage === "opening" && part < 0.45)) return head.bud ?? head;
  return head;
}

// How large it is at that stage
function fullness({ bloom: { stage, part }, bud }) {
  if (stage === "falling") return mix(1, bud ? 0.6 : 0.45, part);
  if (stage === "bud") return bud ? mix(0.35, 1, smooth(0, 0.7, part)) : mix(0.45, 0.75, part);
  if (stage === "opening") return bud ? (part < 0.45 ? 1 : mix(0.4, 1, smooth(0.45, 1, part))) : mix(0.75, 1, part);
  return stage === "bare" && !bud ? 0.45 : 1;
}

let shadow;
function softShadow() {
  if (shadow) return shadow;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 160;
  const ctx = canvas.getContext("2d");
  const shade = ctx.createRadialGradient(80, 80, 8, 80, 80, 78);
  shade.addColorStop(0, "rgba(26,40,16,0.42)");
  shade.addColorStop(1, "rgba(26,40,16,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 160, 160);
  return (shadow = canvas);
}

// Bends the painting of a straight stem by drawing it in short pieces
function drawStem(ctx, [ox, oy, size], { look, points, width }) {
  const { on, left, top, width: wide } = look.image;
  const perUnit = on.w / wide;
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
    ctx.drawImage(on.canvas, on.x, on.y + from * perUnit, on.w, (share + over) * perUnit, -left, -share - over, wide, share + over);
  }
}

// Draws a painting at a point of the plant, turned and scaled
function image(ctx, [ox, oy, size], { on, left, top, width, height }, x, y, angle, scale) {
  if (scale < 0.02) return;
  const c = Math.cos(angle) * scale * size;
  const s = Math.sin(angle) * scale * size;
  ctx.setTransform(c, s, -s, c, ox + x * size, oy + y * size);
  ctx.drawImage(on.canvas, on.x, on.y, on.w, on.h, -left, -top, width, height);
}
