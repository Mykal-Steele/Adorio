// Draws the tiles and the ants. One long wall behind the whole page, of which only the rows
// near the window are drawn.

export const FLIP = 0.32;
const GLOW = 0.7;
// Half the width of an ant with its legs: a bit wider than the tile it stands on
const ANT = 'max(t * 0.9, 8.0)';

// Four numbers per tile: light or not, when it was last turned, when an ant was last on it,
// and if there are words over it
const EACH = 4;

const tileVertex = `#version 300 es
layout(location=0) in vec4 a;
uniform int cols, first;
uniform float t, time;
uniform vec2 origin, size;
uniform vec3 pointer;
out vec2 vOwn, vPlace;
out vec3 vNormal;
flat out float vLight, vWords, vSeed, vGlow, vNear;
void main() {
  vec2 cell = vec2(gl_InstanceID % cols, first + gl_InstanceID / cols);
  vec2 middle = (cell + 0.5) * t;
  vec2 own = vec2(gl_VertexID & 1, gl_VertexID >> 1) - 0.5;
  vSeed = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.547);
  float p = clamp((time - a.y) / ${FLIP.toFixed(2)}, 0.0, 1.0);
  p = p * p * (3.0 - 2.0 * p);
  float turn = (1.0 - p) * 3.14159265;
  float c = cos(turn), s = sin(turn);
  float side = c < 0.0 ? -1.0 : 1.0;
  vLight = c < 0.0 ? 1.0 - a.x : a.x;

  // Tiles near the pointer lean away from it
  vec2 away = middle - pointer.xy;
  float d = length(away);
  vNear = pointer.z * exp(-d * d / (t * t * 44.0));
  vec2 lean = d > 0.0 ? away / d * vNear * 0.8 : vec2(0.0);
  lean += (vec2(vSeed, fract(vSeed * 47.3)) - 0.5) * 0.12;

  vec3 at = vec3(own.x * c, own.y, own.x * s) * t;
  vec3 n = vec3(-s * side, 0.0, abs(c));
  float cx = cos(lean.x), sx = sin(lean.x), cy = cos(lean.y), sy = sin(lean.y);
  at.xz = mat2(cx, -sx, sx, cx) * at.xz;
  n.xz = mat2(cx, -sx, sx, cx) * n.xz;
  at.yz = mat2(cy, -sy, sy, cy) * at.yz;
  n.yz = mat2(cy, -sy, sy, cy) * n.yz;
  float grow = 1.0 / (1.0 - (at.z + s * t * 0.7 + vNear * t * 0.5) / (t * 8.0));
  vOwn = own;
  vPlace = middle + vec2(own.x * side, own.y) * t;
  vNormal = n;
  vWords = a.w;
  vGlow = max(0.0, exp(-max(0.0, time - a.z) * 6.0) - 0.016);
  vec2 q = (middle + at.xy * grow - origin) / size;
  gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0);
}`;

const tileFragment = `#version 300 es
precision highp float;
in vec2 vOwn, vPlace;
in vec3 vNormal;
flat in float vLight, vWords, vSeed, vGlow, vNear;
uniform sampler2D photo;
uniform vec4 frame;
uniform vec2 crop;
uniform float t, sharp;
out vec4 colour;
const vec3 HOLE = vec3(0.016, 0.018, 0.021);
const vec3 BONE = vec3(0.90, 0.88, 0.82);
void main() {
  // A tile with round corners and a gap around it
  float edge = 0.455, r = 0.07;
  vec2 q = abs(vOwn) - (edge - r);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  float in_ = clamp(0.5 - d * t * sharp, 0.0, 1.0);
  vec3 dark = mix(vec3(0.098, 0.106, 0.116), vec3(0.128, 0.137, 0.149), vSeed);
  vec3 base = dark;
  vec2 uv = (vPlace - frame.xy) / frame.zw;
  bool shown = frame.z > 0.0 && uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0;
  vec3 picture = shown ? texture(photo, (uv - 0.5) * crop + 0.5).rgb : BONE * (0.9 + 0.1 * vSeed);
  if (vLight > 0.5) base = picture;
  // The dark tiles of a picture already show some of it, so you can tell what it's going to be
  else if (shown) base = mix(dark, picture, 0.34);
  vec3 n = normalize(vNormal);
  float light = max(dot(n, normalize(vec3(-0.35, -0.55, 0.9))), 0.0);
  float shine = pow(max(dot(n, normalize(vec3(-0.25, -0.4, 1.2))), 0.0), 60.0);
  // The upper edge catches the light, the lower one is in the shade
  float rim = smoothstep(-0.11, -0.02, d);
  float up = clamp(dot(vOwn, vec2(-0.7, -1.2)) * 2.0, -1.0, 1.0);
  vec3 lit = base * (0.2 + 0.98 * light) + shine * vNear * 0.10;
  lit += rim * up * (vLight > 0.5 ? 0.09 : 0.055);
  lit = mix(lit, vLight > 0.5 ? dark * 2.2 : dark * 0.72, vWords);
  lit = mix(lit, vec3(0.435, 0.878, 0.682) * (vLight > 0.5 ? 1.0 : 0.62), vGlow * (0.72 - 0.5 * vWords));
  colour = vec4(mix(HOLE, lit, in_), 1.0);
}`;

const antVertex = `#version 300 es
layout(location=0) in vec4 a;
layout(location=1) in float walk;
uniform float t;
uniform vec2 origin, size;
out vec2 vOwn;
flat out float vWalk;
void main() {
  vOwn = (vec2(gl_VertexID & 1, gl_VertexID >> 1) - 0.5) * 2.0;
  vWalk = walk;
  float c = cos(a.z), s = sin(a.z);
  vec2 at = a.xy * t + mat2(c, s, -s, c) * vOwn * ${ANT} * a.w;
  vec2 q = (at - origin) / size;
  gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0);
}`;

const antFragment = `#version 300 es
precision highp float;
in vec2 vOwn;
flat in float vWalk;
uniform float t, sharp;
out vec4 colour;
float oval(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
float line(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
void main() {
  vec2 p = vOwn;
  float d = oval(p - vec2(0.0, 0.42), vec2(0.25, 0.36));
  d = min(d, oval(p - vec2(0.0, -0.06), vec2(0.16, 0.22)));
  d = min(d, oval(p - vec2(0.0, -0.42), vec2(0.19, 0.19)));
  vec2 m = vec2(abs(p.x), p.y);
  float half_ = p.x < 0.0 ? 1.0 : -1.0;
  for (int i = 0; i < 3; i++) {
    float f = float(i) - 1.0;
    float swing = sin(vWalk * 6.2831 + float(i) * 3.1416) * 0.16 * half_;
    vec2 knee = vec2(0.46, f * 0.30 - 0.12 + swing * 0.6);
    vec2 foot = vec2(0.74, f * 0.52 + 0.02 + swing);
    d = min(d, line(m, vec2(0.08, -0.06 + f * 0.1), knee) - 0.05);
    d = min(d, line(m, knee, foot) - 0.04);
  }
  d = min(d, line(m, vec2(0.08, -0.55), vec2(0.28, -0.88)) - 0.035);
  float px = 1.0 / (${ANT} * sharp);
  float body = clamp(0.5 - d / px, 0.0, 1.0);
  float around = clamp(0.5 - (d - 0.085) / px, 0.0, 1.0);
  vec3 green = mix(vec3(0.435, 0.878, 0.682), vec3(0.75, 1.0, 0.88), clamp(-d * 5.0, 0.0, 1.0));
  colour = vec4(mix(vec3(0.016, 0.03, 0.024), green, body), 1.0) * around;
}`;

export interface Band {
  // Rows of the wall, and the picture that shows on their light tiles
  from: number;
  to: number;
  photo?: WebGLTexture;
  frame?: [number, number, number, number];
  crop?: [number, number];
}
export interface Look {
  // Where on the page the canvas starts, in pixels
  top: number;
  time: number;
  pointer: [number, number, number];
  bands: Band[];
  // x and y in tiles, the angle, the size, and how far along its step it is
  ants: number[];
}

export function createWall(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })!;
  if (!gl) return null;

  function program(vertex: string, fragment: string) {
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
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const shaders = gl.getAttachedShaders(p) ?? [];
      throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).join('\n') || 'no program');
    }
    const spots = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      if (!spots.has(name)) spots.set(name, gl.getUniformLocation(p, name));
      return spots.get(name)!;
    };
    return { p, at };
  }
  const tiles = program(tileVertex, tileFragment);
  const ants = program(antVertex, antFragment);

  const buffer = gl.createBuffer();
  const tileArray = gl.createVertexArray();
  gl.bindVertexArray(tileArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribDivisor(0, 1);

  const antBuffer = gl.createBuffer();
  const antArray = gl.createVertexArray();
  gl.bindVertexArray(antArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, antBuffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16);
  gl.vertexAttribDivisor(1, 1);

  const none = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, none);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let data = new Float32Array();
  let cols = 1;
  let rows = 1;
  let t = 1;
  let sharp = 1;
  let width = 1;
  let height = 1;
  // Rows that changed since they were last sent to the graphics chip
  let low = 0;
  let high = 0;

  return {
    // The numbers of every tile. Whoever changes a row has to say so with touch()
    get data() {
      return data;
    },
    touch(row: number) {
      if (row < low) low = row;
      if (row + 1 > high) high = row + 1;
    },
    size(w: number, h: number, tile: number, across: number, down: number) {
      [width, height, t, cols, rows] = [w, h, tile, across, down];
      // Four times the pixels of a laptop screen is as much as an old phone or laptop can fill
      sharp = Math.min(devicePixelRatio, 2, Math.sqrt(7e6 / (w * h)));
      canvas.width = Math.round(w * sharp);
      canvas.height = Math.round(h * sharp);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      data = new Float32Array(cols * rows * EACH);
      for (let i = 0; i < data.length; i += EACH) data[i + 1] = data[i + 2] = -9;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
      low = 0;
      high = rows;
    },
    photo(image: ImageBitmap | HTMLImageElement) {
      const texture = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    },
    forget: (texture: WebGLTexture) => gl.deleteTexture(texture),
    draw(look: Look) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.016, 0.018, 0.021, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      if (high > low) {
        gl.bufferSubData(
          gl.ARRAY_BUFFER,
          low * cols * EACH * 4,
          data,
          low * cols * EACH,
          (high - low) * cols * EACH,
        );
        low = rows;
        high = 0;
      }
      gl.disable(gl.BLEND);
      gl.useProgram(tiles.p);
      gl.bindVertexArray(tileArray);
      gl.uniform1i(tiles.at('cols'), cols);
      gl.uniform1f(tiles.at('t'), t);
      gl.uniform1f(tiles.at('sharp'), sharp);
      gl.uniform1f(tiles.at('time'), look.time);
      gl.uniform2f(tiles.at('origin'), 0, look.top);
      gl.uniform2f(tiles.at('size'), width, height);
      gl.uniform3f(tiles.at('pointer'), ...look.pointer);
      for (const band of look.bands) {
        const from = Math.max(0, band.from, Math.floor(look.top / t) - 1);
        const to = Math.min(rows, band.to, Math.ceil((look.top + height) / t) + 1);
        if (to <= from) continue;
        gl.bindTexture(gl.TEXTURE_2D, band.photo ?? none);
        gl.uniform4fv(tiles.at('frame'), band.photo ? band.frame! : [0, 0, 0, 0]);
        gl.uniform2fv(tiles.at('crop'), band.crop ?? [1, 1]);
        gl.uniform1i(tiles.at('first'), from);
        gl.vertexAttribPointer(0, EACH, gl.FLOAT, false, 0, from * cols * EACH * 4);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (to - from) * cols);
      }
      if (look.ants.length) {
        gl.enable(gl.BLEND);
        gl.useProgram(ants.p);
        gl.bindVertexArray(antArray);
        gl.bindBuffer(gl.ARRAY_BUFFER, antBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(look.ants), gl.DYNAMIC_DRAW);
        gl.uniform1f(ants.at('t'), t);
        gl.uniform1f(ants.at('sharp'), sharp);
        gl.uniform2f(ants.at('origin'), 0, look.top);
        gl.uniform2f(ants.at('size'), width, height);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, look.ants.length / 5);
      }
    },
    // How long after a tile was turned there is still something to see
    after: Math.max(FLIP, GLOW),
  };
}
export type Wall = NonNullable<ReturnType<typeof createWall>>;
