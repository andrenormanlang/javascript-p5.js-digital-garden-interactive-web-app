// The building blocks of plants: sheets (petals and leaves), tubes (stems and roots) and seeds

import { clamp, mix, noise, smooth } from "../random.js";

// Outlines: the half width of a sheet along its length, 0 to 1
export const OUTLINES = {
  // Petals stay wide to the end; "round" in sheet() gives them their rounded edge
  rounded: (v) => Math.pow(v, 0.55) * (1 - 0.16 * Math.pow(v, 5)),
  fan: (v) => Math.pow(v, 0.8),
  leaf: (v) => Math.pow(Math.sin(Math.PI * Math.pow(v, 0.72)), 0.85),
  narrow: (v) => Math.pow(Math.max(0, Math.sin(Math.PI * clamp(v * 0.94 + 0.05))), 0.6),
};

// A petal or leaf that grows out of the axis of a flower.
//   azimuth  the direction around the axis; -PI/2 points away from the viewer
//   open     [angle at the base, angle at the tip], from the axis, in radians
//   wrap     1 folds the sheet around the axis like a rose bud, 0 leaves it flat
export function sheet({
  azimuth = 0, length, width, open, bend = 1, outline = OUTLINES.rounded, wrap = 0,
  cup = 0, fold = 0, curl = 0, roll = 0, ruffle = 0, ruffles = 3, notch = 0, round = 0, teeth = 0, toothCount = 12,
  lobes = 0, lobeCount = 5, radius = 0, origin = [0, 0, 0], turn = 0, seed = 1, nu = 14, nv = 18,
  ...look
}) {
  // The middle line, added up in small steps
  const STEPS = 32;
  const reach = [0];
  const rise = [0];
  const angleAt = (v) => mix(open[0], open[1], Math.pow(v, bend)) + curl * smooth(0.68, 1, v);
  for (let i = 1; i <= STEPS; i++) {
    const a = angleAt((i - 0.5) / STEPS);
    reach.push(reach[i - 1] + (Math.sin(a) * length) / STEPS);
    rise.push(rise[i - 1] + (Math.cos(a) * length) / STEPS);
  }
  const along = (table, v) => {
    const f = clamp(v) * STEPS;
    const i = Math.min(STEPS - 1, Math.floor(f));
    return mix(table[i], table[i + 1], f - i);
  };
  const ca = Math.cos(azimuth);
  const sa = Math.sin(azimuth);
  const ct = Math.cos(turn);
  const st = Math.sin(turn);

  const at = (u, v) => {
    let w = width * 0.5 * outline(v);
    if (teeth) w *= 1 - teeth * ((v * toothCount) % 1);
    let forward = 0;
    if (lobes) {
      const wave = Math.abs(Math.sin(v * lobeCount * Math.PI));
      w *= 1 - lobes * (1 - Math.pow(wave, 0.7));
      forward = Math.abs(u) * 0.09;
    }
    // The edge is shorter at the sides, and a little uneven
    const edge = 1 - round * Math.pow(Math.abs(u), 2.8) + notch * (noise(u * 2.5 + seed, seed) - 0.5) * 2;
    const tip = v * edge;
    const vv = clamp(tip + forward * v);
    const a = angleAt(vv);
    const r = radius + along(reach, vv);
    const y = along(rise, vv);
    const side = Math.abs(u);
    const lift =
      cup * u * u * w +
      fold * side * w -
      roll * w * Math.max(0, side - 0.45) ** 2 * 3.2 * v +
      ruffle * v * v * (0.35 + 0.65 * side) * (noise(u * ruffles + seed * 7.3, v * 2.2 + seed) - 0.5) * 2;
    // The inner face looks towards the axis and up
    const nr = -Math.cos(a) * lift;
    const ny = Math.sin(a) * lift;
    const flat = [(r + nr) * ca - u * w * sa, y + ny, (r + nr) * sa + u * w * ca];
    let point = flat;
    if (wrap) {
      const bendRadius = Math.max(r, width * 0.16);
      const angle = azimuth + (u * w) / bendRadius;
      const rr = r + nr;
      const wrapped = [rr * Math.cos(angle), y + ny, rr * Math.sin(angle)];
      point = flat.map((value, i) => mix(value, wrapped[i], wrap));
    }
    const [x, py, z] = point;
    return [x * ct + py * st + origin[0], py * ct - x * st + origin[1], z + origin[2]];
  };
  return { nu, nv, at, ...look };
}

// A round stem, root or twig along a line. path(v) gives [x, y, z], thickness(v) the radius.
export function tube({ path, thickness, nu = 10, nv = 20, rough = 0, seed = 1, ...look }) {
  const at = (u, v) => {
    const p = path(v);
    const q = path(Math.min(1, v + 0.01));
    const o = path(Math.max(0, v - 0.01));
    const d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]];
    const l = Math.hypot(...d) || 1;
    const [dx, dy, dz] = d.map((value) => value / l);
    // Two directions across the line
    let ax = dy;
    let ay = -dx;
    let az = 0;
    const al = Math.hypot(ax, ay);
    if (al < 0.05) [ax, ay, az] = [1, 0, 0];
    else [ax, ay] = [ax / al, ay / al];
    const bx = ay * dz - az * dy;
    const by = az * dx - ax * dz;
    const bz = ax * dy - ay * dx;
    const angle = u * Math.PI;
    const bump = rough ? 1 + rough * (noise(Math.cos(angle) * 1.7 + seed * 3.1 + 5, v * 9 + Math.sin(angle) * 1.7 + seed) - 0.5) * 2 : 1;
    const r = thickness(v) * bump;
    const c = Math.cos(angle) * r;
    const s = Math.sin(angle) * r;
    return [p[0] + ax * c + bx * s, p[1] + ay * c + by * s, p[2] + az * c + bz * s];
  };
  return { nu, nv, at, ...look };
}

// A straight stem from its foot at 0,0 up to its tip. The garden bends the finished picture.
export function straightStem({ length, thickness, colors, seed = 1, ...look }) {
  return tube({
    path: (v) => [0, v * length, 0],
    thickness: (v) => mix(thickness[0], thickness[1], v),
    seed, nu: 12, nv: 60, rough: 0.07,
    color: (u, v, back, out) => {
      const k = 0.9 + noise(u * 5 + seed, v * 26) * 0.24;
      for (let i = 0; i < 3; i++) out[i] = mix(colors[0][i], colors[1][i], v) * k;
    },
    ...look,
  });
}

// A seed, bud or hip: a long rounded body from one point in a direction
export function body({ origin, direction, length, radius, profile = (v) => Math.sin(Math.PI * clamp(v, 0.001, 0.999)) ** 0.7, nu = 10, nv = 8, ...look }) {
  return tube({
    path: (v) => origin.map((value, i) => value + direction[i] * length * v),
    thickness: (v) => radius * profile(v),
    nu,
    nv,
    ...look,
  });
}

// One colour with the small irregularities of a real surface
export function plain([r, g, b], variation = 0.12, grain = 6) {
  return (u, v, back, out) => {
    const k = 1 + (noise(u * grain + 31, v * grain * 2 + 7) - 0.5) * 2 * variation;
    out[0] = r * k;
    out[1] = g * k;
    out[2] = b * k;
  };
}

// A leaf with a pale middle vein and side veins that run towards the tip
export function leafColor({ upper, under, vein, veins = 7, rim = null, seed = 1 }) {
  return (u, v, back, out) => {
    const base = back ? under : upper;
    const side = Math.abs(u);
    const patch = 0.88 + noise(u * 3 + seed * 5, v * 5 + seed) * 0.26;
    const middle = smooth(0.09, 0.015, side * (0.45 + v * 0.7));
    const wave = Math.abs((((v - side * 0.17) * veins) % 1 + 1) % 1 - 0.5);
    const sideVein = smooth(0.1, 0.01, wave) * (1 - side * 0.7) * 0.42;
    const between = 1 - smooth(0.1, 0.24, wave) * 0.1 + 0.05;
    const k = Math.max(middle * 0.8, sideVein);
    const edge = rim ? smooth(0.82, 1, side) * 0.5 : 0;
    for (let i = 0; i < 3; i++) {
      const value = mix(base[i] * patch * between, vein[i], k);
      out[i] = rim ? mix(value, rim[i], edge) : value;
    }
  };
}

// A petal that changes colour from its base to its edge, with fine lines along it
export function petalColor({ base, middle, edge, back, lines = 0.1, blotch = null, seed = 1 }) {
  return (u, v, isBack, out) => {
    const streak = (noise(u * 15 + seed * 9, v * 1.6 + seed) - 0.5) * 2 * lines * (0.4 + v * 0.6);
    const patch = (noise(u * 2.2 + seed * 3, v * 3.1) - 0.5) * 0.12;
    const k = 1 + streak + patch;
    const low = smooth(0, 0.55, v);
    const high = smooth(0.55, 1, v + Math.abs(u) * 0.12);
    for (let i = 0; i < 3; i++) {
      let value = mix(mix(base[i], middle[i], low), edge[i], high);
      if (isBack) value = mix(value, back[i], 0.6);
      if (blotch) {
        const size = 0.3 + (noise(u * 7 + seed, 3) - 0.5) * 0.12;
        value = mix(value, blotch[i], smooth(size, size - 0.1, v) * (isBack ? 0.5 : 1));
      }
      out[i] = value * k;
    }
  };
}
