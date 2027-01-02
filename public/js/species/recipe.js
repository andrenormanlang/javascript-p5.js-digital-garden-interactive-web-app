// The recipe of an invented species: what the AI or a Cross may choose, and nothing else.
// Recipes come from outside (the AI, the visitor's browser), so every value is checked here.

import { clamp } from "../random.js";

export const CHOICES = {
  flower: ["single", "cluster", "spike", "bell", "daisy"],
  petal: ["round", "pointed", "long", "ruffled"],
  stem: ["straight", "curved", "branching"],
  leaves: ["basal", "alternate", "opposite", "whorled"],
  voice: ["soft", "bright", "bell", "wood"],
};
export const RANGES = { petals: [4, 24], layers: [1, 4], height: [60, 260], size: [0.6, 1.4] };
export const COLORS = ["heart", "color", "edge"];
const LONGEST_NAME = 28;

export const newId = () => `invented-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;

// Returns a clean recipe, or null when something essential is missing
export function readRecipe(data, id = data?.id) {
  if (!data || typeof data !== "object" || !/^invented-[a-z0-9]{1,20}$/.test(id)) return null;
  const name = typeof data.name === "string" ? data.name.replace(/[\p{C}\s]+/gu, " ").trim().slice(0, LONGEST_NAME).trim() : "";
  if (!name) return null;
  const recipe = { id, name };
  for (const [part, allowed] of Object.entries(CHOICES)) {
    if (!allowed.includes(data[part])) return null;
    recipe[part] = data[part];
  }
  for (const [part, range] of Object.entries(RANGES)) {
    if (!Number.isFinite(data[part])) return null;
    recipe[part] = clamp(data[part], ...range);
  }
  recipe.petals = Math.round(recipe.petals);
  recipe.layers = Math.round(recipe.layers);
  for (const part of COLORS) {
    if (!/^#[0-9a-f]{6}$/i.test(data[part])) return null;
    recipe[part] = data[part].toLowerCase();
  }
  return recipe;
}
