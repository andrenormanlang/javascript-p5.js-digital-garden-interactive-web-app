// Small things in the air: falling petals, dandelion seeds and drops of water

import { mix } from "./random.js";

let drop;
function waterDrop() {
  if (drop) return drop;
  const canvas = document.createElement("canvas");
  canvas.width = 8;
  canvas.height = 20;
  const ctx = canvas.getContext("2d");
  const shine = ctx.createLinearGradient(0, 0, 0, 20);
  shine.addColorStop(0, "rgba(226,240,250,0)");
  shine.addColorStop(0.7, "rgba(196,226,248,0.9)");
  shine.addColorStop(1, "rgba(255,255,255,0.95)");
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(7.5, 13, 6.8, 16);
  ctx.arc(4, 16, 2.8, 0, Math.PI);
  ctx.quadraticCurveTo(0.5, 13, 4, 0);
  ctx.fill();
  return (drop = { on: { canvas, x: 0, y: 0, w: 8, h: 20 }, left: 2.5, top: 7, width: 5, height: 14 });
}

const any = (min, max) => min + Math.random() * (max - min);

export class Drift {
  constructor() {
    this.list = [];
  }

  petals(image, x, y, ground, scale) {
    for (let i = 0; i < 6; i++) {
      this.list.push({ kind: "petal", image, x: x + any(-12, 12) * scale, y: y + any(-8, 8) * scale, vx: any(-8, 8), vy: any(4, 14), fall: any(26, 44), ground: ground + any(-4, 22) * scale, angle: any(0, 6), spin: any(-1.6, 1.6), scale: scale * any(0.75, 1), wait: i * 0.28, rest: any(9, 16) });
    }
  }

  seeds(image, x, y, scale) {
    for (let i = 0; i < 16; i++) {
      this.list.push({ kind: "seed", image, x: x + any(-10, 10) * scale, y: y + any(-10, 10) * scale, vx: any(6, 26), vy: any(-26, -6), fall: any(3, 9), ground: Infinity, angle: any(-0.3, 0.3), spin: 0, scale, wait: i * 0.1, rest: any(9, 15) });
    }
  }

  // One petal that a strong wind takes from a flower
  blown(image, x, y, scale) {
    this.list.push({ kind: "seed", image, x, y, vx: any(60, 120), vy: any(-50, -10), fall: any(8, 20), ground: Infinity, angle: any(0, 6), spin: any(-3, 3), scale: scale * any(0.6, 0.9), wait: 0, rest: any(5, 8) });
  }

  // One seed that finds its place in the ground and grows there
  sow(image, from, to, scale, done) {
    this.list.push({ kind: "sown", image, from, to, ...from, angle: 0, scale, wait: 0, rest: 1, part: 0, takes: any(4.5, 6.5), sway: any(0, 6), done });
  }

  // Water from the can, for as long as it is held
  pour(x, y, ground, scale, seconds) {
    this.owed = Math.min(6, (this.owed ?? 0) + seconds * 90);
    for (; this.owed >= 1; this.owed--) {
      this.list.push({ kind: "drop", image: waterDrop(), x: x + any(-9, 5) * scale, y: y + any(-4, 6), vx: any(-70, 10) * scale, vy: any(20, 90), fall: 900, ground: ground + any(-10, 14) * scale, angle: 0.06, spin: 0, scale: scale * any(0.7, 1.15), wait: 0, rest: 0.05 });
    }
  }

  drops(x, y, ground, scale) {
    for (let i = 0; i < 34; i++) {
      this.list.push({ kind: "drop", image: waterDrop(), x: x + any(-26, 26) * scale, y: y - any(10, 60) * scale, vx: 0, vy: any(40, 90), fall: 900, ground: ground + any(-10, 14) * scale, angle: 0, spin: 0, scale: scale * any(0.7, 1.2), wait: i * 0.022, rest: 0.05 });
    }
  }

  move(seconds, wind) {
    for (const thing of this.list) {
      if (thing.wait > 0) {
        thing.wait -= seconds;
        continue;
      }
      if (thing.kind === "sown") {
        const part = (thing.part += seconds / thing.takes);
        thing.x = mix(thing.from.x, thing.to.x, part) + Math.sin(part * 9 + thing.sway) * 12 * (1 - part);
        thing.y = mix(thing.from.y, thing.to.y, part * part) - Math.sin(Math.PI * part) * 90 * thing.scale;
        thing.angle = Math.sin(part * 9 + thing.sway + 1) * 0.25;
        if (part >= 1) {
          thing.rest = 0;
          thing.done();
        }
        continue;
      }
      if (thing.y >= thing.ground || thing.kind === "seed") thing.rest -= seconds;
      if (thing.y >= thing.ground) continue;
      if (thing.kind === "drop") thing.vy += thing.fall * seconds;
      else {
        const breeze = wind(thing.x, thing.angle) * (thing.kind === "seed" ? 26 : 13);
        thing.vx += (breeze + Math.sin(thing.y * 0.05 + thing.scale * 40) * 14 - thing.vx) * seconds * 1.4;
        thing.vy += (thing.fall - thing.vy) * seconds * 1.1;
        thing.angle += (thing.spin + thing.vx * 0.006) * seconds;
      }
      thing.x += thing.vx * seconds;
      thing.y += thing.vy * seconds;
    }
    this.list = this.list.filter((thing) => thing.rest > 0);
  }

  draw(ctx, density) {
    for (const { kind, image, x, y, angle, scale, wait, rest } of this.list) {
      if (wait > 0 || !image) continue;
      const c = Math.cos(angle) * scale * density;
      const s = Math.sin(angle) * scale * density;
      ctx.globalAlpha = kind === "drop" ? 0.95 : Math.min(1, rest * 0.5 + 0.1);
      ctx.setTransform(c, s, -s, c, x * density, y * density);
      const { on } = image;
      ctx.drawImage(on.canvas, on.x, on.y, on.w, on.h, -image.left, -image.top, image.width, image.height);
    }
    ctx.globalAlpha = 1;
  }
}
