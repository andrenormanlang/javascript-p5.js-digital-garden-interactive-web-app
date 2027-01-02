// How a stem curves, bends and swings back

import { smooth } from "./random.js";

// The points of a stem from its foot to its tip. Bending never changes its length.
export function stemPoints({ x, y, angle, length, curve = 0, hook = 0, steps = 8 }, bend = 0, growth = 1) {
  const points = [];
  const step = (length * growth) / steps;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = angle + curve * t + hook * smooth(0.72, 1, t) + bend * Math.pow(t, 1.25);
    points.push({ x, y, angle: a });
    x += Math.sin(a) * step;
    y -= Math.cos(a) * step;
  }
  return points;
}

// The point at a share t of the stem
export function pointAt(points, t) {
  const f = Math.min(points.length - 1.001, Math.max(0, t * (points.length - 1)));
  const i = Math.floor(f);
  const k = f - i;
  const [a, b] = [points[i], points[i + 1]];
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, angle: a.angle + (b.angle - a.angle) * k };
}

// Moves a stem one step: it is pulled back to rest and slowly loses its swing
export function swing(state, force, flex, seconds) {
  const stiffness = 34 / flex;
  state.speed += (force * flex - state.bend * stiffness - state.speed * 3.1) * seconds;
  state.bend += state.speed * seconds;
  const limit = 1.15;
  if (Math.abs(state.bend) > limit) {
    state.bend = Math.sign(state.bend) * limit;
    state.speed *= -0.2;
  }
  return state;
}
