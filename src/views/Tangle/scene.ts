import * as THREE from 'three';
import { drawings, FIELD } from './drawings';
import type { Stop } from './stops';
import { strokesOf } from './stroke';
import { shadowVertex, shadowFragment, wallVertex, wallFragment } from './shaders';

// The trick: a point can sit anywhere on the line from the lamp to its place on the wall and
// still cast the same shadow. So each wire keeps to those lines but wanders back and forth along
// them, which looks like a mess from the side and like a drawing from the lamp.

const POINTS = 96;
const SIDES = 7;
// How far you turn the tangle to get from one drawing to the next
const STEP = 1.95;
const UP = new THREE.Vector3(0, 1, 0);
const COLOURS = [
  '#e0242e',
  '#f2f0ea',
  '#2467ee',
  '#f7b718',
  '#1fa35c',
  '#f07a1f',
  '#34373b',
  '#8f4fc0',
  '#96532f',
];
const PIN: [number, number, number] = [0.72, 0.7, 0.66];

export interface SceneEvents {
  onStop: (index: number) => void;
  onTap: () => void;
  onStrand: (index: number | null, picked: boolean) => void;
  onPluck: (index: number, strength: number) => void;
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
  // Where the light goes when the wall carries words: x, y, width, height
  forMenu: [number, number, number, number];
  forComb: [number, number, number, number];
}

export interface CombRow {
  x: number;
  y: number;
  gap: number;
}

const clamp = THREE.MathUtils.clamp;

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
  private lampShift = new THREE.Vector2();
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

  private angle = 0;
  private spin = 0;
  private goal = 0;
  private current = -1;
  private lift = 0;
  private liftGoal = 0;
  private lit = 0;
  private dim = 0;
  private dimGoal = 0;
  private slide = 0;
  private slideOn = 0;
  private slideGoal = 0;
  private slideMove = 1;
  private drag: { x: number; x0: number; t: number; moved: number; from: number } | null = null;
  private mouse = new THREE.Vector2(9, 9);
  private mousePx = { x: -1, y: -1 };
  private ray = new THREE.Raycaster();
  private wheel = 0;
  private wheelAt = 0;
  private wheelLock = 0;
  private picked = -1;
  private hovered = -1;
  // On a phone a picked wire hangs alone, the others leave the light
  private solo = 0;
  private soloWire = 0;
  private started = 0;
  private last = 0;
  private hint = 0;
  private off: (() => void)[] = [];
  private combIndex: number;
  private wires: number;
  private maxUses: number;
  private slowFrames = 0;
  private ratio = 1.75;

  constructor(
    private canvas: HTMLCanvasElement,
    private stops: Stop[],
    private uses: number[],
    private events: SceneEvents,
    private still: boolean,
  ) {
    this.wires = uses.length;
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
    this.started = this.last = performance.now();
    this.renderer.setAnimationLoop(this.frame);
  }

  // ------------------------------------------------------------------ outside

  go(index: number, jump = false) {
    this.goal = clamp(index, 0, this.stops.length - 1);
    if (jump || this.still) {
      this.angle = this.goal * STEP;
      this.spin = 0;
    }
  }

  get index() {
    return this.goal;
  }

  // Lifts the wires out of the light, so the wall is free for something else
  raise(up: boolean) {
    this.liftGoal = up ? 1 : 0;
  }

  setDim(on: boolean) {
    this.dimGoal = on ? 1 : 0;
  }

  showSlide(src: string | null) {
    const u = this.wall.uniforms;
    if (!src) {
      this.slideGoal = 0;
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
    };
    this.slideWanted = src;
    const have = this.textures.get(src);
    if (have) return display(have);
    new THREE.TextureLoader().load(src, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      this.textures.set(src, t);
      if (this.slideWanted === src) display(t);
    });
  }
  private slideWanted = '';

  pick(strand: number) {
    this.picked = strand;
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
    this.renderer.setAnimationLoop(null);
    this.off.forEach((f) => f());
    this.textures.forEach((t) => t.dispose());
    this.shadowTarget.dispose();
    this.geometry.dispose();
    this.renderer.dispose();
  }

  // ------------------------------------------------------------------ shapes

  private get tall() {
    return innerWidth / innerHeight < 0.95;
  }

  // Combed wires hang close to the wall, so each one stays by its own shadow
  private get combNear() {
    return this.tall ? 0.985 : 0.962;
  }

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
    const { spot, size } = this.layout;
    const height = this.tall ? 6.05 : 5.9;
    const gap = height / this.wires;
    const top = spot.y + (this.tall ? -1.05 : 0) + height / 2 - gap / 2;
    const x0 = this.tall ? -2.05 : spot.x - 118 * size;
    const reach = this.tall ? 1.95 : 3.6;
    return {
      x0,
      x1: x0 + 0.35 + (this.uses[i] / this.maxUses) * reach,
      y: top - i * gap,
      gap,
    };
  }

  private bend() {
    const { lamp, heart, spot, size } = this.layout;
    const p = new THREE.Vector3();
    const base = (lamp.z - heart.z) / lamp.z;
    const put = (stop: number, wire: number, i: number, x: number, y: number, along: number) => {
      p.set(x, y, 0)
        .sub(lamp)
        .multiplyScalar(along)
        .add(lamp)
        .sub(heart)
        .applyAxisAngle(UP, -stop * STEP);
      p.toArray(this.targets[stop], (wire * POINTS + i) * 3);
    };

    this.stops.forEach((stop, k) => {
      if (stop.drawing === 'comb') {
        for (let w = 0; w < this.wires; w++) {
          const line = this.combLine(w);
          for (let i = 0; i < POINTS; i++) {
            const t = i / (POINTS - 1);
            put(k, w, i, line.x0 + (line.x1 - line.x0) * t, line.y, this.combNear);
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
              wander += Math.sin(t * (2.2 + o * 2.6) * f + a + k * b) / (1 + o * 0.8);
            });
            put(
              k,
              wire,
              i,
              spot.x + (x - FIELD.midX) * size,
              spot.y - (y - FIELD.midY) * size,
              base + wander * (this.tall ? 0.042 : 0.06),
            );
          }
        }
      }
    });
  }

  private resize = () => {
    const w = innerWidth;
    const h = innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.ratio));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    if (this.tall) {
      const wide = clamp(w / h / 0.462, 0.8, 1.6);
      this.camera.position.set(0, 0, 15);
      this.camera.fov = 38;
      this.layout = {
        lamp: new THREE.Vector3(-3.7, -3.5, 9),
        heart: new THREE.Vector3(-1.4, -0.35, 4),
        spot: new THREE.Vector2(0, 2.15),
        size: 0.0178 * wide,
        pool: new THREE.Vector2(3.3 * wide, 2.5),
        forMenu: [0, -0.35, 4.6 * wide, 7],
        forComb: [0, 1.1, 3.9 * wide, 4.9],
      };
    } else {
      // Narrow windows get a smaller drawing, so it never leaves the wall on the right
      const wide = clamp(w / h / 1.72, 0.62, 1);
      this.camera.position.set(0, 0, 13);
      this.camera.fov = 34;
      this.layout = {
        lamp: new THREE.Vector3(-8.6, 1.9, 9),
        heart: new THREE.Vector3(-2.75 * wide, 0.85, 3.7),
        spot: new THREE.Vector2(2.2 * wide, 0.05),
        size: 0.0325 * wide,
        pool: new THREE.Vector2(5.6 * wide, 3.95),
        forMenu: [2.2 * wide, 0.05, 8.4 * wide, 6.4],
        forComb: [2.2 * wide, 0.05, 6.8 * wide, 5],
      };
    }
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    const { spot, size, pool } = this.layout;
    const u = this.wall.uniforms;
    u.spot.value.copy(spot);
    u.pool.value.copy(pool);
    u.brow.value = this.tall ? 4.2 : 3;
    if (this.tall) u.frame.value.set(0, 2.3, 4.3, 3.1);
    else u.frame.value.set(spot.x + 0.1, 0.05, 230 * size, 5.5);
    this.shadowBox.set(spot.x, spot.y, FIELD.midX * size * 2.3, 75 * size * 2.45);
    if (this.tall) this.shadowBox.w = 4.2;
    this.lampAt.copy(this.layout.lamp);
    this.bend();
    this.events.onLayout();
  };

  private toScreen(x: number, y: number) {
    const v = new THREE.Vector3(x, y, 0).project(this.camera);
    return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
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
    on(window, 'resize', this.resize);
    on(this.canvas, 'pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      this.drag = { x: e.clientX, x0: e.clientX, t: e.timeStamp, moved: 0, from: this.goal };
      this.move(e, e.pointerType === 'mouse');
    });
    on(this.canvas, 'pointermove', (e) => this.move(e, false));
    on(this.canvas, 'pointerup', (e) => this.release(e));
    on(this.canvas, 'pointercancel', (e) => this.release(e));
    on(this.canvas, 'pointerleave', () => {
      this.mouse.set(9, 9);
      this.hover(-1);
    });
  }

  private move(e: PointerEvent, first: boolean) {
    const before = this.mousePx.y;
    this.mousePx = { x: e.clientX, y: e.clientY };
    this.mouse.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    if (this.current === this.combIndex && this.liftGoal === 0) this.strum(before, first);
    const d = this.drag;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dt = Math.max(4, e.timeStamp - d.t);
    d.x = e.clientX;
    d.t = e.timeStamp;
    d.moved += Math.abs(dx);
    if (this.liftGoal > 0) return;
    const perPixel = STEP / Math.min(420, innerWidth * 0.62);
    this.angle -= dx * perPixel;
    this.spin = this.spin * 0.5 - ((dx * perPixel) / dt) * 500;
  }

  private release(e: PointerEvent) {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    if (e.pointerType !== 'mouse') this.mouse.set(9, 9);
    if (d.moved < 7) {
      if (this.current === this.combIndex) {
        const row = this.rowAt(e.clientY);
        if (row >= 0) this.events.onStrand(row, true);
      } else this.events.onTap();
      return;
    }
    if (this.liftGoal > 0) return;
    const far = e.clientX - d.x0;
    let to = clamp(Math.round((this.angle + this.spin * 0.22) / STEP), d.from - 1, d.from + 1);
    if (to === d.from && Math.abs(far) > 60) to = d.from - Math.sign(far);
    this.go(to);
  }

  // Called for wheel events that nothing on the page wanted to scroll with
  roll(delta: number) {
    const now = performance.now();
    if (now - this.wheelAt > 180) this.wheel = 0;
    this.wheelAt = now;
    this.wheel += delta;
    if (Math.abs(this.wheel) < 60) return;
    if (now > this.wheelLock) {
      this.go(this.goal + Math.sign(this.wheel));
      this.wheelLock = now + 520;
    }
    this.wheel = 0;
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
          this.pluck(r, speed, at.x);
          if (r === row) break;
        }
      }
      this.hover(row);
    }
  }

  private hover(row: number) {
    if (row === this.hovered) return;
    this.hovered = row;
    this.events.onStrand(row < 0 ? null : row, false);
  }

  pluck(row: number, strength = 0.8, wallX?: number) {
    if (row < 0 || row >= this.wires || this.still) return;
    const line = this.combLine(row);
    const mid = wallX === undefined ? 0.5 : (wallX - line.x0) / (line.x1 - line.x0);
    const centre = clamp(mid, 0.15, 0.85) * (POINTS - 1);
    for (let i = 1; i < POINTS - 1; i++) {
      const near = Math.max(0, 1 - Math.abs(i - centre) / (POINTS * 0.5));
      this.vel[(row * POINTS + i) * 3 + 1] -= near * near * 2.6 * strength;
    }
    this.events.onPluck(row, strength);
  }

  // ------------------------------------------------------------------ every frame

  private frame = (now: number) => {
    const raw = (now - this.last) / 1000 || 0.016;
    // Real time even when frames are slow, up to a pause worth skipping
    const dt = Math.min(0.12, raw);
    this.last = now;
    if (document.hidden) return;
    this.watchSpeed(raw);
    const time = (now - this.started) / 1000;
    const ease = (from: number, to: number, speed: number) =>
      this.still ? to : from + (to - from) * (1 - Math.exp(-dt * speed));

    this.lift = ease(this.lift, this.liftGoal, 5);
    this.lit = ease(this.lit, time > 0.1 ? 1 : 0, 3.2);
    this.dim = ease(this.dim, this.dimGoal, 6);
    const alone = this.tall && this.picked >= 0 && this.goal === this.combIndex;
    if (alone) this.soloWire = this.picked;
    this.solo = ease(this.solo, alone ? 1 : 0, 6);
    // The slide waits until the wires are out of the way
    this.slideOn = ease(this.slideOn, this.slideGoal * (this.lift > 0.72 ? 1 : 0), 7);
    this.slideMove = Math.min(1, this.slideMove + dt / 0.55);

    // Springs blow up on long steps, so a slow frame is worked out in short ones
    const parts = Math.ceil(dt / 0.02);
    const part = dt / parts;
    if (!this.drag || this.liftGoal > 0) {
      for (let n = 0; n < parts; n++) {
        const away = this.goal * STEP - this.angle;
        this.spin += (away * 46 - this.spin * 9.4) * part;
        this.spin = clamp(this.spin, -11, 11);
        this.angle += this.spin * part;
      }
    }
    // One small turn by itself, so it's clear the thing turns
    if (!this.hint && time > 3.4 && !this.still) {
      this.hint = 1;
      if (this.goal === 0 && !this.drag) this.spin += 2.6;
    }

    const last = this.stops.length - 1;
    const place = clamp(this.angle / STEP, -0.35, last + 0.35);
    const near = Math.round(clamp(place, 0, last));
    if (near !== this.current) {
      const passing = Math.abs(this.goal - near) > 0 && !this.drag;
      if (!passing) {
        this.current = near;
        this.events.onStop(near);
      }
    }
    for (let n = 0; n < parts; n++) this.moveWires(part, time, place);
    this.shapeWires();
    this.light(place, near);

    const r = this.renderer;
    r.setRenderTarget(this.shadowTarget);
    r.setClearColor(0x000000, 1);
    r.clear();
    r.render(this.shadowScene, this.camera);
    r.setRenderTarget(null);
    r.render(this.scene, this.camera);
  };

  // Sharpness gives way before smoothness does
  private watchSpeed(raw: number) {
    if (raw > 0.024 && raw < 0.2) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 0.25);
    if (this.slowFrames > 45 && this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio - 0.35);
      this.slowFrames = 0;
      this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.ratio));
      this.renderer.setSize(innerWidth, innerHeight, false);
    }
  }

  private moveWires(dt: number, time: number, place: number) {
    const { pos, vel, stops } = this;
    const from = clamp(Math.floor(place), 0, stops.length - 2);
    const blend = THREE.MathUtils.smoothstep(place - from, 0.28, 0.72);
    const a = this.targets[from];
    const b = this.targets[from + 1];
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const combed = 1 - clamp(Math.abs(place - this.combIndex) * 3, 0, 1);
    const stiff = this.still ? 400 : 62 + combed * 900;
    const damp = this.still ? 40 : 8.5 - combed * 4.3;
    const sway = this.still ? 0 : Math.sin(time * 0.7) * 0.006 * (1 - combed);
    const up = this.lift * this.lift * (this.tall ? 7 : 5.4);
    const { heart } = this.layout;
    const row = this.combLine(this.soloWire);
    const middle = (this.layout.spot.y - row.y) * this.combNear * this.solo;
    const across = -((row.x0 + row.x1) / 2) * this.combNear * this.solo;
    this.ray.setFromCamera(this.mouse, this.camera);
    const o = this.ray.ray.origin;
    const d = this.ray.ray.direction;
    const touch = !this.still && combed < 0.5 && this.lift < 0.3;

    for (let i = 0; i < pos.length; i += 3) {
      const chosen = Math.floor(i / 3 / POINTS) === this.soloWire;
      const own = chosen ? middle : this.solo * 7;
      const over = chosen ? across : 0;
      const x = a[i] + (b[i] - a[i]) * blend;
      const y = a[i + 1] + (b[i + 1] - a[i + 1]) * blend;
      const z = a[i + 2] + (b[i + 2] - a[i + 2]) * blend;
      let fx = (x * cos + z * sin + sway * y + over - pos[i]) * stiff - vel[i] * damp;
      let fy = (y + up + own - pos[i + 1]) * stiff - vel[i + 1] * damp;
      let fz = (-x * sin + z * cos - pos[i + 2]) * stiff - vel[i + 2] * damp;
      if (touch) {
        const px = pos[i] + heart.x - o.x;
        const py = pos[i + 1] + heart.y - o.y;
        const pz = pos[i + 2] + heart.z - o.z;
        const along = px * d.x + py * d.y + pz * d.z;
        const ex = px - d.x * along;
        const ey = py - d.y * along;
        const ez = pz - d.z * along;
        const far = ex * ex + ey * ey + ez * ez;
        if (far < 0.1) {
          const push = ((1 - far / 0.1) * 34) / Math.sqrt(far + 0.004);
          fx += ex * push;
          fy += ey * push;
          fz += ez * push;
        }
      }
      vel[i] += fx * dt;
      vel[i + 1] += fy * dt;
      vel[i + 2] += fz * dt;
      pos[i] += vel[i] * dt;
      pos[i + 1] += vel[i + 1] * dt;
      pos[i + 2] += vel[i + 2] * dt;
    }
  }

  private shapeWires() {
    const { pos, vertex, normal } = this;
    const { heart } = this.layout;
    const along = new THREE.Vector3();
    const up = new THREE.Vector3();
    const side = new THREE.Vector3();
    const combed = this.current === this.combIndex;
    const slim = this.tall ? 0.8 : 1;
    for (let w = 0; w < this.wires; w++) {
      const chosen = combed && (w === this.picked || w === this.hovered);
      const thick = (chosen ? 0.052 : combed ? 0.031 : 0.026) * slim;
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

  private light(place: number, near: number) {
    const { lamp, heart, spot } = this.layout;
    const combed = clamp(1 - Math.abs(place - this.combIndex) * 1.6, 0, 1);
    // The lamp leans a little with the mouse, and the drawing leans with it like a real shadow
    const inside = Math.abs(this.mouse.x) <= 1 && !this.still && near !== this.combIndex;
    this.lampShift.x += ((inside ? this.mouse.x * 0.42 : 0) - this.lampShift.x) * 0.05;
    this.lampShift.y += ((inside ? this.mouse.y * 0.3 : 0) - this.lampShift.y) * 0.05;
    this.lampAt.set(lamp.x + this.lampShift.x, lamp.y + this.lampShift.y, lamp.z);
    this.key.position.copy(lamp).lerp(heart, 0.35);
    this.key.intensity = 70 * this.lit;
    this.front.position.set(-3.5, this.tall ? -3 : 3, 9.5);
    this.front.intensity = 150 * this.lit;
    this.bounce.position.set(spot.x, spot.y, 0.8);
    this.bounce.intensity = (14 + combed * 40) * this.lit * (1 - this.slideOn * 0.4);
    const u = this.wall.uniforms;
    u.lit.value = this.lit;
    u.dim.value = this.dim;
    const menu = this.dim * (1 - this.slideOn);
    const rows = combed * (1 - menu) * (1 - this.solo) * (1 - this.slideOn);
    const { pool, forMenu, forComb } = this.layout;
    const mix = (plain: number, i: number) =>
      plain + (forMenu[i] - plain) * menu + (forComb[i] - plain) * rows;
    u.spot.value.set(mix(spot.x, 0), mix(spot.y, 1));
    u.pool.value.set(mix(pool.x, 2), mix(pool.y, 3));
    u.flood.value = Math.max(menu, rows);
    u.show.value = this.slideOn;
    u.move.value = this.slideMove;
    u.sharp.value = Math.max(0, 1 - Math.abs(place - near) * 9);
  }
}

const RING = Array.from({ length: SIDES * 2 }, (_, i) => {
  const a = (Math.floor(i / 2) / SIDES) * Math.PI * 2;
  return i % 2 ? Math.sin(a) : Math.cos(a);
});
