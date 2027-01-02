// A Cross: a new species mixed from two of the garden's own

import { CHOICES, COLORS, RANGES } from "./recipe.js";

// What each species passes on. Fern and tall grass have no flowers to give.
export const PARENTS = {
  sunflower: { name: "Sunflower", flower: "daisy", petal: "pointed", stem: "straight", leaves: "alternate", voice: "soft", petals: 20, layers: 2, height: 240, size: 1.3, heart: "#6b4423", color: "#f2b01e", edge: "#fbd24a" },
  poppy: { name: "Poppy", flower: "single", petal: "ruffled", stem: "curved", leaves: "basal", voice: "soft", petals: 5, layers: 1, height: 150, size: 1.2, heart: "#2e2433", color: "#dc3a22", edge: "#f0603a" },
  lavender: { name: "Lavender", flower: "spike", petal: "round", stem: "branching", leaves: "opposite", voice: "soft", petals: 5, layers: 3, height: 130, size: 0.6, heart: "#4a3a86", color: "#7a63c0", edge: "#a897de" },
  rose: { name: "Rose", flower: "single", petal: "round", stem: "straight", leaves: "alternate", voice: "bell", petals: 22, layers: 4, height: 190, size: 1, heart: "#e0b96a", color: "#eeb4c0", edge: "#f8dcdc" },
  daisy: { name: "Daisy", flower: "daisy", petal: "long", stem: "straight", leaves: "basal", voice: "bright", petals: 23, layers: 1, height: 95, size: 0.9, heart: "#f0bc2e", color: "#f6f4ea", edge: "#fffdf6" },
  foxglove: { name: "Foxglove", flower: "bell", petal: "round", stem: "straight", leaves: "basal", voice: "bell", petals: 5, layers: 4, height: 250, size: 0.9, heart: "#f0d4e4", color: "#be4a98", edge: "#dc8cc0" },
  tulip: { name: "Tulip", flower: "single", petal: "round", stem: "straight", leaves: "basal", voice: "soft", petals: 6, layers: 1, height: 135, size: 1.1, heart: "#d8cf74", color: "#8c3a90", edge: "#c080c0" },
  lily: { name: "Lily", flower: "single", petal: "pointed", stem: "straight", leaves: "whorled", voice: "bell", petals: 6, layers: 1, height: 200, size: 1.25, heart: "#c8622a", color: "#e4809c", edge: "#fbeef0" },
  marigold: { name: "Marigold", flower: "single", petal: "ruffled", stem: "branching", leaves: "alternate", voice: "wood", petals: 24, layers: 4, height: 90, size: 0.85, heart: "#a8400e", color: "#f08a12", edge: "#fab22e" },
  dandelion: { name: "Dandelion", flower: "daisy", petal: "long", stem: "branching", leaves: "basal", voice: "wood", petals: 24, layers: 3, height: 70, size: 0.7, heart: "#dc9a12", color: "#f6c620", edge: "#fedc48" },
};

// Every part comes from one of the parents, and always something of both.
// first is a species of the visitor's choice, if it can be a parent.
export function cross(random, first) {
  const names = Object.keys(PARENTS);
  const a = Object.hasOwn(PARENTS, first ?? "") ? first : random.pick(names);
  const b = random.pick(names.filter((name) => name !== a));
  const [form, color] = random.next() < 0.5 ? [a, b] : [b, a];
  const mixed = { name: `${PARENTS[a].name} × ${PARENTS[b].name}` };
  for (const part of Object.keys(CHOICES)) mixed[part] = PARENTS[random.pick([a, b])][part];
  for (const part of Object.keys(RANGES)) mixed[part] = (PARENTS[a][part] + PARENTS[b][part]) / 2 + (PARENTS[a][part] - PARENTS[b][part]) * random.between(-0.3, 0.3);
  mixed.flower = PARENTS[form].flower;
  for (const part of COLORS) mixed[part] = PARENTS[color][part];
  // The edge keeps the colour of the other parent, so that both can be seen
  mixed.edge = PARENTS[form].color;
  return mixed;
}
