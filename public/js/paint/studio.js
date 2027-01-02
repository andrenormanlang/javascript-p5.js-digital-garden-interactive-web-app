// Orders paintings and remembers them, so that each one is painted only once.
// They are kept side by side on a few large sheets: the graphics chip is much faster
// with a few large images than with hundreds of small ones.

import { SPECIES } from "../species/index.js";

const SHEET = 2048;
const GAP = 2; // Keeps neighbours from showing at the edges

function makeSheets() {
  let ctx = null;
  let x = 0;
  let y = 0;
  let row = 0;
  return function place(picture) {
    const { width, height } = picture;
    if (x + width > SHEET) {
      x = 0;
      y += row + GAP;
      row = 0;
    }
    if (!ctx || y + height > SHEET) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = SHEET;
      ctx = canvas.getContext("2d");
      x = y = row = 0;
    }
    ctx.putImageData(picture, x, y);
    ctx.canvas.added?.push({ picture, x, y }); // For the batch, once it knows this sheet
    const spot = { canvas: ctx.canvas, x, y, w: width, h: height };
    x += width + GAP;
    row = Math.max(row, height);
    return spot;
  };
}

export function makeStudio(scale) {
  const size = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
  const workers = Array.from({ length: size }, () => {
    const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    worker.onmessage = finish;
    worker.onerror = (event) => console.error("A painting failed:", event.message);
    return worker;
  });
  const paintings = new Map();
  const place = makeSheets();
  let orders = 0;

  function finish({ data: { id, width, height, pixels, left, top } }) {
    const on = place(new ImageData(new Uint8ClampedArray(pixels), width, height));
    paintings.set(id, { on, left, top, width: width / scale, height: height / scale });
  }

  // Returns the painting, or null while it is still being made
  return function get(species, painting, variant) {
    const id = `${species}/${painting}/${variant}`;
    if (!paintings.has(id)) {
      paintings.set(id, null);
      workers[orders++ % size].postMessage({ id, species, painting, variant, scale, recipe: SPECIES[species]?.recipe });
    }
    return paintings.get(id);
  };
}
