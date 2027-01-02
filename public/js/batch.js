// Collects all pictures of a frame and hands them to the graphics chip in one go.
// It understands the few canvas commands that the garden uses, so the same drawing code
// also works where WebGL is missing.

const MOST = 8192; // Pictures per batch
const SHEETS = 8; // Textures per batch; every graphics chip can use this many
const FLOATS = 6; // x, y, place on the sheet (2), opacity, number of the sheet

const VERTEX = `#version 300 es
layout(location = 0) in vec2 place;
layout(location = 1) in vec2 spot;
layout(location = 2) in vec2 look;
uniform vec2 size;
out vec2 at;
out float alpha;
flat out int sheet;
void main() {
  at = spot;
  alpha = look.x;
  sheet = int(look.y);
  gl_Position = vec4(place.x / size.x * 2.0 - 1.0, 1.0 - place.y / size.y * 2.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in highp vec2 at;
in float alpha;
flat in int sheet;
uniform sampler2D sheets[${SHEETS}];
uniform vec3 tint;
out vec4 color;
void main() {
  ${Array.from({ length: SHEETS }, (_, i) => `${i ? "else " : ""}if (sheet == ${i}) color = textureLod(sheets[${i}], at, 0.0);`).join("\n  ")}
  color *= vec4(tint * alpha, alpha);
}`;

export function makeBatch(plain = false) {
  const canvas = document.createElement("canvas");
  const gl = plain ? null : canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false });
  if (gl) {
    const batch = new Batch(canvas, gl);
    if (batch.prepare()) return batch;
  }
  return new Plain();
}

// The same for browsers without WebGL: slower, but it looks the same
class Plain {
  #picture = document.createElement("canvas").getContext("2d");
  #lit = document.createElement("canvas").getContext("2d");
  #tint;
  plain = true;

  get canvas() {
    return this.#lit.canvas;
  }

  set globalAlpha(alpha) {
    this.#picture.globalAlpha = alpha;
  }

  begin(width, height, tint) {
    this.#tint = tint;
    for (const ctx of [this.#picture, this.#lit]) Object.assign(ctx.canvas, { width, height }); // This also clears them
  }

  setTransform(...matrix) {
    this.#picture.setTransform(...matrix);
  }

  drawImage(...picture) {
    this.#picture.drawImage(...picture);
  }

  end() {
    const ctx = this.#lit;
    const { canvas } = this.#picture;
    ctx.drawImage(canvas, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = `rgb(${this.#tint.map((value) => Math.round(value * 255))})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(canvas, 0, 0);
  }
}

class Batch {
  globalAlpha = 1;
  #data = new Float32Array(MOST * 4 * FLOATS);
  #count = 0;
  #sheets = []; // The canvases in this batch
  #textures = new WeakMap();
  #matrix = [1, 0, 0, 1, 0, 0];
  #size;
  #tint;

  constructor(canvas, gl) {
    this.canvas = canvas;
    this.gl = gl;
    // A phone may take the graphics chip away for a while, for example in the background
    canvas.addEventListener("webglcontextlost", (event) => event.preventDefault());
    canvas.addEventListener("webglcontextrestored", () => this.prepare());
  }

  prepare() {
    const { gl } = this;
    this.#textures = new WeakMap();
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    this.#size = gl.getUniformLocation(program, "size");
    this.#tint = gl.getUniformLocation(program, "tint");
    gl.uniform1iv(gl.getUniformLocation(program, "sheets"), Array.from({ length: SHEETS }, (_, i) => i));

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.#data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 2, gl.FLOAT, false, FLOATS * 4, i * 8);
    }
    // Two triangles for every picture
    const corners = new Uint16Array(MOST * 6);
    for (let i = 0; i < MOST; i++) corners.set([0, 1, 2, 2, 1, 3].map((corner) => i * 4 + corner), i * 6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    return true;
  }

  // tint is the light that falls on everything in this frame
  begin(width, height, tint) {
    const { canvas, gl } = this;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.uniform2f(this.#size, width, height);
    gl.uniform3fv(this.#tint, tint);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  setTransform(...matrix) {
    this.#matrix = matrix;
  }

  drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh) {
    if (dx === undefined) [sx, sy, sw, sh, dx, dy, dw, dh] = [0, 0, image.width, image.height, sx, sy, sw, sh];
    let sheet = this.#sheets.indexOf(image);
    if (this.#count === MOST || (sheet < 0 && this.#sheets.length === SHEETS)) {
      this.end();
      sheet = -1;
    }
    if (sheet < 0) sheet = this.#sheets.push(image) - 1;

    const [a, b, c, d, e, f] = this.#matrix;
    const data = this.#data;
    let i = this.#count++ * 4 * FLOATS;
    for (let corner = 0; corner < 4; corner++) {
      const right = corner & 1;
      const low = corner >> 1;
      const x = dx + right * dw;
      const y = dy + low * dh;
      data[i++] = a * x + c * y + e;
      data[i++] = b * x + d * y + f;
      data[i++] = (sx + right * sw) / image.width;
      data[i++] = (sy + low * sh) / image.height;
      data[i++] = this.globalAlpha;
      data[i++] = sheet;
    }
  }

  // Draws everything that was collected
  end() {
    const { gl } = this;
    if (this.#count) {
      this.#sheets.forEach((image, i) => this.#bind(image, i));
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.#data, 0, this.#count * 4 * FLOATS);
      gl.drawElements(gl.TRIANGLES, this.#count * 6, gl.UNSIGNED_SHORT, 0);
    }
    this.#count = 0;
    this.#sheets = [];
  }

  #bind(image, unit) {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0 + unit);
    const known = this.#textures.get(image);
    if (known) {
      gl.bindTexture(gl.TEXTURE_2D, known);
      // Only the pictures that were added since the last frame
      for (const { picture, x, y } of image.added) gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    } else {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      this.#textures.set(image, texture);
    }
    image.added = [];
  }
}
