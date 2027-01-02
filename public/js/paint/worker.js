// Paints in the background, so that the garden keeps moving

import { SPECIES } from "../species/index.js";
import { paintPixels } from "./painter.js";

self.onmessage = ({ data: { id, species, painting, variant, scale } }) => {
  const options = SPECIES[species].paintings[painting].draw(variant);
  const { width, height, data } = paintPixels({ ...options, scale });
  self.postMessage({ id, width, height, pixels: data.buffer, left: options.left, top: options.top }, [data.buffer]);
};
