// Rain and fog between and in front of the plants

import { layer } from "./meadow.js";
import { clamp, cloudNoise, makeRandom, mix, smooth } from "./random.js";

const MOST_DROPS = 760;

export class Air {
  constructor(width, height, scale) {
    Object.assign(this, { width, height, scale });
    const random = makeRandom(501);
    const share = clamp((width * height) / 1.2e6, 0.35, 1.3);
    this.drops = Array.from({ length: Math.round(MOST_DROPS * share) }, () => {
      const near = random.next() ** 1.6;
      return { x: random.next(), y: random.next(), near, speed: mix(620, 1250, near), size: mix(0.45, 1.1, near) * random.between(0.8, 1.2) };
    });
    this.splashes = Array.from({ length: Math.round(90 * share) }, () => ({ across: random.next(), depth: random.next(), phase: random.next(), beat: random.between(1.4, 2.4) }));
    // Banks of fog lie between the rows of plants
    this.banks = [0.02, 0.2, 0.4, 0.62, 0.86].map((depth, i) => ({ y: mix(height * 0.6, height * 0.98, depth), depth, phase: i * 0.37, flip: i % 2 ? -1 : 1 }));
    this.rain = paintStreak();
    this.ring = paintRing();
    this.cloud = paintBank();
    this.fall = 0;
  }

  move(seconds) {
    this.fall += seconds;
  }

  drawBank(ctx, density, { y, depth, phase, flip }, { fog }, drift) {
    if (fog < 0.02) return;
    const { width: w, height: h } = this;
    const wide = Math.max(w * 1.5, h * 1.6);
    const tall = h * mix(0.2, 0.34, depth);
    const x = (((drift * 2.2 * flip + phase) % 1) + 1) % 1;
    ctx.globalAlpha = fog * mix(0.62, 0.42, depth);
    for (const start of [x - 1, x]) {
      if (start * wide > w || (start + 1) * wide < 0) continue;
      ctx.setTransform(density, 0, 0, density, start * wide * density, (y - tall * 0.72) * density);
      ctx.drawImage(this.cloud, 0, 0, wide, tall);
    }
    ctx.globalAlpha = 1;
  }

  drawRain(ctx, density, { rain, wind }, calm) {
    if (rain < 0.02) return;
    const { width: w, height: h, scale } = this;
    const lean = clamp(wind * 0.1, 0, 0.3);
    const [c, s] = [Math.cos(lean) * density, Math.sin(lean) * density];
    const count = Math.round(this.drops.length * rain * (calm ? 0.45 : 1));
    for (let i = 0; i < count; i++) {
      const { x, y, near, speed, size } = this.drops[i];
      const fallen = y * (h + 120) + this.fall * speed;
      const down = (fallen % (h + 120)) - 80;
      // Every round starts somewhere else
      const round = Math.floor(fallen / (h + 120));
      const across = (((x + round * 0.377) % 1) * 1.3 - 0.3) * w + down * Math.tan(lean);
      const k = size * scale;
      ctx.globalAlpha = mix(0.3, 0.72, near);
      // The streak leans with the way it falls
      ctx.setTransform(c * k, -s * k, s * k, c * k, across * density, down * density);
      ctx.drawImage(this.rain, -1.6, -64, 3.2, 64);
    }
    const wet = Math.round(this.splashes.length * rain);
    for (let i = 0; i < wet; i++) {
      const { across, depth, phase, beat } = this.splashes[i];
      const t = this.fall * beat + phase;
      const part = t % 1;
      const round = Math.floor(t);
      const near = (depth + round * 0.618) % 1;
      const k = scale * mix(0.35, 1, near) * mix(0.25, 1, part) * density;
      ctx.globalAlpha = (1 - part) * 0.75;
      ctx.setTransform(k, 0, 0, k * 0.4, ((across + round * 0.377) % 1) * w * density, mix(h * 0.62, h * 0.98, near) * density);
      ctx.drawImage(this.ring, -11, -11, 22, 22);
    }
    ctx.globalAlpha = 1;
  }
}

function paintStreak() {
  const [canvas, ctx] = layer(6, 104);
  const g = ctx.createLinearGradient(0, 0, 0, 104);
  g.addColorStop(0, "rgba(226,236,246,0)");
  g.addColorStop(0.75, "rgba(226,236,246,0.75)");
  g.addColorStop(1, "rgba(246,250,255,0.95)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(3, 0);
  ctx.lineTo(5, 100);
  ctx.arc(3, 101, 2, 0, Math.PI);
  ctx.fill();
  return canvas;
}

function paintRing() {
  const [canvas, ctx] = layer(44, 44);
  ctx.strokeStyle = "rgba(236,244,250,0.9)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(22, 22, 18, 0, 7);
  ctx.stroke();
  return canvas;
}

// A long bank of fog that fades out on all sides
function paintBank() {
  const [w, h] = [384, 96];
  const [canvas, ctx] = layer(w, h);
  const pixels = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [u, v] = [x / w, y / h];
      const seam = smooth(0.75, 1, u);
      const mass = mix(cloudNoise(u * 7, v * 3.2, 4), cloudNoise(u * 7 - 7, v * 3.2, 4), seam);
      const shape = smooth(0, 0.55, v) * smooth(1, 0.66, v);
      pixels.data.set([244, 246, 246, 255 * shape * smooth(0.22, 0.72, mass)], (y * w + x) * 4);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}
