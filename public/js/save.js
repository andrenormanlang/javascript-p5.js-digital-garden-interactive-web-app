// Remembers the garden in the visitor's own browser

import { dryWhileAway } from "./life.js";
import { clamp } from "./random.js";
import { SPECIES } from "./species/index.js";
import { readRecipe } from "./species/recipe.js";

const KEY = "sound-garden";
const VERSION = 1;
export const MOST_PLANTS = 60;
export const MOST_INVENTED = 12; // In the Seed Tray; older ones stay only as long as a plant needs them

export const pack = (plants, now, invented = []) =>
  JSON.stringify({
    version: VERSION, savedAt: now,
    invented: invented.filter(({ id }, i) => i >= invented.length - MOST_INVENTED || plants.some(({ species }) => species === id)),
    plants: plants.filter((plant) => !plant.leaving).map(({ species, across, depth, seed, age, moisture }) => ({ species, across, depth, seed, age, moisture })),
  });

// Returns the saved { plants, invented } as they are now, or null if there is no usable garden
export function unpack(text, now) {
  let saved;
  try {
    saved = JSON.parse(text);
  } catch {
    return null;
  }
  if (saved?.version !== VERSION || !Array.isArray(saved.plants)) return null;
  const away = Number.isFinite(saved.savedAt) ? Math.max(0, (now - saved.savedAt) / 1000) : 0;
  const invented = (Array.isArray(saved.invented) ? saved.invented : []).map((recipe) => readRecipe(recipe)).filter(Boolean);
  const known = ({ species }) => Object.hasOwn(SPECIES, species) || invented.some(({ id }) => id === species);
  const plants = saved.plants
    .filter((plant) => plant && known(plant) && [plant.across, plant.depth, plant.seed, plant.age, plant.moisture].every(Number.isFinite))
    .slice(0, MOST_PLANTS)
    .map(({ species, across, depth, seed, age, moisture }) => ({
      species, across: clamp(across), depth: clamp(depth), seed, age: Math.max(0, age) + away, moisture: dryWhileAway(clamp(moisture), away, SPECIES[species]?.thirst),
    }));
  // A garden that the visitor emptied stays empty
  return plants.length || !saved.plants.length ? { plants, invented } : null;
}

// Private windows and full storage may refuse; the garden then simply starts anew next time
export function save(plants, invented) {
  try {
    localStorage.setItem(KEY, pack(plants, Date.now(), invented));
  } catch {}
}

export function load() {
  try {
    return unpack(localStorage.getItem(KEY), Date.now());
  } catch {
    return null;
  }
}
