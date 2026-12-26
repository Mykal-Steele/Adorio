import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Cat } from './cat';
import type { Sky } from './hour';
import { paint, type G } from './labels';

export const texture = (canvas: HTMLCanvasElement) => {
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
};

export const drawn = (w: number, h: number, fn: (g: G) => void) => texture(paint(w, h, 1, fn));

export const standard = (color: string, more: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...more });

export function box(
  parent: THREE.Object3D,
  [w, h, d]: [number, number, number],
  material: THREE.Material | THREE.Material[],
  [x, y, z]: [number, number, number],
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

// The red stool is the cat's. The blue one is yours.
const CAT_STOOL = new THREE.Vector3(3, 0, 0.1);
export const SEAT = new THREE.Vector3(4.05, 0, 1.5);

const vertexShader = `
uniform mat4 textureMatrix;
varying vec4 vP;
varying vec3 vW;
void main() {
  vP = textureMatrix * vec4(position, 1.);
  vW = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

// Asphalt with puddles. Dry parts blur the reflection, wet parts keep it and carry the rings
// of falling drops.
const fragmentShader = `
uniform sampler2D tDiffuse;
uniform float uT;
uniform float uLamp;
uniform vec3 uSky;
varying vec4 vP;
varying vec3 vW;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec2 p = vW.xz;
  float f = n(p * .75 + 3.) * .62 + n(p * 2.1) * .28 + n(p * 6.) * .1;
  float wet = smoothstep(.42, .56, f);
  vec2 g = vec2(n(p * 34.) - .5, n(p * 34. + 9.) - .5);
  vec2 q = p * 2.6, c = floor(q);
  float r0 = h(c), a = fract(uT * .55 + r0 * 7.);
  vec2 o = q - c - .25 - .5 * vec2(h(c + 3.), h(c + 5.));
  float d = length(o);
  vec2 ring = normalize(o + 1e-4) * sin((d - a * .45) * 52.) * smoothstep(.07, 0., abs(d - a * .45))
    * (1. - a) * step(.45, h(c + floor(uT * .55 + r0 * 7.)));
  vec2 uv = vP.xy / vP.w + mix(g * .03, g * .0022 + ring * .006, wet);
  float blur = mix(.07, .012, wet);
  vec3 s = vec3(0.);
  for (int i = 0; i < 7; i++) {
    float k = float(i) / 6. - .35;
    s += texture2D(tDiffuse, uv + vec2((h(gl_FragCoord.xy + float(i)) - .5) * blur * .3, k * blur)).rgb;
  }
  s = min(s / 7., vec3(1.6));
  float side = max(abs(p.x + .4) - 1.1, 0.);
  float spill = exp(-side * side * .5) * exp(-max(p.y - .75, 0.) * .62) * step(-.9, p.y);
  float under = smoothstep(0., .35, max(abs(p.x) - 1.95, abs(p.y) - .75));
  float grain = .6 + n(p * 60.) * .9;
  vec3 col = vec3(.013, .014, .016) * grain + uSky * grain * mix(.2, .1, wet);
  col += vec3(.62, .74, .8) * spill * (.05 + .05 * n(p * 46.)) * (1. - wet * .6);
  col += vec3(1., .55, .22) * uLamp * exp(-length(p - vec2(4.4, 1.2)) * .55) * .05 * (1. - wet * .5);
  col += s * mix(.16, .62, wet);
  col *= mix(.12, 1., under);
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const rainVertex = `
attribute float end;
uniform float uT;
uniform float uDay;
varying float a;
void main() {
  vec3 p = position;
  p.y = mod(p.y - uT * 7.5, 9.) + end * .3;
  p.x += end * .012;
  float lit = exp(-length(p.xy - vec2(-.4, 3.)) * .35);
  a = (1. - end * .8) * (.09 + .2 * lit + .16 * uDay);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;

export class Street {
  private readonly time = { value: 0 };
  private readonly floor: Reflector;
  private readonly hemisphere = new THREE.HemisphereLight();
  private readonly lamp = new THREE.SpotLight('#ff9d4a', 160, 22, 0.7, 0.9, 1.7);
  private readonly bulb: THREE.MeshBasicMaterial;
  private readonly halo: THREE.MeshBasicMaterial;
  private readonly passing = new THREE.SpotLight('#ffe9c8', 0, 40, 0.42, 0.8, 1.1);
  private readonly rainDay = { value: 0 };
  readonly seat: THREE.Group;
  readonly cat = new Cat();
  private nextPass = 9;
  private passT = -1;
  onPass: () => void = () => {};
  readonly hits: THREE.Object3D[] = [];
  private readonly leaves = new THREE.Group();
  private dial!: THREE.Mesh;
  private sway = { a: 0, v: 0 };
  private dialV = 0;
  private paint!: THREE.MeshStandardMaterial;
  private flicker = 0;
  private glowing = 1;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly still: boolean,
    phone: boolean,
  ) {
    scene.add(this.hemisphere);
    this.wall();
    this.halo = this.glow();
    this.cables();
    this.bulb = this.lampHead();
    this.stool('#b3261b', CAT_STOOL, -0.28);
    this.seat = this.stool('#1f5fae', SEAT, -0.25);
    this.cat.position.copy(CAT_STOOL);
    this.cat.rotation.y = -0.12;
    scene.add(this.cat);
    this.corner();
    this.lamp.position.set(6.5, 8, 3.2);
    this.lamp.target.position.set(2, 1.2, -0.6);
    this.passing.position.set(-14, 1.1, 13);
    this.passing.target.position.set(-10, 1.4, -1);
    scene.add(this.lamp, this.lamp.target, this.passing, this.passing.target);
    this.floor = this.ground(phone);
    if (!still) this.rain(phone ? 260 : 460);
  }

  private wall() {
    const map = drawn(2048, 1024, (g) => {
      const w = 2048;
      const h = 1024;
      g.fillStyle = '#63666a';
      g.fillRect(0, 0, w, h);
      // The shutter of a closed shop
      for (let y = 0; y < 900; y += 26) {
        const slat = g.createLinearGradient(0, y, 0, y + 26);
        slat.addColorStop(0, '#7c8185');
        slat.addColorStop(0.6, '#565b5f');
        slat.addColorStop(1, '#292c2f');
        g.fillStyle = slat;
        g.fillRect(90, y, 1130, 26);
      }
      // Rust running down from the slats
      for (let i = 0; i < 46; i++) {
        const x = 100 + ((i * 271) % 1100);
        const y = 60 + ((i * 163) % 760);
        const long = 30 + ((i * 47) % 130);
        const run = g.createLinearGradient(0, y, 0, y + long);
        run.addColorStop(0, 'rgba(120,62,28,.5)');
        run.addColorStop(1, 'rgba(120,62,28,0)');
        g.fillStyle = run;
        g.fillRect(x, y, 3 + (i % 4) * 2, long);
      }
      g.fillStyle = '#2d3033';
      g.fillRect(70, 0, 24, h);
      g.fillRect(1216, 0, 24, h);
      g.fillRect(70, 896, 1170, 14);
      // Pale green tiles, a few of them replaced with ones that don't match
      for (let y = 0; y < h; y += 64)
        for (let x = 1240; x < w; x += 64) {
          const k = (x * 7 + y * 13) % 17;
          const odd = (x * 31 + y * 17) % 23 === 0;
          g.fillStyle = odd
            ? `rgb(${128 + k},${118 + k},${96 + k})`
            : `rgb(${84 + k},${98 + k},${92 + k})`;
          g.fillRect(x + 2, y + 2, 60, 60);
          g.fillStyle = 'rgba(255,255,255,.06)';
          g.fillRect(x + 4, y + 4, 56, 7);
        }
      const damp = g.createLinearGradient(0, 640, 0, h);
      damp.addColorStop(0, 'rgba(10,11,12,0)');
      damp.addColorStop(1, 'rgba(10,11,12,.75)');
      g.fillStyle = damp;
      g.fillRect(0, 0, w, h);
    });
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 9),
      (this.paint = standard('#8d9195', { map, roughness: 0.8 })),
    );
    wall.position.set(0, 4.5, -1.05);
    this.scene.add(wall);
    const beyond = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 9),
      standard('#4c5052', { roughness: 0.9 }),
    );
    beyond.position.set(0, 4.5, -1.1);
    this.scene.add(beyond);
  }

  // Light from the machine's back edges on the wet air behind it
  private glow() {
    const map = drawn(256, 256, (g) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 256, 256);
      const r = g.createRadialGradient(128, 118, 20, 128, 118, 126);
      r.addColorStop(0, 'rgba(200,220,225,.6)');
      r.addColorStop(0.5, 'rgba(150,175,185,.17)');
      r.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 256);
    });
    const material = new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      map,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(11, 10), material);
    mesh.position.set(0, 3, -1);
    this.scene.add(mesh);
    return material;
  }

  private cables() {
    const black = standard('#0c0d0f', { roughness: 0.8 });
    const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.16, 11, 14),
      standard('#6d6f70', { roughness: 0.9 }),
    );
    pole.position.set(4.1, 5.5, -0.45);
    this.scene.add(pole);
    for (let i = 0; i < 15; i++) {
      const y = 5.95 + (i % 5) * 0.2 + i * 0.02;
      const sag = 0.25 + ((i * 37) % 11) / 14;
      const points: THREE.Vector3[] = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        points.push(
          at(
            -10 + 14.1 * t,
            y - Math.sin(Math.PI * Math.pow(t, 0.8)) * sag - (1 - t) * 0.2,
            -0.6 + (i % 3) * 0.12,
          ),
        );
      }
      points.push(at(6.5, y + 0.1 - sag * 0.5, -0.5), at(10, y + 0.3, -0.5));
      const curve = new THREE.CatmullRomCurve3(points);
      this.scene.add(
        new THREE.Mesh(new THREE.TubeGeometry(curve, 50, 0.012 + (i % 3) * 0.008, 5), black),
      );
    }
    for (let i = 0; i < 4; i++) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.26 + i * 0.035, 0.016, 6, 30), black);
      loop.position.set(4 + i * 0.02, 5.9 - i * 0.05, -0.26 + i * 0.02);
      loop.rotation.set(0.1 * i, 0.2, i);
      this.scene.add(loop);
    }
    // The one that feeds the machine
    const feed = new THREE.CatmullRomCurve3([
      at(4.05, 5.6, -0.3),
      at(3.2, 5.05, -0.62),
      at(2.4, 4.9, -0.7),
      at(1.9, 5.06, -0.5),
    ]);
    this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(feed, 30, 0.02, 6), black));
  }

  // The street lamp on the same pole
  private lampHead() {
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8),
      standard('#5d5f60', { roughness: 0.7 }),
    );
    arm.position.set(4.6, 7.15, 0.1);
    arm.rotation.set(0.7, 0, -1.1);
    this.scene.add(arm);
    const material = new THREE.MeshBasicMaterial();
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), material);
    bulb.position.set(5.2, 7.35, 0.5);
    this.scene.add(bulb);
    return material;
  }

  private stool(color: string, at: THREE.Vector3, turned: number) {
    const stool = new THREE.Group();
    const red = standard(color, { roughness: 0.38 });
    box(stool, [0.62, 0.06, 0.62], red, [0, 1, 0]).castShadow = true;
    const hole = new THREE.Mesh(
      new THREE.CircleGeometry(0.07, 20),
      new THREE.MeshBasicMaterial({ color: '#0c0606' }),
    );
    hole.rotation.x = -Math.PI / 2;
    hole.position.y = 1.032;
    stool.add(hole);
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const leg = box(stool, [0.1, 1, 0.1], red, [x * 0.29, 0.5, z * 0.29]);
      leg.rotation.set(-z * 0.07, 0, x * 0.07);
    }
    box(stool, [0.58, 0.05, 0.05], red, [0, 0.56, 0.31]);
    box(stool, [0.05, 0.05, 0.58], red, [-0.31, 0.56, 0]);
    box(stool, [0.05, 0.05, 0.58], red, [0.31, 0.56, 0]);
    stool.position.copy(at);
    stool.rotation.y = turned;
    this.scene.add(stool);
    return stool;
  }

  // What gathers in a corner like this one: an electricity meter and a plant in a paint bucket
  private corner() {
    const grey = standard('#8b8f90', { roughness: 0.6, metalness: 0.2 });
    box(this.scene, [0.5, 0.66, 0.2], grey, [2.85, 3.5, -0.92]);
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.12, 24),
      standard('#c3ccd0', { roughness: 0.12, metalness: 0.1 }),
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.set(2.85, 3.6, -0.78);
    // The disc behind the glass that turns while power is being used
    const mark = box(dial, [0.02, 0.004, 0.13], standard('#c22b1b'), [0, 0.062, 0.08]);
    mark.castShadow = false;
    this.dial = dial;
    this.scene.add(dial);
    this.hits.push(this.touch([0.55, 0.75, 0.35], [2.85, 3.5, -0.85], { meter: true }));
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8), grey);
    pipe.position.set(2.85, 5.4, -0.94);
    this.scene.add(pipe);

    const bucket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.33, 0.27, 0.56, 24),
      standard('#d8d5c9', { roughness: 0.6 }),
    );
    bucket.position.set(-2.75, 0.28, -0.45);
    this.scene.add(bucket);
    const leaf = new THREE.PlaneGeometry(0.17, 1, 3, 10);
    const points = leaf.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < points.count; i++) {
      const up = points.getY(i) + 0.5;
      const width = Math.pow(Math.sin(Math.PI * Math.min(1, up * 0.9 + 0.06)), 0.8);
      points.setXYZ(i, points.getX(i) * width, up, up * up * 0.42 + Math.abs(points.getX(i)) * 0.5);
    }
    leaf.computeVertexNormals();
    const green = standard('#2f6b3a', { roughness: 0.42, side: THREE.DoubleSide });
    for (let i = 0; i < 15; i++) {
      const blade = new THREE.Mesh(leaf, green);
      blade.position.set(0, 0, 0);
      blade.rotation.set(0.1 + ((i * 7) % 5) * 0.1, i * 2.4, 0, 'YXZ');
      blade.scale.setScalar(0.75 + ((i * 3) % 5) * 0.13);
      this.leaves.add(blade);
    }
    this.leaves.position.set(-2.75, 0.5, -0.45);
    this.scene.add(this.leaves);
    this.hits.push(this.touch([1, 1.5, 0.9], [-2.75, 0.75, -0.45], { plant: true }));
  }

  // An invisible block that feels the pointer
  private touch(size: [number, number, number], at: [number, number, number], data: object) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial());
    block.visible = false;
    block.position.set(...at);
    block.userData = data;
    this.scene.add(block);
    return block;
  }

  brush() {
    this.sway.v += 3.2;
  }

  // The meter jumps and the street lamp feels it
  surge() {
    this.dialV = 26;
    this.flicker = 1;
  }

  private ground(phone: boolean) {
    const size = phone ? 512 : 768;
    const floor = new Reflector(new THREE.PlaneGeometry(46, 14), {
      textureWidth: size,
      textureHeight: size,
      multisample: 0,
      shader: {
        name: 'wet',
        vertexShader,
        fragmentShader,
        uniforms: {
          color: { value: null },
          tDiffuse: { value: null },
          textureMatrix: { value: null },
          uT: { value: 0 },
          uLamp: { value: 1 },
          uSky: { value: new THREE.Color(0, 0, 0) },
        },
      },
    });
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 4);
    this.scene.add(floor);
    return floor;
  }

  private rain(count: number) {
    const points = new Float32Array(count * 6);
    const ends = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 13;
      const y = Math.random() * 9;
      const z = -0.8 + Math.random() * 5;
      points.set([x, y, z, x, y, z], i * 6);
      ends[i * 2 + 1] = 1;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
    geometry.setAttribute('end', new THREE.BufferAttribute(ends, 1));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT: this.time, uDay: this.rainDay },
      vertexShader: rainVertex,
      fragmentShader: 'varying float a; void main() { gl_FragColor = vec4(.8, .88, .92, a); }',
    });
    const rain = new THREE.LineSegments(geometry, material);
    rain.frustumCulled = false;
    this.scene.add(rain);
  }

  // The picture in the wet floor is drawn with its own set of shaders. Runs draw as if for it.
  asReflection(renderer: THREE.WebGLRenderer, draw: () => void) {
    renderer.setRenderTarget(this.floor.getRenderTarget());
    draw();
    renderer.setRenderTarget(null);
  }

  setSky(sky: Sky) {
    this.hemisphere.color.setRGB(...sky.above);
    this.hemisphere.groundColor.setRGB(...sky.below);
    this.hemisphere.intensity = sky.strength;
    this.glowing = sky.lamp;
    this.lamp.intensity = 160 * sky.lamp;
    this.bulb.color.setRGB(0.25 + 1.5 * sky.lamp, 0.24 + 0.86 * sky.lamp, 0.22 + 0.33 * sky.lamp);
    this.halo.opacity = 1 - sky.day * 0.85;
    // The old paint swallows light. In the day enough comes back for it to look like day.
    this.paint.color.set('#8d9195').multiplyScalar(1 + sky.day * 2.6);
    this.rainDay.value = sky.day;
    (this.scene.background as THREE.Color).setRGB(...sky.air);
    const uniforms = (this.floor.material as THREE.ShaderMaterial).uniforms;
    uniforms.uLamp.value = sky.lamp;
    (uniforms.uSky.value as THREE.Color)
      .setRGB(...sky.above)
      .multiplyScalar(sky.strength * 0.5 * sky.day);
  }

  // A headlight goes by now and then, somewhere behind you
  tick(now: number, dt: number) {
    if (this.still) return;
    this.time.value = now;
    this.sway.v += (-this.sway.a * 60 - this.sway.v * 3.4) * dt;
    this.sway.a += this.sway.v * dt;
    this.leaves.rotation.set(this.sway.a * 0.3, this.sway.a * 0.5, this.sway.a);
    this.dialV += (0.5 - this.dialV) * (1 - Math.exp(-1.4 * dt));
    this.dial.rotation.y += this.dialV * dt;
    if (this.flicker > 0) {
      // One soft dip, not a strobe
      this.flicker = Math.max(0, this.flicker - dt / 0.9);
      this.lamp.intensity = 160 * this.glowing * (1 - 0.75 * Math.sin(Math.PI * this.flicker));
    }
    (this.floor.material as THREE.ShaderMaterial).uniforms.uT.value = now;
    if (this.passT < 0) {
      if (now < this.nextPass) return;
      this.passT = 0;
      this.onPass();
    }
    this.passT += dt / 3.2;
    const t = this.passT;
    if (t >= 1) {
      this.passT = -1;
      this.nextPass = now + 24 + Math.random() * 22;
      this.passing.intensity = 0;
      return;
    }
    const x = -13 + 26 * t;
    this.passing.position.x = x;
    this.passing.target.position.x = x + 5 - 3 * t;
    this.passing.intensity =
      130 * Math.sin(Math.PI * t) * Math.min(1, this.bulb.color.r) * (1 - this.rainDay.value);
  }
}
