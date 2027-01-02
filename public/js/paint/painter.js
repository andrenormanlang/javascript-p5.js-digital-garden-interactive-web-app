// Paints curved surfaces (petals, leaves, soil, roots) into an image, with light,
// shadows and a fine ink line. It is slow, so every picture is painted only once.
//
// A surface is a sheet with two directions: u from -1 to 1 (across), v from 0 to 1 (along).
//   nu, nv            how many steps the sheet has in each direction
//   at(u, v)          the point [x, y, z]: x right, y up, z towards the viewer
//   color(u, v, back, out)  writes red, green, blue (0-255) and alpha (0-1) into out
//   glow              how much light shines through, 0 to 1
//   gloss             how shiny it is, 0 to 1

import { clamp } from "../random.js";

const SAMPLES = 2; // Paint at double size, then shrink, for clean edges
const SHADOW_SIZE = 256;

const normalize = ([x, y, z]) => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

// The sun stands high on the left, a little in front of the garden
const SUN = normalize([-0.55, 0.72, 0.5]);
const SUN_RIGHT = normalize(cross([0, 1, 0], SUN));
const SUN_UP = cross(SUN, SUN_RIGHT);
const SHINE = normalize([SUN[0], SUN[1], SUN[2] + 1]);

function buildGrid({ nu, nv, at }, tilt) {
  const columns = nu + 1;
  const count = columns * (nv + 1);
  const points = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  for (let j = 0, i = 0; j <= nv; j++) {
    for (let k = 0; k <= nu; k++, i += 3) {
      const [x, y, z] = at((k / nu) * 2 - 1, j / nv);
      points[i] = x;
      points[i + 1] = y * c - z * s;
      points[i + 2] = y * s + z * c;
    }
  }
  const index = (k, j) => (j * columns + k) * 3;
  for (let j = 0; j <= nv; j++) {
    for (let k = 0; k <= nu; k++) {
      const a = index(Math.max(0, k - 1), j);
      const b = index(Math.min(nu, k + 1), j);
      const d = index(k, Math.max(0, j - 1));
      const e = index(k, Math.min(nv, j + 1));
      const n = normalize(
        cross(
          [points[b] - points[a], points[b + 1] - points[a + 1], points[b + 2] - points[a + 2]],
          [points[e] - points[d], points[e + 1] - points[d + 1], points[e + 2] - points[d + 2]]
        )
      );
      normals.set(n, index(k, j));
    }
  }
  return { points, normals };
}

// Calls visit(pixel, depth, weights) for every pixel inside a triangle
function fillTriangle(ax, ay, az, bx, by, bz, cx, cy, cz, width, height, visit) {
  const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(area) < 1e-6) return;
  const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
  const x1 = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
  const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5));
  const y1 = Math.min(height - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
  for (let y = y0; y <= y1; y++) {
    const py = y + 0.5;
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5;
      const wa = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area;
      const wb = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area;
      const wc = 1 - wa - wb;
      if (wa < -1e-4 || wb < -1e-4 || wc < -1e-4) continue;
      visit(y * width + x, wa * az + wb * bz + wc * cz, wa, wb, wc);
    }
  }
}

function eachTriangle({ nu, nv }, visit) {
  const columns = nu + 1;
  for (let j = 0; j < nv; j++) {
    for (let k = 0; k < nu; k++) {
      const a = j * columns + k;
      visit(a, a + 1, a + columns);
      visit(a + 1, a + columns + 1, a + columns);
    }
  }
}

function paintShadows(surfaces, grids) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const views = grids.map(({ points }) => {
    const view = new Float32Array(points.length);
    for (let i = 0; i < points.length; i += 3) {
      const [x, y, z] = [points[i], points[i + 1], points[i + 2]];
      const vx = x * SUN_RIGHT[0] + y * SUN_RIGHT[1] + z * SUN_RIGHT[2];
      const vy = x * SUN_UP[0] + y * SUN_UP[1] + z * SUN_UP[2];
      view[i] = vx;
      view[i + 1] = vy;
      view[i + 2] = x * SUN[0] + y * SUN[1] + z * SUN[2];
      minX = Math.min(minX, vx);
      maxX = Math.max(maxX, vx);
      minY = Math.min(minY, vy);
      maxY = Math.max(maxY, vy);
    }
    return view;
  });
  const scale = (SHADOW_SIZE - 4) / Math.max(maxX - minX, maxY - minY, 1e-3);
  const depth = new Float32Array(SHADOW_SIZE * SHADOW_SIZE).fill(-Infinity);
  surfaces.forEach((surface, s) => {
    const v = views[s];
    eachTriangle(surface, (a, b, c) => {
      const px = (i) => (v[i * 3] - minX) * scale + 2;
      const py = (i) => (v[i * 3 + 1] - minY) * scale + 2;
      fillTriangle(
        px(a), py(a), v[a * 3 + 2], px(b), py(b), v[b * 3 + 2], px(c), py(c), v[c * 3 + 2],
        SHADOW_SIZE, SHADOW_SIZE,
        (pixel, z) => {
          if (z > depth[pixel]) depth[pixel] = z;
        }
      );
    });
  });

  // How much sun reaches a point, 0 to 1, with a soft edge
  const gap = 1.6 / scale + 0.5;
  return (x, y, z) => {
    const sx = (x * SUN_RIGHT[0] + y * SUN_RIGHT[1] + z * SUN_RIGHT[2] - minX) * scale + 2;
    const sy = (x * SUN_UP[0] + y * SUN_UP[1] + z * SUN_UP[2] - minY) * scale + 2;
    const sz = x * SUN[0] + y * SUN[1] + z * SUN[2] + gap;
    let lit = 0;
    for (let dy = -1.5; dy <= 1.5; dy++) {
      for (let dx = -1.5; dx <= 1.5; dx++) {
        const mx = clamp(Math.floor(sx + dx), 0, SHADOW_SIZE - 1);
        const my = clamp(Math.floor(sy + dy), 0, SHADOW_SIZE - 1);
        if (depth[my * SHADOW_SIZE + mx] <= sz) lit++;
      }
    }
    return lit / 16;
  };
}

// Returns the finished pixels. left/right/top/bottom is the painted area around the
// point 0,0 and scale is the number of pixels per unit.
export function paintPixels({ surfaces, left, right, top, bottom, scale, tilt = 0, ink = 0.3 }) {
  const width = Math.max(1, Math.ceil((left + right) * scale));
  const height = Math.max(1, Math.ceil((top + bottom) * scale));
  const W = width * SAMPLES;
  const H = height * SAMPLES;
  const S = scale * SAMPLES;
  const grids = surfaces.map((surface) => buildGrid(surface, tilt));
  const sunlight = paintShadows(surfaces, grids);

  // First find what is in front at every pixel, then colour each pixel once
  const size = W * H;
  const depth = new Float32Array(size).fill(-Infinity);
  const owner = new Int16Array(size).fill(-1);
  const across = new Float32Array(size);
  const along = new Float32Array(size);
  const normal = new Float32Array(size * 3);
  surfaces.forEach((surface, s) => {
    const { points, normals } = grids[s];
    const columns = surface.nu + 1;
    const u = (i) => ((i % columns) / surface.nu) * 2 - 1;
    const v = (i) => Math.floor(i / columns) / surface.nv;
    const px = (i) => (points[i * 3] + left) * S;
    const py = (i) => (top - points[i * 3 + 1]) * S;
    eachTriangle(surface, (a, b, c) => {
      const [ua, ub, uc] = [u(a), u(b), u(c)];
      const [va, vb, vc] = [v(a), v(b), v(c)];
      fillTriangle(
        px(a), py(a), points[a * 3 + 2], px(b), py(b), points[b * 3 + 2], px(c), py(c), points[c * 3 + 2],
        W, H,
        (pixel, z, wa, wb, wc) => {
          if (z <= depth[pixel]) return;
          depth[pixel] = z;
          owner[pixel] = s;
          across[pixel] = wa * ua + wb * ub + wc * uc;
          along[pixel] = wa * va + wb * vb + wc * vc;
          for (let i = 0; i < 3; i++) {
            normal[pixel * 3 + i] =
              wa * normals[a * 3 + i] + wb * normals[b * 3 + i] + wc * normals[c * 3 + i];
          }
        }
      );
    });
  });

  const painted = new Float32Array(size * 4);
  const out = [0, 0, 0, 1];
  const line = Math.max(1, Math.round(SAMPLES * 0.75));
  for (let p = 0; p < size; p++) {
    if (owner[p] < 0) continue;
    const surface = surfaces[owner[p]];
    const px = p % W;
    const py = (p - px) / W;
    let nx = normal[p * 3];
    let ny = normal[p * 3 + 1];
    let nz = normal[p * 3 + 2];
    const l = Math.hypot(nx, ny, nz) || 1;
    const back = nz < 0;
    const side = back ? -1 / l : 1 / l;
    nx *= side;
    ny *= side;
    nz *= side;

    out[3] = 1;
    surface.color(across[p], along[p], back, out);
    if (out[3] <= 0) continue;

    const towards = nx * SUN[0] + ny * SUN[1] + nz * SUN[2];
    const lit = sunlight((px + 0.5) / S - left, top - (py + 0.5) / S, depth[p]);
    const direct = clamp(towards * 0.8 + 0.2) * (0.12 + 0.88 * lit);
    const through = Math.max(0, 0.35 - towards) * (surface.glow ?? 0) * (0.4 + 0.6 * lit);
    const sky = 0.44 + 0.16 * ny;
    const rim = (1 - nz) ** 3 * 0.28;
    const shine =
      (surface.gloss ?? 0) * lit * Math.max(0, nx * SHINE[0] + ny * SHINE[1] + nz * SHINE[2]) ** 26;

    // A fine darker line where one shape passes behind another
    let shade = 1 - rim;
    for (let i = 0; i < 4; i++) {
      const qx = px + (i === 0 ? line : i === 1 ? -line : 0);
      const qy = py + (i === 2 ? line : i === 3 ? -line : 0);
      if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
      const q = qy * W + qx;
      if (owner[q] !== owner[p] && depth[q] - depth[p] > 0.4) shade *= 1 - ink * 0.45;
      else if (owner[q] < 0) shade *= 1 - ink * 0.3;
    }

    const red = out[0] * (sky * 0.96 + direct * 0.86 + through * 0.9) * shade + shine * 255;
    const green = out[1] * (sky * 0.99 + direct * 0.79 + through * 0.75) * shade + shine * 250;
    const blue = out[2] * (sky * 1.08 + direct * 0.68 + through * 0.5) * shade + shine * 235;
    const alpha = Math.min(1, out[3]);
    painted[p * 4] = Math.min(255, red) * alpha;
    painted[p * 4 + 1] = Math.min(255, green) * alpha;
    painted[p * 4 + 2] = Math.min(255, blue) * alpha;
    painted[p * 4 + 3] = alpha;
  }

  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let dy = 0; dy < SAMPLES; dy++) {
        for (let dx = 0; dx < SAMPLES; dx++) {
          const q = ((y * SAMPLES + dy) * W + x * SAMPLES + dx) * 4;
          r += painted[q];
          g += painted[q + 1];
          b += painted[q + 2];
          a += painted[q + 3];
        }
      }
      if (a === 0) continue;
      const i = (y * width + x) * 4;
      data[i] = r / a;
      data[i + 1] = g / a;
      data[i + 2] = b / a;
      data[i + 3] = (a / (SAMPLES * SAMPLES)) * 255;
    }
  }
  return { width, height, data };
}

// Cuts off the empty margins, because the graphics chip also spends time on empty pixels
export function crop({ width, height, data }) {
  let [x0, x1, y0, y1] = [width, -1, height, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 3) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      y1 = y;
    }
  }
  if (x1 < 0) return { x: 0, y: 0, width, height, data };
  const wide = x1 - x0 + 1;
  const high = y1 - y0 + 1;
  const kept = new Uint8ClampedArray(wide * high * 4);
  for (let y = 0; y < high; y++) {
    const from = ((y0 + y) * width + x0) * 4;
    kept.set(data.subarray(from, from + wide * 4), y * wide * 4);
  }
  return { x: x0, y: y0, width: wide, height: high, data: kept };
}
