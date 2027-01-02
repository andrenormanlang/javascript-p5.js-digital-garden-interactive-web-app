// Draws everything above the hills: the sky, sun, moon, stars, clouds, rainbow, aurora and lightning

import { gradient, layer } from "./meadow.js";
import { clamp, cloudNoise, makeRandom, mix, noise, smooth } from "./random.js";

const rgb = (color, alpha = 1) => `rgba(${color.map((value) => Math.round(clamp(value, 0, 255)))},${alpha})`;

export class Sky {
  constructor(width, height, horizon, density) {
    Object.assign(this, { width, height, horizon, density });
    this.moon = paintMoon();
    this.stars = [paintStars(width, horizon, density, 1), paintStars(width, horizon, density, 2)];
    this.clouds = [makeClouds(width, height, horizon, density, false), makeClouds(width, height, horizon, density, true)];
    this.bow = paintRainbow();
    this.ray = paintRay();
    this.curtain = layer(240, 90);
    this.drift = 0;
    this.time = 0;
    this.flash = 0;
    this.bolt = null;
    this.untilFlash = 3;
  }

  // Paints everything that depends on the light; only needed when the light changes
  relight(light) {
    this.light = light;
    const { width: w, height: h, horizon } = this;
    const { sun, moon, top, middle, low, night, storm } = light;

    const [sky, ctx] = (this.back ??= layer(480, Math.max(60, (480 * horizon * 1.05) / w)));
    const [sw, sh] = [sky.width, sky.height];
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = gradient(ctx, 0, sh, [[0, rgb(top)], [0.55, rgb(middle)], [1, rgb(low)]]);
    ctx.fillRect(0, 0, sw, sh);
    const glow = (at, size, stops) => {
      const g = ctx.createRadialGradient(at.x * (sw / w), at.y * (sh / (horizon * 1.05)), 0, at.x * (sw / w), at.y * (sh / (horizon * 1.05)), size * sw);
      stops.forEach(([share, color]) => g.addColorStop(share, color));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sw, sh);
    };
    this.sunAt = { x: sun.across * w, y: horizon * (1.02 - 0.86 * sun.height) };
    this.moonAt = { x: moon.across * w, y: horizon * (1.05 - 0.8 * moon.height) };
    const warm = [255, mix(246, 196, sun.warm), mix(218, 132, sun.warm)];
    if (sun.shine > 0.01) {
      const disc = clamp((16 * h) / 860 / (0.55 * Math.max(w, h)), 0.01, 0.05);
      glow(this.sunAt, 0.55 * Math.max(1, h / w), [
        [0, rgb([255, 253, 240], sun.shine)], [disc, rgb([255, 250, 228], sun.shine)], [disc * 2.4, rgb(warm, 0.62 * sun.shine)],
        [0.2, rgb(warm, 0.36 * sun.shine)], [1, rgb(warm, 0)],
      ]);
    }
    if (moon.shine > 0.01) glow(this.moonAt, 0.3, [[0, rgb([190, 210, 245], 0.4 * moon.shine)], [0.25, rgb([160, 186, 230], 0.16 * moon.shine)], [1, rgb([150, 180, 230], 0)]]);

    // Clouds take the colour of the sky: white by day, rose at sunset, dark at night
    const bright = top.map((_, i) => mix(mix(low[i], 255, 0.62), low[i] * 0.95, Math.max(night, 0.35 * sun.warm)) * (1 - storm * 0.16));
    const dark = top.map((value, i) => mix(mix(value, middle[i], 0.6), 110 * (1 - night), 0.25) * (1 - storm * 0.34));
    this.clouds.forEach((cloud) => cloud.paint(bright, dark));

    // Light that lies over the finished picture: warm around the sun, darker in front
    const [over, octx] = (this.overlay ??= layer(240, (240 * h) / w));
    const [ow, oh] = [over.width, over.height];
    octx.clearRect(0, 0, ow, oh);
    const g = octx.createRadialGradient(sun.across * ow, (this.sunAt.y / h) * oh, 0, sun.across * ow, (this.sunAt.y / h) * oh, Math.max(ow, oh) * 0.9);
    const strength = sun.shine * mix(0.3, 0.44, sun.warm);
    g.addColorStop(0, rgb(warm, strength));
    g.addColorStop(0.5, rgb(warm, strength * 0.32));
    g.addColorStop(1, rgb(warm, 0));
    octx.fillStyle = g;
    octx.fillRect(0, 0, ow, oh);
    octx.fillStyle = gradient(octx, oh * 0.72, oh, [[0, "rgba(24,40,18,0)"], [1, "rgba(24,40,18,0.3)"]]);
    octx.fillRect(0, 0, ow, oh);

    const [, mctx] = (this.mist ??= layer(1, 128));
    const pale = low.map((value) => mix(value, 235 * (1 - night * 0.62), 0.45));
    mctx.clearRect(0, 0, 1, 128);
    mctx.fillStyle = gradient(mctx, 0, 128, [[0, rgb(pale, 0.3)], [0.28, rgb(pale, 0.72)], [0.44, rgb(pale, 0.92)], [0.56, rgb(pale, 0.88)], [1, rgb(pale, 0.12)]]);
    mctx.fillRect(0, 0, 1, 128);
  }

  move(seconds, { air }, calm) {
    this.time += seconds;
    this.drift += seconds * (0.0012 + 0.0022 * air.wind) * (calm ? 0.4 : 1);
    this.struck = false;
    this.flash = Math.max(0, this.flash - seconds * 1.5);
    if (air.storm < 0.6) this.untilFlash = 3;
    // Lightning is rare and fades softly, because quick flashes can harm people.
    // Visitors who asked for less movement only see the dark storm.
    else if ((this.untilFlash -= seconds) <= 0) {
      this.struck = true; // Thunder can be heard in any case
      this.flash = calm ? 0 : 1;
      this.bolt = Math.random() < 0.7 ? makeBolt(this.width, this.horizon) : null;
      this.untilFlash = 7 + Math.random() * 9;
    }
  }

  draw(ctx, { air, rainbow, aurora, wild }) {
    const { width: w, horizon, light, back: [sky] } = this;
    const clear = 1 - smooth(0.35, 0.95, air.cloud);
    ctx.drawImage(sky, 0, 0, w, horizon * 1.05);
    const stars = light.night * clear;
    if (stars > 0.01) {
      this.stars.forEach((layer, i) => {
        ctx.globalAlpha = stars * (0.72 + 0.28 * Math.sin(this.time * (0.9 + i * 0.5) + i * 2));
        ctx.drawImage(layer, 0, 0, w, horizon);
      });
    }
    if (aurora > 0.01) this.drawAurora(ctx, aurora, wild);
    if (light.moon.shine > 0.01) {
      const size = this.height * 0.062;
      ctx.globalAlpha = light.moon.shine;
      ctx.drawImage(this.moon, this.moonAt.x - size / 2, this.moonAt.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    const overcast = smooth(0.35, 0.95, air.cloud);
    this.clouds[0].draw(ctx, this.drift, 1 - overcast * 0.6);
    this.clouds[1].draw(ctx, this.drift * 1.5, overcast);
    if (rainbow > 0.01) {
      // Opposite the sun
      const size = horizon * 1.34;
      const bow = (share, alpha) => {
        const reach = size * share;
        ctx.globalAlpha = rainbow * alpha;
        ctx.drawImage(this.bow, w * 0.7 - reach, horizon * 1.1 - reach * 0.98, reach * 2, reach);
      };
      if (!wild) bow(1, 0.58);
      // The psychedelic one: rainbows that slowly grow out of each other
      else for (let i = 0; i < 7; i++) {
        const part = (i / 7 + this.time * 0.02) % 1;
        bow(0.25 + part * 1.5, 0.7 * smooth(0, 0.2, part) * smooth(1, 0.7, part));
      }
    }
    if (this.flash > 0.35 && this.bolt) {
      ctx.lineJoin = "round";
      for (const [width, color] of [[9, "rgba(176,196,255,0.16)"], [4, "rgba(206,218,255,0.4)"], [1.6, "rgba(255,255,255,0.95)"]]) {
        ctx.globalAlpha = smooth(0.35, 0.7, this.flash);
        ctx.strokeStyle = color;
        for (const { path, thin } of this.bolt) {
          ctx.lineWidth = width * thin;
          ctx.stroke(path);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // The mist over the hills, under the plants
  drawMist(ctx, { air: { fog } }) {
    if (fog < 0.01) return;
    ctx.globalAlpha = fog;
    ctx.drawImage(this.mist[0], 0, 0, this.width, this.height);
    ctx.globalAlpha = 1;
  }

  drawOver(ctx) {
    ctx.drawImage(this.overlay[0], 0, 0, this.width, this.height);
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(214,224,255,${0.26 * this.flash ** 2})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  // Curtains of light: many thin rays side by side, painted small and shown large, so that they are soft
  drawAurora(ctx, strength, wild) {
    const [canvas, c] = this.curtain;
    if (wild) this.rays ??= Array.from({ length: 36 }, (_, i) => paintWildRay(i * 10));
    const { width: w, height: h } = canvas;
    if ((this.frame = (this.frame ?? 0) + 1) % 2) {
      c.clearRect(0, 0, w, h);
      c.globalCompositeOperation = "lighter";
      const t = this.time;
      for (let band = 0; band < 2; band++) {
        for (let x = 0; x < w; x++) {
          const u = x / w;
          const fold = noise(u * 2.6 + band * 9 + t * 0.022, t * 0.03 + band * 5);
          const fine = noise(u * 46 + fold * 14 + band * 3, t * 0.16);
          const glow = smooth(0.12, 0.6, noise(u * 3.4 - t * 0.035 + band * 17, t * 0.045)) * (0.25 + 0.9 * fine * fine);
          const foot = h * (0.62 + band * 0.22 + (fold - 0.5) * 0.7);
          const tall = h * (0.5 + 0.34 * fine);
          c.globalAlpha = clamp(glow * (band ? 0.62 : 0.85) * (wild ? 1.9 : 1));
          const ray = wild ? this.rays[Math.floor((u * 1.6 + fold * 0.8 + t * 0.03 + band * 0.4) * this.rays.length) % this.rays.length] : this.ray;
          c.drawImage(ray, x, foot - tall, 1, tall * 1.12);
        }
      }
    }
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = strength;
    ctx.drawImage(canvas, 0, 0, this.width, this.horizon * 0.98);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
}

// One ray of an aurora: green at its foot, violet at its top
function paintRay() {
  const [canvas, ctx] = layer(1, 64);
  ctx.fillStyle = gradient(ctx, 0, 64, [[0, "rgba(130,70,190,0)"], [0.3, "rgba(120,86,196,0.3)"], [0.62, "rgba(62,190,150,0.5)"], [0.88, "rgba(120,246,172,0.95)"], [1, "rgba(120,246,172,0)"]]);
  ctx.fillRect(0, 0, 1, 64);
  return canvas;
}

// The same in any colour, for the psychedelic aurora
function paintWildRay(hue) {
  const [canvas, ctx] = layer(1, 64);
  const at = (turn, alpha) => `hsla(${hue + turn},95%,62%,${alpha})`;
  ctx.fillStyle = gradient(ctx, 0, 64, [[0, at(140, 0)], [0.3, at(120, 0.4)], [0.62, at(60, 0.6)], [0.88, at(0, 0.95)], [1, at(0, 0)]]);
  ctx.fillRect(0, 0, 1, 64);
  return canvas;
}

function paintStars(w, h, density, seed) {
  const [canvas, ctx] = layer(w * density, h * density);
  ctx.scale(density, density);
  const random = makeRandom(seed * 71);
  const count = Math.round(clamp((w * h) / 3600, 60, 320));
  for (let i = 0; i < count; i++) {
    const y = random.next() ** 1.25 * h * 0.94;
    const size = mix(0.45, 1.35, random.next() ** 5);
    ctx.fillStyle = `rgba(${random.pick(["255,255,255", "214,226,255", "255,240,214"])},${random.between(0.35, 1) * smooth(h * 0.96, h * 0.5, y)})`;
    ctx.beginPath();
    ctx.arc(random.next() * w, y, size, 0, 7);
    ctx.fill();
  }
  return canvas;
}

// A nearly full moon with its dark seas
function paintMoon() {
  const size = 160;
  const [canvas, ctx] = layer(size, size);
  const pixels = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [u, v] = [(x / size) * 2.1 - 1.05, (y / size) * 2.1 - 1.05];
      const r = Math.hypot(u, v);
      const sea = smooth(0.5, 0.66, cloudNoise(u * 1.7 + 7.3, v * 1.7 + 2.2, 4)) * 0.3;
      const grain = (cloudNoise(u * 9 + 3, v * 9, 3) - 0.5) * 0.16;
      // A narrow dark edge on the right
      const edge = Math.sqrt(Math.max(0, 1 - v * v));
      const lit = smooth(edge * 0.86, edge * 0.5, u);
      const value = 250 * (0.97 - sea + grain) * mix(0.16, 1, lit);
      const i = (y * size + x) * 4;
      pixels.data.set([value, value * 0.985, value * 0.93, smooth(1, 0.97, r) * mix(40, 255, lit)], i);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

// A bright bow, a faint second one with its colours turned around, and a lighter sky inside
function paintRainbow() {
  const [w, h] = [1000, 500];
  const [canvas, ctx] = layer(w, h);
  const pixels = ctx.createImageData(w, h);
  const colors = [[120, 70, 200], [60, 90, 230], [40, 180, 200], [70, 200, 90], [240, 225, 70], [250, 150, 50], [235, 60, 50]];
  const colorAt = (t) => {
    const f = clamp(t) * (colors.length - 1.001);
    const i = Math.floor(f);
    return colors[i].map((value, n) => mix(value, colors[i + 1][n], f - i));
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const r = Math.hypot(x - w / 2, y - h * 0.98) / (w / 2);
      const main = (r - 0.66) / 0.075;
      const second = (r - 0.87) / 0.1;
      const i = (y * w + x) * 4;
      const fade = smooth(h, h * 0.55, y);
      if (main > -0.3 && main < 1.3) pixels.data.set([...colorAt(main), 205 * smooth(-0.3, 0.3, main) * smooth(1.3, 0.75, main) * mix(0.55, 1, fade)], i);
      else if (second > -0.2 && second < 1.2) pixels.data.set([...colorAt(1 - second), 62 * smooth(-0.2, 0.3, second) * smooth(1.2, 0.7, second) * fade], i);
      else if (main <= -0.3) pixels.data.set([255, 255, 255, 20 * smooth(0.2, 0.62, r)], i);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

// A layer of clouds that repeats sideways, so that it can drift for ever.
// Its shape is worked out once; only its colours change with the light.
function makeClouds(width, height, horizon, density, thick) {
  const w = 560;
  const h = Math.max(70, Math.round((w * horizon) / width / 1.3));
  const [canvas, ctx] = layer(w, h);
  const cover = new Float32Array(w * h);
  const lit = new Float32Array(w * h);
  const stretch = (width * 1.3) / height / w;
  const step = stretch * (thick ? 2.5 : 3.1);
  const period = w * step;
  for (let y = 0; y < h; y++) {
    const far = y / h;
    const ny = thick ? far * 2.1 * (1 + far * 1.3) + 21 : far * 5.2 * (1 + far) + 1.3;
    for (let x = 0; x < w; x++) {
      const nx = x * step + 4.2;
      // The last part slowly turns into what lies before the beginning
      const seam = smooth(0.75, 1, x / w);
      const at = (dx, dy, layers) => {
        const value = cloudNoise(nx + dx, ny + dy, layers);
        return seam ? mix(value, cloudNoise(nx + dx - period, ny + dy, layers), seam) : value;
      };
      const mass = at(0, 0, 5);
      const i = y * w + x;
      cover[i] = thick ? smooth(0.24, 0.5, mass) * 0.97 : smooth(0.5, 0.72, mass) * smooth(1, 0.72, far) * smooth(-0.1, 0.15, far) * 0.88;
      lit[i] = clamp((thick ? 0.5 : 0.74) + (mass - at(-0.09, -0.16, 4)) * (thick ? 2.4 : 2.1));
    }
  }
  const pixels = ctx.createImageData(w, h);
  return {
    paint(bright, dark) {
      const { data } = pixels;
      for (let i = 0; i < w * h; i++) {
        for (let n = 0; n < 3; n++) data[i * 4 + n] = mix(dark[n], bright[n], lit[i]);
        data[i * 4 + 3] = cover[i] * 255;
      }
      ctx.putImageData(pixels, 0, 0);
    },
    draw(target, drift, alpha) {
      if (alpha < 0.01) return;
      target.globalAlpha = alpha;
      // On whole pixels, so that no line shows where the two pictures meet
      const wide = Math.ceil(width * 1.3);
      const x = Math.round((drift % 1) * wide * density) / density;
      target.drawImage(canvas, x, 0, wide, horizon * 1.02);
      target.drawImage(canvas, x - wide, 0, wide, horizon * 1.02);
      target.globalAlpha = 1;
    },
  };
}

// The jagged way of a lightning bolt, with a few thinner branches
function makeBolt(width, horizon) {
  const parts = [];
  const run = (x, y, until, lean, thin) => {
    const path = new Path2D();
    path.moveTo(x, y);
    while (y < until) {
      y += 8 + Math.random() * 16;
      x += (Math.random() - 0.5) * 26 + lean;
      path.lineTo(x, y);
      if (thin === 1 && Math.random() < 0.14) run(x, y, y + 40 + Math.random() * 80, lean + (Math.random() < 0.5 ? -9 : 9), 0.5);
    }
    parts.push({ path, thin });
  };
  run(width * (0.35 + Math.random() * 0.55), horizon * 0.1, horizon * 0.95, 0, 1);
  return parts;
}
