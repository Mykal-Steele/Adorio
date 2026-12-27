import type { Water } from './water';

const SIDE = 10; // Letters across the sheet
const BOX = 64; // Pixels for one letter on it

const vertex = `#version 300 es
layout(location=0) in vec4 a; // x, y, turn, letter
uniform vec2 size; uniform float top, sharp, big;
out float turn; flat out vec2 at; flat out float shade;
void main() {
  gl_Position = vec4(a.x / size.x * 2. - 1., 1. - (a.y - top) / size.y * 2., 0, 1);
  gl_PointSize = big * sharp;
  turn = a.z;
  at = vec2(mod(a.w, ${SIDE}.), floor(a.w / ${SIDE}.));
  shade = fract(float(gl_VertexID) * .618);
}`;
const fragment = `#version 300 es
precision mediump float;
uniform sampler2D sheet;
in float turn; flat in vec2 at; flat in float shade; out vec4 colour;
void main() {
  vec2 p = gl_PointCoord - .5;
  float c = cos(turn), s = sin(turn);
  p = vec2(c * p.x + s * p.y, c * p.y - s * p.x) + .5;
  if (min(p.x, p.y) < 0. || max(p.x, p.y) > 1.) discard;
  float a = texture(sheet, (at + p) / ${SIDE}.).a;
  colour = vec4(mix(vec3(.235, .1, .86), vec3(.4, .22, 1.), shade) * a, a);
}`;

/** The canvas the water is drawn on. `letters` are the ones it can show. */
export function createDraw(canvas: HTMLCanvasElement, letters: string[], font: string) {
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power' });
  if (!gl) return;
  const p = gl.createProgram()!;
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = gl.createShader(kind)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
  gl.useProgram(p);

  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = SIDE * BOX;
  const c = sheet.getContext('2d')!;
  c.font = `${BOX * 0.86}px ${font}`;
  c.textAlign = 'center';
  letters.forEach((l, i) => {
    const m = c.measureText(l);
    c.fillText(
      l,
      ((i % SIDE) + 0.5) * BOX,
      (Math.floor(i / SIDE) + 0.5) * BOX +
        (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
      BOX * 0.96,
    );
  });
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const at = (n: string) => gl.getUniformLocation(p, n);
  const [size, top, sharp, big] = ['size', 'top', 'sharp', 'big'].map(at);
  let data = new Float32Array(0);
  let dpr = 1;

  return {
    size(w: number, h: number) {
      dpr = Math.min(devicePixelRatio, 2, Math.sqrt(7e6 / (w * h)));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, w, h);
      gl.uniform1f(sharp, dpr);
    },
    draw(water: Water, from: number, letter: number) {
      if (data.length < water.most * 4) data = new Float32Array(water.most * 4);
      for (let i = 0; i < water.n; i++) {
        data[i * 4] = water.x[i];
        data[i * 4 + 1] = water.y[i];
        data[i * 4 + 2] = water.turn[i];
        data[i * 4 + 3] = water.glyph[i];
      }
      gl.uniform1f(top, from);
      gl.uniform1f(big, letter);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, water.n * 4), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, water.n);
    },
  };
}
