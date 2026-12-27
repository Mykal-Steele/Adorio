import * as THREE from 'three';
import { drawings, FIELD } from './drawings';
import { Ring, springs } from './hang';
import type { Stop } from './stops';
import { strokesOf } from './stroke';
import { shadowVertex, shadowFragment, wallVertex, wallFragment } from './shaders';
import { STEP, Turn, Twist } from './turn';

// The trick: a point can sit anywhere on the line from the lamp to its place on the wall and
// still cast the same shadow. So each wire keeps to those lines but wanders back and forth along
// them, which looks like a mess from the side and like a drawing from the lamp.

const POINTS = 96;
const SIDES = 7;
// As in the photo of the box: mostly red and black, the rest here and there
const COLOURS = [
  '#e0242e',
  '#34373b',
  '#f2f0ea',
  '#e0242e',
  '#2467ee',
  '#34373b',
  '#1fa35c',
  '#e0242e',
  '#f7b718',
];
const PIN: [number, number, number] = [0.72, 0.7, 0.66];

export interface SceneEvents {
  // A hand is over this wire, or pressed it
  onStrand: (index: number | null, picked: boolean) => void;
  onPluck: (index: number, strength: number, pressed: boolean) => void;
  onLayout: () => void;
}

interface Layout {
  lamp: THREE.Vector3;
  heart: THREE.Vector3;
  // Middle of the lit part of the wall
  spot: THREE.Vector2;
  // Wall units per drawing unit
  size: number;
  pool: THREE.Vector2;
  // Where the light goes for the combed wires: x, y, width, height
  forComb: [number, number, number, number];
}

export interface CombRow {
  x: number;
  y: number;
  gap: number;
}

const clamp = THREE.MathUtils.clamp;
// Combed wires hang close to the wall, so each one stays by its own shadow
const COMB_NEAR = 0.978;
// How far the camera is from the wall
const FAR = 13;

function seeded(start: number) {
  let s = start;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class TangleScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  private layout!: Layout;
  private lampAt = new THREE.Vector3();
  private targets: Float32Array[] = [];
  private pos: Float32Array;
  private vel: Float32Array;
  private vertex: Float32Array;
  private normal: Float32Array;
  private geometry = new THREE.BufferGeometry();
  private key = new THREE.PointLight('#ffe2b8', 0, 0, 2);
  private bounce = new THREE.PointLight('#ffca8c', 0, 0, 2);
  private front = new THREE.PointLight('#fff1dc', 0, 0, 2);
  private shadowTarget: THREE.WebGLRenderTarget;
  private shadowScene = new THREE.Scene();
  private shadowBox = new THREE.Vector4();
  private wall: THREE.ShaderMaterial;
  private blank: THREE.DataTexture;
  private textures = new Map<string, THREE.Texture>();
  private wobble: [number, number, number][][];

  private turn = new Turn();
  private twist = new Twist();
  private ring: Ring;
  private lift = 0;
  private liftGoal = 0;
  private lit = 0;
  private slideOn = 0;
  private slideGoal = 0;
  private slideMove = 1;
  private mouse = new THREE.Vector2(9, 9);
  // Where the canvas is on the screen
  private box = { left: 0, top: 0, width: 1, height: 1 };
  private mousePx = { x: -1, y: -1 };
  private ray = new THREE.Raycaster();
  private picked = -1;
  private hovered = -1;
  private down = false;
  private last = 0;
  private running = 0;
  private waiting = 0;
  private off: (() => void)[] = [];
  private combIndex: number;
  private wires: number;
  private maxUses: number;
  private slowFrames = 0;
  private ratio = 1.5;

  constructor(
    private canvas: HTMLCanvasElement,
    private stops: Stop[],
    private uses: number[],
    private events: SceneEvents,
    private still: boolean,
  ) {
    this.wires = uses.length;
    this.ring = new Ring(this.wires);
    this.maxUses = Math.max(1, ...uses);
    this.combIndex = stops.findIndex((s) => s.drawing === 'comb');
    const total = this.wires * POINTS;
    this.pos = new Float32Array(total * 3);
    this.vel = new Float32Array(total * 3);
    this.vertex = new Float32Array(total * SIDES * 3);
    this.normal = new Float32Array(total * SIDES * 3);
    this.targets = stops.map(() => new Float32Array(total * 3));

    const rnd = seeded(41);
    this.wobble = Array.from({ length: this.wires }, () =>
      Array.from({ length: 4 }, () => [rnd() * 6.28, rnd() * 6.28, 0.5 + rnd()]),
    );

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.scene.background = new THREE.Color('#0c0b0a');

    this.buildWires();
    this.shadowTarget = new THREE.WebGLRenderTarget(1536, 1024, {
      samples: 4,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    const shadow = new THREE.Mesh(
      this.geometry,
      new THREE.ShaderMaterial({
        uniforms: { lamp: { value: this.lampAt }, box: { value: this.shadowBox } },
        side: THREE.DoubleSide,
        depthTest: false,
        vertexShader: shadowVertex,
        fragmentShader: shadowFragment,
      }),
    );
    shadow.frustumCulled = false;
    this.shadowScene.add(shadow);

    this.blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    this.blank.needsUpdate = true;
    this.wall = new THREE.ShaderMaterial({
      uniforms: {
        shadow: { value: this.shadowTarget.texture },
        box: { value: this.shadowBox },
        spot: { value: new THREE.Vector2() },
        pool: { value: new THREE.Vector2(4, 3) },
        lit: { value: 0 },
        sharp: { value: 0 },
        dim: { value: 0 },
        flood: { value: 0 },
        brow: { value: 3 },
        picA: { value: this.blank },
        picB: { value: this.blank },
        ratios: { value: new THREE.Vector2(1.6, 1.6) },
        show: { value: 0 },
        move: { value: 1 },
        frame: { value: new THREE.Vector4(0, 0, 4, 3) },
        glow: { value: new THREE.Vector3(0, 0, 0) },
      },
      vertexShader: wallVertex,
      fragmentShader: wallFragment,
    });
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(70, 50), this.wall));
    this.scene.add(
      this.key,
      this.bounce,
      this.front,
      new THREE.HemisphereLight('#ffe9cf', '#2a2018', 0.35),
    );

    this.resize();
    // Hangs bundled up out of the light, then drops in
    for (let i = 0; i < this.pos.length; i += 3) {
      const wire = Math.floor(i / 3 / POINTS);
      this.pos[i] = (wire - this.wires / 2) * 0.05 + Math.sin(i * 0.01) * 0.2;
      this.pos[i + 1] = 2.7 + ((i / 3) % POINTS) * 0.014;
      this.pos[i + 2] = Math.cos(i * 0.013) * 0.2;
    }
    this.listen();
    this.wake();
  }

  // ------------------------------------------------------------------ outside

  go(index: number, jump = false) {
    if (index === this.combIndex) this.twist.angle = 0;
    this.hover(-1);
    this.turn.go(index, jump || this.still);
    this.wake();
  }

  // Lifts the wires out of the light, so the wall is free for something else
  private raise(up: boolean) {
    this.liftGoal = up ? 1 : 0;
    if (this.still) this.lift = this.liftGoal;
  }

  private shown = () => this.wake();

  // Draws until nothing moves any more
  private wake() {
    if (this.running) return;
    this.last = performance.now();
    this.running = requestAnimationFrame(this.frame);
  }

  showSlide(src: string | null) {
    const u = this.wall.uniforms;
    this.slideWanted = src ?? '';
    this.wake();
    if (!src) {
      this.slideGoal = 0;
      this.raise(false);
      return;
    }
    const display = (t: THREE.Texture) => {
      const image = t.image as HTMLImageElement;
      if (this.slideOn < 0.05) {
        u.picA.value = u.picB.value = t;
        u.ratios.value.set(image.width / image.height, image.width / image.height);
        this.slideMove = 1;
      } else if (u.picB.value !== t) {
        u.picA.value = u.picB.value;
        u.ratios.value.x = u.ratios.value.y;
        u.picB.value = t;
        u.ratios.value.y = image.width / image.height;
        this.slideMove = 0;
      }
      this.slideGoal = 1;
      this.raise(true);
      this.wake();
    };
    const have = this.textures.get(src);
    if (have) return display(have);
    this.load(src, (t) => this.slideWanted === src && display(t));
  }

  // Has the photos of a stop there before anybody reads that far
  prepare(all: string[]) {
    for (const src of all) if (!this.textures.has(src)) this.load(src);
  }

  private load(src: string, then?: (t: THREE.Texture) => void) {
    new THREE.TextureLoader().load(src, (t) => {
      const have = this.textures.get(src);
      if (have) {
        t.dispose();
        return then?.(have);
      }
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      this.textures.set(src, t);
      this.renderer.initTexture(t);
      then?.(t);
    });
  }
  private slideWanted = '';

  pick(strand: number) {
    this.picked = strand;
    this.wake();
  }

  // Where each combed wire's shadow ends on screen, so its name can stand there
  combRows(): CombRow[] {
    const rows: CombRow[] = [];
    for (let i = 0; i < this.wires; i++) {
      const { x1, y, gap } = this.combLine(i);
      const a = this.toScreen(x1, y);
      const b = this.toScreen(x1, y - gap);
      rows.push({ x: a.x, y: a.y, gap: b.y - a.y });
    }
    return rows;
  }

  dispose() {
    cancelAnimationFrame(this.running);
    this.running = -1;
    this.off.forEach((f) => f());
    this.textures.forEach((t) => t.dispose());
    this.shadowTarget.dispose();
    this.geometry.dispose();
    this.renderer.dispose();
  }

  // ------------------------------------------------------------------ shapes

  private buildWires() {
    const total = this.wires * POINTS * SIDES;
    const colour = new Float32Array(total * 3);
    const index: number[] = [];
    const c = new THREE.Color();
    for (let w = 0; w < this.wires; w++) {
      c.set(COLOURS[w % COLOURS.length]);
      for (let i = 0; i < POINTS; i++) {
        const pin = i < 2 || i > POINTS - 3;
        for (let j = 0; j < SIDES; j++) {
          const v = (w * POINTS + i) * SIDES + j;
          colour.set(pin ? PIN : [c.r, c.g, c.b], v * 3);
          if (i < POINTS - 1) {
            const next = (w * POINTS + i) * SIDES + ((j + 1) % SIDES);
            index.push(v, v + SIDES, next, next, v + SIDES, next + SIDES);
          }
        }
      }
    }
    const live = (a: Float32Array) =>
      new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', live(this.vertex));
    this.geometry.setAttribute('normal', live(this.normal));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    this.geometry.setIndex(index);
    const mesh = new THREE.Mesh(
      this.geometry,
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.34,
        clearcoat: 0.5,
        clearcoatRoughness: 0.3,
      }),
    );
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  // Combed: one straight line per wire, longest at the top
  private combLine(i: number) {
    const height = 6.9;
    const gap = height / this.wires;
    const x0 = -3.7;
    return {
      x0,
      x1: x0 + 0.4 + (this.uses[i] / this.maxUses) * 4.6,
      y: height / 2 - 0.45 - gap / 2 - i * gap,
      gap,
    };
  }

  private bend() {
    const { lamp, heart, spot, size } = this.layout;
    const p = new THREE.Vector3();
    const base = (lamp.z - heart.z) / lamp.z;
    const put = (stop: number, wire: number, i: number, x: number, y: number, along: number) => {
      p.set(x, y, 0).sub(lamp).multiplyScalar(along).add(lamp).sub(heart);
      p.toArray(this.targets[stop], (wire * POINTS + i) * 3);
    };

    this.stops.forEach((stop, k) => {
      if (stop.drawing === 'comb') {
        for (let w = 0; w < this.wires; w++) {
          const line = this.combLine(w);
          for (let i = 0; i < POINTS; i++) {
            const t = i / (POINTS - 1);
            put(k, w, i, line.x0 + (line.x1 - line.x0) * t, line.y, COMB_NEAR);
          }
        }
        return;
      }
      const plan = drawings[stop.drawing].flatMap(strokesOf).map((s) => ({ ...s, wires: 1 }));
      // Spare wires go to the longest strokes, so every stroke is about as detailed as the next
      for (let spare = this.wires - plan.length; spare > 0; spare--) {
        plan.reduce((a, b) => (b.length / b.wires > a.length / a.wires ? b : a)).wires++;
      }
      let n = 0;
      for (const stroke of plan) {
        for (let part = 0; part < stroke.wires; part++, n++) {
          if (n >= this.wires) break;
          // Shuffled, so a wire doesn't stay in the same corner from one drawing to the next
          const wire = (n * 7 + k * 5) % this.wires;
          for (let i = 0; i < POINTS; i++) {
            const t = i / (POINTS - 1);
            const [x, y] = stroke.at((stroke.length * (part + t)) / stroke.wires);
            let wander = 0;
            this.wobble[wire].forEach(([a, b, f], o) => {
              wander += Math.sin(t * (2.2 + o * 2.1) * f + a + k * b) / (1 + o * 0.8);
            });
            put(
              k,
              wire,
              i,
              spot.x + (x - FIELD.midX) * size,
              spot.y - (y - FIELD.midY) * size,
              base + wander * 0.044,
            );
          }
        }
      }
    });
  }

  private resize = () => {
    const box = this.canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    this.box = { left: box.left, top: box.top, width: box.width, height: box.height };
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.ratio));
    this.renderer.setSize(box.width, box.height, false);
    // Always as much of the wall as the drawings need, whatever shape the window has
    const shape = box.width / box.height;
    const high = Math.max(7.95, 8.5 / shape);
    this.camera.aspect = shape;
    this.camera.fov = (Math.atan(high / 2 / FAR) * 360) / Math.PI;
    this.camera.position.set(0, 0, FAR);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    const lamp = new THREE.Vector3(-4.2, -4.6, 9);
    const spot = new THREE.Vector2(0.55, 1.15);
    this.layout = {
      lamp,
      // On the line from the lamp to the middle of the drawing
      heart: new THREE.Vector3(spot.x, spot.y, 0).sub(lamp).multiplyScalar(0.578).add(lamp),
      spot,
      size: 0.0305,
      pool: new THREE.Vector2(4.9, 4.1),
      forComb: [0.3, -0.4, 7.4, 6.6],
    };
    const { size, pool } = this.layout;
    const u = this.wall.uniforms;
    u.spot.value.copy(spot);
    u.pool.value.copy(pool);
    u.brow.value = 99;
    u.frame.value.set(0, 0, 7.7, 6.4);
    this.shadowBox.set(spot.x, spot.y, FIELD.midX * size * 2.3, 75 * size * 2.45);
    this.lampAt.copy(lamp);
    this.bend();
    this.events.onLayout();
    this.wake();
  };

  private toScreen(x: number, y: number) {
    const v = new THREE.Vector3(x, y, 0).project(this.camera);
    return { x: ((v.x + 1) / 2) * this.box.width, y: ((1 - v.y) / 2) * this.box.height };
  }

  private toWall() {
    this.ray.setFromCamera(this.mouse, this.camera);
    const { origin, direction } = this.ray.ray;
    const t = -origin.z / direction.z;
    return { x: origin.x + direction.x * t, y: origin.y + direction.y * t };
  }

  // ------------------------------------------------------------------ hands

  private listen() {
    const on = <K extends keyof WindowEventMap>(
      target: Window | HTMLElement,
      type: K,
      f: (e: WindowEventMap[K]) => void,
      options?: AddEventListenerOptions,
    ) => {
      target.addEventListener(type, f as EventListener, options);
      this.off.push(() => target.removeEventListener(type, f as EventListener));
    };
    const size = new ResizeObserver(this.resize);
    size.observe(this.canvas);
    this.off.push(() => size.disconnect());
    document.addEventListener('visibilitychange', this.shown);
    this.off.push(() => document.removeEventListener('visibilitychange', this.shown));
    on(this.canvas, 'pointerdown', (e) => {
      if (e.button) return;
      this.canvas.setPointerCapture(e.pointerId);
      this.look(e);
      if (this.combed) this.strum(this.mousePx.y, true);
      else if (!this.liftGoal) this.twist.grab(e.clientX);
      this.down = true;
    });
    on(this.canvas, 'pointermove', (e) => {
      const before = this.mousePx.y;
      this.look(e);
      if (this.combed) this.strum(before, false);
      else if (this.twist.held && !this.still) {
        this.twist.drag(e.clientX);
        this.wake();
      }
    });
    on(this.canvas, 'pointerup', () => this.release(true));
    on(this.canvas, 'pointercancel', () => this.release(false));
    on(this.canvas, 'pointerleave', () => !this.down && this.hover(-1));
  }

  // The wires hang side by side and can be played
  private get combed() {
    return this.turn.near === this.combIndex && this.liftGoal === 0;
  }

  private look(e: PointerEvent) {
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    this.box = { left, top, width, height };
    this.mousePx = { x: e.clientX - left, y: e.clientY - top };
    this.mouse.set((this.mousePx.x / width) * 2 - 1, 1 - (this.mousePx.y / height) * 2);
  }

  private release(pressed: boolean) {
    const { held, turned } = this.twist;
    this.down = false;
    this.twist.release();
    this.wake();
    if (this.combed) {
      if (pressed && this.hovered >= 0) this.events.onStrand(this.hovered, true);
    } else if (pressed && held && !turned) this.touch();
  }

  // A press on the tangle plucks the few wires under it
  private touch() {
    const { heart } = this.layout;
    const near = new Map<number, number>();
    const v = new THREE.Vector3();
    for (let n = 0; n < this.wires * POINTS; n++) {
      v.fromArray(this.pos, n * 3)
        .add(heart)
        .project(this.camera);
      const far = Math.hypot(
        ((v.x - this.mouse.x) / 2) * this.box.width,
        ((v.y - this.mouse.y) / 2) * this.box.height,
      );
      const wire = Math.floor(n / POINTS);
      if (far < 34 && far < (near.get(wire) ?? 99)) near.set(wire, far);
    }
    [...near]
      .sort((a, b) => a[1] - b[1])
      .slice(0, 3)
      .map(([wire]) => wire)
      .sort((a, b) => a - b)
      .forEach((wire, i) => setTimeout(() => this.pluck(wire, 0.8, undefined, true), i * 70));
  }

  private rowAt(y: number) {
    const first = this.combLine(0);
    const at = this.toScreen(first.x0, first.y);
    const gap = this.toScreen(first.x0, first.y - first.gap).y - at.y;
    const row = Math.round((y - at.y) / gap);
    return row >= 0 && row < this.wires ? row : -1;
  }

  private strum(before: number, pressed: boolean) {
    const at = this.toWall();
    const line = this.combLine(0);
    const row = at.x > line.x0 - 0.3 ? this.rowAt(this.mousePx.y) : -1;
    if (row !== this.hovered || pressed) {
      if (row >= 0) {
        const old = this.hovered < 0 ? row : this.hovered;
        const step = Math.sign(row - old) || 1;
        const speed = clamp(Math.abs(this.mousePx.y - before) / 24, 0.35, 1);
        // Every wire you cross rings, also when the mouse is faster than the screen
        for (let r = old + (old === row ? 0 : step), n = 0; n < 9; r += step, n++) {
          this.pluck(r, speed, at.x, pressed || this.down);
          if (r === row) break;
        }
      }
      this.hover(row);
    }
  }

  private hover(row: number) {
    if (row === this.hovered) return;
    this.hovered = row;
    this.wake();
    this.events.onStrand(row < 0 ? null : row, false);
  }

  pluck(row: number, strength = 0.8, wallX?: number, pressed = false) {
    if (row < 0 || row >= this.wires) return;
    this.events.onPluck(row, strength, pressed);
    if (this.still) return;
    const line = this.combLine(row);
    const mid = wallX === undefined ? 0.5 : (wallX - line.x0) / (line.x1 - line.x0);
    const centre = clamp(mid, 0.15, 0.85) * (POINTS - 1);
    for (let i = 1; i < POINTS - 1; i++) {
      const near = Math.max(0, 1 - Math.abs(i - centre) / (POINTS * 0.5));
      this.vel[(row * POINTS + i) * 3 + 1] -= near * near * 2.6 * strength;
    }
    this.ring.pluck(row);
    this.wake();
  }

  // ------------------------------------------------------------------ every frame

  private frame = (now: number) => {
    this.running = 0;
    if (document.hidden) return;
    const raw = (now - this.last) / 1000;
    // Real time even when frames are slow, up to a pause worth skipping
    const dt = Math.min(0.12, Math.max(0.004, raw));
    this.last = now;
    this.watchSpeed(raw);
    let busy = false;
    const ease = (from: number, to: number, speed: number) => {
      if (this.still || Math.abs(to - from) < 0.002) return to;
      busy = true;
      return from + (to - from) * (1 - Math.exp(-dt * speed));
    };

    this.lift = ease(this.lift, this.liftGoal, 8);
    this.lit = ease(this.lit, 1, 3.2);
    // The slide waits until the wires are out of the way
    this.slideOn = ease(this.slideOn, this.slideGoal * (this.lift > 0.72 ? 1 : 0), 7);
    if (this.slideMove < 1) busy = true;
    this.slideMove = Math.min(1, this.slideMove + dt / 0.55);
    this.twist.step(dt);

    // Springs blow up on long steps, so a slow frame is worked out in short ones
    const parts = Math.ceil(dt / 0.02);
    let most = 0;
    for (let n = 0; n < parts; n++) {
      this.turn.step(dt / parts);
      most = Math.max(most, this.moveWires(dt / parts));
    }
    this.shapeWires();
    this.light();

    const r = this.renderer;
    r.setRenderTarget(this.shadowTarget);
    r.setClearColor(0x000000, 1);
    r.clear();
    r.render(this.shadowScene, this.camera);
    r.setRenderTarget(null);
    r.render(this.scene, this.camera);

    // A few frames more, for whatever starts right after something else stops
    if (busy || most > 0.01 || !this.turn.still || !this.twist.still) this.waiting = 6;
    if (this.waiting-- > 0) this.running = requestAnimationFrame(this.frame);
  };

  // Sharpness gives way before smoothness does
  private watchSpeed(raw: number) {
    if (raw > 0.024 && raw < 0.2) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 0.25);
    if (this.slowFrames > 45 && this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio - 0.35);
      this.slowFrames = 0;
      this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.ratio));
      this.renderer.setSize(this.box.width, this.box.height, false);
    }
  }

  private moveWires(dt: number) {
    const { pos, vel, turn } = this;
    const { along: gone, way } = turn;
    const blend = THREE.MathUtils.smoothstep(gone, 0.28, 0.72);
    const a = this.targets[turn.from];
    const b = this.targets[turn.to];
    // Each drawing is turned by how far it still is from the lamp's view, then the two are mixed
    const by = this.twist.angle;
    const ca = Math.cos(way * gone * STEP + by) * (1 - blend);
    const sa = Math.sin(way * gone * STEP + by) * (1 - blend);
    const cb = Math.cos(way * (gone - 1) * STEP + by) * blend;
    const sb = Math.sin(way * (gone - 1) * STEP + by) * blend;
    const combed = 1 - clamp(turn.away(this.combIndex) * 3, 0, 1);
    this.ring.step(dt);
    const up = this.lift * this.lift * 7.5;
    let most = 0;

    let stiff = 400;
    let damp = 40;
    for (let i = 0; i < pos.length; i += 3) {
      const wire = Math.floor(i / 3 / POINTS);
      if (!this.still && i % (POINTS * 3) === 0)
        ({ stiff, damp } = springs(combed, this.ring.of(wire)));
      const x = a[i] * ca + a[i + 2] * sa + b[i] * cb + b[i + 2] * sb;
      const y = a[i + 1] + (b[i + 1] - a[i + 1]) * blend;
      const z = a[i + 2] * ca - a[i] * sa + b[i + 2] * cb - b[i] * sb;
      vel[i] += ((x - pos[i]) * stiff - vel[i] * damp) * dt;
      vel[i + 1] += ((y + up - pos[i + 1]) * stiff - vel[i + 1] * damp) * dt;
      vel[i + 2] += ((z - pos[i + 2]) * stiff - vel[i + 2] * damp) * dt;
      pos[i] += vel[i] * dt;
      pos[i + 1] += vel[i + 1] * dt;
      pos[i + 2] += vel[i + 2] * dt;
      most = Math.max(
        most,
        Math.abs(vel[i]) + Math.abs(vel[i + 1]) + Math.abs(vel[i + 2]),
        Math.abs(x - pos[i]) + Math.abs(y + up - pos[i + 1]) + Math.abs(z - pos[i + 2]),
      );
    }
    return most;
  }

  private shapeWires() {
    const { pos, vertex, normal } = this;
    const { heart } = this.layout;
    const along = new THREE.Vector3();
    const up = new THREE.Vector3();
    const side = new THREE.Vector3();
    const combed = this.turn.near === this.combIndex;
    for (let w = 0; w < this.wires; w++) {
      const chosen = combed && (w === this.picked || w === this.hovered);
      const thick = chosen ? 0.056 : combed ? 0.034 : 0.027;
      up.set(0.3, 1, 0.2);
      for (let i = 0; i < POINTS; i++) {
        const n = (w * POINTS + i) * 3;
        const p = i ? n - 3 : n;
        const q = i < POINTS - 1 ? n + 3 : n;
        along.set(pos[q] - pos[p], pos[q + 1] - pos[p + 1], pos[q + 2] - pos[p + 2]).normalize();
        side.crossVectors(along, up).normalize();
        up.crossVectors(side, along);
        const r = i < 2 || i > POINTS - 3 ? thick * 0.5 : thick;
        for (let j = 0; j < SIDES; j++) {
          const c = RING[j * 2];
          const s = RING[j * 2 + 1];
          const v = ((w * POINTS + i) * SIDES + j) * 3;
          const nx = side.x * c + up.x * s;
          const ny = side.y * c + up.y * s;
          const nz = side.z * c + up.z * s;
          normal[v] = nx;
          normal[v + 1] = ny;
          normal[v + 2] = nz;
          vertex[v] = pos[n] + heart.x + nx * r;
          vertex[v + 1] = pos[n + 1] + heart.y + ny * r;
          vertex[v + 2] = pos[n + 2] + heart.z + nz * r;
        }
      }
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
  }

  private light() {
    const { lamp, heart, spot, pool, forComb } = this.layout;
    const combed = clamp(1 - this.turn.away(this.combIndex) * 1.6, 0, 1);
    this.key.position.copy(lamp).lerp(heart, 0.35);
    this.key.intensity = 70 * this.lit;
    this.front.position.set(-3.5, -1, 9.5);
    this.front.intensity = 150 * this.lit;
    this.bounce.position.set(spot.x, spot.y, 0.8);
    this.bounce.intensity = (14 + combed * 40) * this.lit * (1 - this.slideOn * 0.4);
    const u = this.wall.uniforms;
    u.lit.value = this.lit;
    const rows = combed * (1 - this.slideOn);
    const mix = (plain: number, i: number) => plain + (forComb[i] - plain) * rows;
    u.spot.value.set(mix(spot.x, 0), mix(spot.y, 1));
    u.pool.value.set(mix(pool.x, 2), mix(pool.y, 3));
    u.flood.value = rows;
    u.show.value = this.slideOn;
    u.move.value = this.slideMove;
    u.sharp.value = Math.max(0, 1 - this.turn.away(this.turn.near) * 9);
  }
}

const RING = Array.from({ length: SIDES * 2 }, (_, i) => {
  const a = (Math.floor(i / 2) / SIDES) * Math.PI * 2;
  return i % 2 ? Math.sin(a) : Math.cos(a);
});
