import { daisy } from "./daisy.js";
import { dandelion } from "./dandelion.js";
import { fern } from "./fern.js";
import { foxglove } from "./foxglove.js";
import { grass } from "./grass.js";
import { makeSpecies } from "./invented.js";
import { lavender } from "./lavender.js";
import { lily } from "./lily.js";
import { marigold } from "./marigold.js";
import { poppy } from "./poppy.js";
import { rose } from "./rose.js";
import { sunflower } from "./sunflower.js";
import { tulip } from "./tulip.js";

// A species has a name and:
//   grow(random)  the shape of one plant: its base and its stems with leaves and heads
//   paintings     every picture it needs, each with a number of variants
//   depth         how far back in the meadow it usually stands: 0 is far, 1 is close
//   soft          how far it droops when it is dry (usually 1)
//   thirst        how fast it dries (usually 1)
// The order is the order in which a new garden is planted.
export const SPECIES = { sunflower, poppy, lavender, rose, daisy, foxglove, tulip, fern, lily, marigold, grass, dandelion };

// The garden's own species, without the invented ones that join later
export const OWN = Object.keys(SPECIES);

// Adds the species of a recipe (see recipe.js)
export function learn(recipe) {
  SPECIES[recipe.id] ??= makeSpecies(recipe);
}
