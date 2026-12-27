// Flattens the wires onto the wall, seen from the lamp
export const shadowVertex = /* glsl */ `
  uniform vec3 lamp;
  uniform vec4 box;
  void main() {
    vec2 onWall = lamp.xy + (position.xy - lamp.xy) * (lamp.z / (lamp.z - position.z));
    gl_Position = vec4((onWall - box.xy) / box.zw, 0., 1.);
  }`;

export const shadowFragment = /* glsl */ `void main() { gl_FragColor = vec4(1.); }`;

export const wallVertex = /* glsl */ `
  varying vec2 at;
  void main() {
    at = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

export const wallFragment = /* glsl */ `
  varying vec2 at;
  uniform sampler2D shadow, picA, picB;
  uniform vec4 box, frame;
  uniform vec2 spot, pool, ratios;
  uniform float lit, sharp, dim, flood, brow, show, move;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
  }
  float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1) * .27 + noise(p * 4.7) * .15 + noise(p * 11.) * .08; }

  // Cast concrete: soft patches, a few air holes, the joints between the panels
  float concrete(vec2 p) {
    float grain = noise(p * 46.) * .035 + noise(p * vec2(3., 22.)) * .045;
    vec2 cell = floor(p * 2.3), inside = fract(p * 2.3) - .5;
    vec2 off = vec2(hash(cell), hash(cell + 7.)) * .7 - .35;
    float hole = step(.8, hash(cell + 3.)) * smoothstep(.055, .02, length((inside - off) * vec2(1., 1.25)) * (.8 + hash(cell + 5.)));
    float joint = smoothstep(.018, .0, abs(p.x + .85)) + smoothstep(.018, .0, abs(p.y + 2.72));
    return .74 + cloud(p * .8) * .34 + grain - hole * .3 - joint * .3;
  }

  // A slide in the projector. It slides sideways and comes back into focus.
  vec4 slide(sampler2D pic, float ratio, float shift, float blur) {
    vec2 size = vec2(min(frame.z, frame.w * ratio), 0.);
    size.y = size.x / ratio;
    vec2 uv = (at - frame.xy) / size + .5;
    uv.x -= shift * frame.z * 1.15 / size.x;
    vec2 soft = vec2(.006 + blur * .02) * vec2(1., ratio);
    vec2 edge = smoothstep(-soft, soft, uv) * smoothstep(-soft, soft, 1. - uv);
    vec3 c = texture2D(pic, uv, blur * 5.).rgb;
    // The projector has an edge, so a slide on its way out never crosses the words
    float gate = smoothstep(.5, .46, abs(at.x - frame.x) / frame.z);
    return vec4(c, edge.x * edge.y * gate);
  }

  void main() {
    vec2 q = (at - spot) / pool;
    float d = length(q);
    float beam = pow(smoothstep(1.02, .38, d), 1.35);
    // The wide light stops below the menu bar, whose words are light too
    beam *= 1. - min(1., flood * 1.6) * smoothstep(brow, brow + .55, at.y) * .92;
    float wall = concrete(at);
    vec3 warm = mix(vec3(1., .8, .52), vec3(.95, .48, .2), smoothstep(.15, 1.05, d));
    vec3 c = warm * wall * (beam * .8 * (1. - dim * .12) + .055 * exp(-d * .9)) * lit;

    vec3 photo = vec3(0.);
    if (show > .003) {
      float m = move * move * (3. - 2. * move);
      float blur = (1. - show) + sin(m * 3.1416) * .8;
      vec4 a = slide(picA, ratios.x, -m, blur), b = slide(picB, ratios.y, 1. - m, blur);
      vec3 light = a.rgb * a.a * step(m, .999) + b.rgb * b.a;
      photo = light * (.86 + wall * .14) * vec3(1., .98, .93);
    }

    vec2 uv = (at - box.xy) / box.zw * .5 + .5;
    float s = 0.;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * .785;
      s += textureLod(shadow, uv + vec2(cos(a), sin(a) * 1.5) * .0017, 1.).r;
    }
    s /= 8.;
    s *= step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
    c *= 1. - mix(s * .8, s, sharp) * .93;
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    // A photo keeps its own colours
    gl_FragColor.rgb = mix(gl_FragColor.rgb, photo + gl_FragColor.rgb * .05, show);
    #include <colorspace_fragment>
  }`;
