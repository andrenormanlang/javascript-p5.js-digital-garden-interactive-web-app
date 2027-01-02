// The landscape: sky, hills, ground and grass. It is painted once for each window size.

import { clamp, cloudNoise, makeRandom, mix, noise, smooth } from "./random.js";

const layer = (width, height) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return [canvas, canvas.getContext("2d")];
};
const gradient = (ctx, y0, y1, stops) => {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  return g;
};

export class Meadow {
  constructor(width, height, density) {
    this.width = width;
    this.height = height;
    this.density = density;
    this.horizon = height * 0.44;
    // Plants are smaller on small screens
    this.plantScale = clamp(Math.min(height / 720, 0.6 + width / 2100), 0.68, 1.4);
    this.back = this.paintBack();
    this.blades = this.paintBlades();
    this.tufts = this.plantGrass();
    this.light = this.paintLight();
  }

  // Where a plant stands: depth 0 is far away, 1 is close
  spot(across, depth) {
    const y = mix(this.height * 0.64, this.height * 0.95, depth);
    return { x: mix(0.05, 0.95, across) * this.width, y, scale: this.plantScale * mix(0.56, 1.08, depth) };
  }

  paintBack() {
    const { width: w, height: h, horizon } = this;
    const [canvas, ctx] = layer(w * this.density, h * this.density);
    ctx.scale(this.density, this.density);
    const random = makeRandom(12);

    ctx.fillStyle = gradient(ctx, 0, horizon, [[0, "#7fb0d6"], [0.55, "#b7d3e2"], [1, "#f4ead4"]]);
    ctx.fillRect(0, 0, w, h);
    const sun = ctx.createRadialGradient(w * 0.16, horizon * 0.2, 0, w * 0.16, horizon * 0.2, Math.max(w, h) * 0.55);
    sun.addColorStop(0, "rgba(255,246,218,0.95)");
    sun.addColorStop(0.12, "rgba(255,240,205,0.5)");
    sun.addColorStop(1, "rgba(255,236,200,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(this.paintClouds(), 0, 0, w, horizon);

    // Hills, paler with distance
    const hills = [
      { top: 0.1, rough: 1.1, color: "#a9bfc4", low: "#c3d0c9" },
      { top: 0.065, rough: 1.9, color: "#93ad9f", low: "#b4c6a8" },
      { top: 0.03, rough: 2.6, color: "#7f9f74", low: "#a5bb83" },
    ];
    hills.forEach(({ top, rough, color, low }, n) => {
      const ridge = (x) => horizon + 4 - h * top * (0.35 + 1.25 * cloudNoise((x / h) * rough + n * 7.7, n * 3.3, 4));
      ctx.fillStyle = gradient(ctx, horizon - h * top * 1.4, horizon + 8, [[0, color], [1, low]]);
      ctx.beginPath();
      ctx.moveTo(0, horizon + 10);
      for (let x = 0; x <= w + 4; x += 4) ctx.lineTo(x, ridge(x));
      ctx.lineTo(w, horizon + 10);
      ctx.fill();
      if (n === 0) return;
      // Trees in groups along the ridge: dark below, light from the left
      const near = n === 2;
      const [tr, tg, tb] = near ? [104, 130, 84] : [140, 164, 142];
      for (let x = 0; x < w; x += h * (near ? 0.013 : 0.009) * random.between(0.5, 1.6)) {
        if (noise((x / h) * 9 + n * 31, 5) < (near ? 0.5 : 0.44)) continue;
        const tall = h * (near ? 0.032 : 0.017) * random.between(0.55, 1.35);
        const wide = tall * random.between(0.38, 0.62);
        const foot = ridge(x) + tall * 0.12;
        const tone = random.between(-13, 13);
        const dabs = near ? 90 : 46;
        for (let i = 0; i < dabs; i++) {
          // Leaves from bottom to top: dark below and right, light above and left
          const up = Math.sqrt(0.07 + (0.93 * i) / dabs);
          const side = random.between(-1, 1) * Math.sqrt(Math.max(0, 1 - (up * 1.9 - 0.9) ** 2));
          const light = tone + (up - 0.55) * 52 - side * 20 + random.between(-9, 9);
          ctx.fillStyle = `rgba(${(tr + light) | 0},${(tg + light) | 0},${(tb + light * 0.7) | 0},0.85)`;
          ctx.beginPath();
          ctx.ellipse(x + side * wide, foot - up * tall, tall * random.between(0.05, 0.11), tall * random.between(0.04, 0.08), random.between(-0.6, 0.6), 0, 7);
          ctx.fill();
        }
      }
    });
    const mist = gradient(ctx, horizon - h * 0.07, horizon + h * 0.06, [[0, "rgba(250,242,222,0)"], [0.55, "rgba(250,242,222,0.6)"], [1, "rgba(240,238,208,0)"]]);
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizon - h * 0.07, w, h * 0.13);

    // The meadow, then thousands of grass blades from back to front
    ctx.fillStyle = gradient(ctx, horizon, h, [[0, "#c3cf97"], [0.16, "#a3ba72"], [0.5, "#74984c"], [1, "#4a7032"]]);
    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 6; x += 6) ctx.lineTo(x, horizon + 4 + (noise(x * 0.006, 2) - 0.5) * 7);
    ctx.lineTo(w, h);
    ctx.fill();

    const rows = 120;
    for (let row = 0; row < rows; row++) {
      const t = Math.pow(row / rows, 1.5);
      const y = mix(horizon + 6, h + 14, t);
      const size = mix(1.6, 25, t) * this.plantScale;
      const count = Math.round((w / mix(2.4, 7, t)) * 1.1);
      for (let i = 0; i < count; i++) {
        const x = random.next() * w;
        const patch = cloudNoise((x / h) * 5, (y / h) * 16, 3);
        const light = random.between(-17, 17) + (patch - 0.5) * 64;
        const r = mix(182, 96, smooth(0, 0.6, t)) + light;
        const g = mix(198, 138, smooth(0, 0.6, t)) + light;
        const b = mix(124, 58, smooth(0, 0.6, t)) + light * 0.5;
        ctx.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},${mix(0.35, 0.72, t)})`;
        ctx.lineWidth = mix(0.5, 1.9, t) * this.plantScale;
        const lean = random.between(-0.5, 0.5) * size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + lean * 0.2, y - size * 0.6, x + lean, y - size * random.between(0.7, 1.15));
        ctx.stroke();
      }
      // Small wild flowers far away
      if (row > 6 && row < 84 && random.next() < 0.8) {
        const cx = random.next() * w;
        const color = random.pick(["rgba(250,246,232,0.8)", "rgba(246,214,110,0.75)", "rgba(226,120,104,0.6)", "rgba(186,166,214,0.65)"]);
        for (let i = 0; i < 14; i++) {
          ctx.fillStyle = color;
          ctx.beginPath();
          const [dx, dy] = [random.between(-1, 1) * random.next(), random.between(-1, 1) * random.next()];
          ctx.arc(cx + dx * mix(40, 130, t), y - size + dy * mix(4, 46, t), mix(0.7, 2, t) * random.between(0.6, 1.1), 0, 7);
          ctx.fill();
        }
      }
    }
    return canvas;
  }

  paintClouds() {
    const w = 420;
    const h = Math.max(60, Math.round((w * this.horizon) / this.width));
    const [canvas, ctx] = layer(w, h);
    const pixels = ctx.createImageData(w, h);
    const stretch = this.width / this.height / w;
    for (let y = 0; y < h; y++) {
      const far = y / h;
      for (let x = 0; x < w; x++) {
        const nx = x * stretch * 3.1 * (1 + far * 0.6) + 4.2;
        const ny = far * 5.2 * (1 + far) + 1.3;
        const thick = cloudNoise(nx, ny, 5);
        const above = cloudNoise(nx - 0.09, ny - 0.16, 4);
        const cover = smooth(0.5, 0.72, thick) * smooth(1, 0.72, far) * smooth(-0.1, 0.15, far);
        const light = clamp(0.74 + (thick - above) * 2.1);
        const i = (y * w + x) * 4;
        pixels.data[i] = mix(176, 255, light);
        pixels.data[i + 1] = mix(188, 250, light);
        pixels.data[i + 2] = mix(208, 240, light);
        pixels.data[i + 3] = cover * 222;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
  }

  // Eight tufts of grass side by side in one image; they are reused everywhere
  paintBlades() {
    const scale = this.density * this.plantScale * 1.2;
    this.cell = [Math.ceil(74 * scale), Math.ceil(60 * scale)];
    const [canvas, ctx] = layer(this.cell[0] * 8, this.cell[1]);
    for (let n = 0; n < 8; n++) {
      const random = makeRandom(n + 300);
      ctx.setTransform(scale, 0, 0, scale, n * this.cell[0], 0);
      const count = 17;
      for (let i = 0; i < count; i++) {
        const x = 37 + random.between(-11, 11);
        const length = random.between(20, 50) * (1 - Math.abs(x - 37) / 32);
        const lean = (x - 37) * 1.1 + random.between(-11, 11);
        const width = random.between(1, 1.9);
        const tone = random.between(-16, 20) + (i / count) * 20;
        const g = ctx.createLinearGradient(0, 60, 0, 60 - length);
        g.addColorStop(0, `rgba(${84 + tone * 0.4},${122 + tone * 0.4},50,0)`);
        g.addColorStop(0.3, `rgba(${86 + tone * 0.6},${124 + tone * 0.6},50,0.9)`);
        g.addColorStop(1, `rgb(${150 + tone},${178 + tone},${88 + tone * 0.5})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x - width, 60);
        ctx.quadraticCurveTo(x - width * 0.8 + lean * 0.15, 60 - length * 0.6, x + lean, 60 - length);
        ctx.quadraticCurveTo(x + width * 0.9 + lean * 0.15, 60 - length * 0.55, x + width, 60);
        ctx.fill();
      }
    }
    return canvas;
  }

  plantGrass() {
    const random = makeRandom(77);
    const count = Math.round(clamp(this.width / 3.4, 110, 420));
    const list = [];
    while (list.length < count) {
      const across = random.next();
      const depth = Math.pow(random.next(), 0.8) * 1.14 - 0.02;
      // Grass grows in patches, with short places between them
      const patch = noise(across * 9, depth * 4 + 3);
      if (random.next() < patch * 1.5 - 0.25) list.push(this.tuft(random, across, depth, 0.62 + patch * 0.55));
    }
    return list;
  }

  tuft(random, across, depth, size = 1) {
    const { x, y, scale } = this.spot(across * 1.12 - 0.06, depth);
    return { x, y, scale: scale * size * random.between(0.55, 1), image: Math.floor(random.next() * 8), flip: random.next() < 0.5 ? -1 : 1, phase: random.next() * 9 };
  }

  // Grass that grows around the bare soil of a plant and covers its edge
  grassAround(plant) {
    const random = makeRandom(plant.seed + 900);
    return Array.from({ length: 10 }, (_, i) => {
      // Only at the front and the sides, where it can be seen
      const a = mix(-0.35, Math.PI + 0.35, (i + random.next()) / 10);
      const reach = random.between(56, 74) * plant.scale;
      return {
        x: plant.x + Math.cos(a) * reach, y: plant.y + Math.sin(a) * reach * 0.44 + 8 * plant.scale, scale: plant.scale * random.between(0.32, 0.6),
        image: Math.floor(random.next() * 8), flip: random.next() < 0.5 ? -1 : 1, phase: random.next() * 9,
      };
    });
  }

  drawTuft(ctx, tuft, wind) {
    const lean = wind(tuft.x, tuft.phase) * 0.06;
    const size = tuft.scale * this.density;
    const [w, h] = this.cell;
    ctx.setTransform(size * tuft.flip, 0, -lean * size, size, tuft.x * this.density, tuft.y * this.density);
    ctx.drawImage(this.blades, tuft.image * w, 0, w, h, -37, -58, 74, 60);
  }

  // Warm light from the sun and a darker foreground, laid over the finished picture
  paintLight() {
    const w = 320;
    const h = Math.round((w * this.height) / this.width);
    const [canvas, ctx] = layer(w, h);
    const glow = ctx.createRadialGradient(w * 0.16, h * 0.08, 0, w * 0.16, h * 0.08, Math.max(w, h) * 0.9);
    glow.addColorStop(0, "rgba(255,238,196,0.34)");
    glow.addColorStop(0.5, "rgba(255,232,186,0.1)");
    glow.addColorStop(1, "rgba(255,232,186,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = gradient(ctx, h * 0.72, h, [[0, "rgba(24,40,18,0)"], [1, "rgba(24,40,18,0.3)"]]);
    ctx.fillRect(0, 0, w, h);
    return canvas;
  }
}
