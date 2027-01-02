import { askForJson } from "./gemini.js";

// What the garden can draw. The garden checks the answer again (public/js/species/recipe.js).
const pick = (...values) => ({ type: "string", enum: values });
const number = (type, minimum, maximum, description) => ({ type, minimum, maximum, description });
const color = (description) => ({ type: "string", description: `${description}, as #rrggbb` });

export const SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string", description: "A poetic but believable plant name in English, two words, at most 28 characters" },
    flower: pick("single", "cluster", "spike", "bell", "daisy"),
    petal: pick("round", "pointed", "long", "ruffled"),
    stem: pick("straight", "curved", "branching"),
    leaves: pick("basal", "alternate", "opposite", "whorled"),
    voice: pick("soft", "bright", "bell", "wood"),
    petals: number("integer", 4, 24, "Number of petals"),
    layers: number("integer", 1, 4, "Rings of petals; for cluster, spike and bell more layers mean more flowers"),
    height: number("number", 60, 260, "60 is a low plant like a daisy, 260 is as tall as a sunflower"),
    size: number("number", 0.6, 1.4, "Size of the flowers, 1 is usual"),
    heart: color("The heart of the flower"),
    color: color("The petals"),
    edge: color("The edge of the petals"),
  },
};
SCHEMA.required = Object.keys(SCHEMA.properties);

const SYSTEM_PROMPT = `You invent new garden plants for a calm botanical illustration.
They look as if they could really grow in a meadow, next to roses, poppies and foxgloves, but nobody has seen them before.
Use the soft, rich colours of real flowers, never neon. The three colours belong together: the edge is usually lighter than the petals, and the heart stands out.
Choose every part so that it suits the others. "voice" is the musical character of the plant.
Answer with one JSON object and nothing else.`;

// Left to itself the AI invents nearly the same plant every time, and calls it "Amber …"
const MOODS = [
  "dusk in late summer", "a cold clear morning", "sea glass and salt", "old letters", "a thunderstorm far away", "honey and straw", "moonlight on snow", "a quiet library",
  "the first warm day", "ripe apricots", "deep water", "a feather", "embers", "rain on slate", "a small bird", "velvet curtains", "a mountain pass", "green tea", "a paper lantern", "autumn fog",
];
const COLORS = ["cream white", "pale yellow", "gold", "apricot", "coral", "scarlet", "crimson", "rose pink", "magenta", "plum", "violet", "lilac", "deep blue", "sky blue", "pale green"];
const LETTERS = "ABCDEFGHILMNOPRSTVW";
const any = (list) => list[Math.floor(Math.random() * list.length)];

export async function generatePlant() {
  const flower = any(SCHEMA.properties.flower.enum);
  const wish = `Invent one plant that feels like ${any(MOODS)}. Its flower type is "${flower}", its petals are ${any(COLORS)}, and its name begins with the letter ${any(LETTERS)}.`;
  return askForJson(SYSTEM_PROMPT, wish, SCHEMA);
}
