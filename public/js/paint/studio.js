// Orders paintings and remembers them, so that each one is painted only once

export function makeStudio(scale) {
  const size = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
  const workers = Array.from({ length: size }, () => {
    const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    worker.onmessage = finish;
    worker.onerror = (event) => console.error("A painting failed:", event.message);
    return worker;
  });
  const paintings = new Map();
  let orders = 0;

  function finish({ data: { id, width, height, pixels, left, top } }) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(pixels), width, height), 0, 0);
    paintings.set(id, { canvas, left, top, width: width / scale, height: height / scale });
  }

  // Returns the painting, or null while it is still being made
  return function get(species, painting, variant) {
    const id = `${species}/${painting}/${variant}`;
    if (!paintings.has(id)) {
      paintings.set(id, null);
      workers[orders++ % size].postMessage({ id, species, painting, variant, scale });
    }
    return paintings.get(id);
  };
}
