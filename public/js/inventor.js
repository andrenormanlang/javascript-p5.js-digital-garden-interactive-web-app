// Asks the AI for a new species. Everything that can go wrong ends in an error with a text for the visitor.

import { newId, readRecipe } from "./species/recipe.js";

const PATIENCE = 25000; // Milliseconds

export async function invent() {
  let response;
  try {
    response = await fetch("/api/generate-plant", { method: "POST", signal: AbortSignal.timeout(PATIENCE) });
  } catch {
    throw new Error("The AI does not answer.");
  }
  const data = await response.json().catch(() => null);
  if (response.status === 429) throw new Error(`The AI needs a break. Try again in ${Math.ceil(Number(data?.retryAfter) || 60)} seconds.`);
  const recipe = response.ok ? readRecipe(data?.plant, newId()) : null;
  if (!recipe) throw new Error("The AI has no idea right now.");
  return recipe;
}
