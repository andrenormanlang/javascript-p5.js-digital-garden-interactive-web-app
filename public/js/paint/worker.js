// Paints in the background, so that the garden keeps moving

import { SPECIES } from "../species/index.js";
import { crop, paintPixels } from "./painter.js";

self.onmessage = ({ data: { id, species, painting, variant, scale } }) => {
  const options = SPECIES[species].paintings[painting].draw(variant);
  const { x, y, width, height, data } = crop(paintPixels({ ...options, scale }));
  self.postMessage({ id, width, height, pixels: data.buffer, left: options.left - x / scale, top: options.top - y / scale }, [data.buffer]);
};
