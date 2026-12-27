import * as THREE from 'three';
import { createAnt } from './ant';
import { createBox } from './box';
import { createCamera, FOV, type Room, type Shot } from './camera';
import { ease, part } from './kit';
import { HIGH, plan, stopNames } from './place';
import type { Sound } from './sound';
import { createStuff } from './stuff';
import { flat, Walker, type Spot } from './walk';

const NIGHT = '#160906';
// Centimetres a second when it goes where you clicked
const PACE = 8;

export interface Hooks {
  onFirstFrame(): void;
  onLost(): void;
  onSay(room: number, text: string): void;
  onOffer(room: number, name: string): void;
  onHome(host: number): void;
  // How much of each stop's words can be read
  onLook(words: number[]): void;
  onPaper(i: number): void;
  // How much height the words of each stop take, and where they can start
  heights(): number[];
  onPlace(stop: number, at: number): void;
  // Walking around on its own, away from the words
  onFree(free: boolean): void;
}
export interface Papers {
  names: string[];
  tapes: string[];
  photos: { src: string; wide: number; high: number }[];
}
export interface Running {
  act(room: number): void;
  home(host: number): void;
  light(skill: number): void;
  pick(name: number): void;
  job(i: number): void;
  back(): void;
  dispose(): void;
}

export function startBox(
  canvas: HTMLCanvasElement,
  veil: HTMLElement,
  where: () => number,
  papers: Papers,
  hooks: Hooks,
  { calm, sound }: { calm: boolean; sound: Sound },
): Running {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'low-power',
  });
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  const fog = (scene.fog = new THREE.Fog(NIGHT, 60, 150));
  const lens = new THREE.PerspectiveCamera(FOV, 1, 0.3, 400);

  const made = plan();
  const { world, way, marks } = made;
  const things = createBox(scene, made.wires);
  const ant = createAnt(scene, world);
  const stuff = createStuff(scene, things, made, {
    calm,
    say: hooks.onSay,
    offer: hooks.onOffer,
    beep: (kind) => sound.play(kind),
  });
  stuff.fill(papers.names, papers.tapes, papers.photos);

  scene.add(new THREE.HemisphereLight('#fff3e4', '#4a3020', 0.6));
  const lamp = new THREE.SpotLight('#fff0da', 5200, 130, 0.42, 0.7, 1.75);
  lamp.position.set(20, 46, 44);
  lamp.target.position.set(0, 9, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.camera.near = 30;
  lamp.shadow.camera.far = 100;
  lamp.shadow.bias = -0.0006;
  lamp.shadow.normalBias = 0.03;
  lamp.shadow.radius = 3;
  scene.add(lamp, lamp.target);
  // The glow inside
  const glow = (x: number, y: number, z: number, colour: string, power: number) => {
    const l = new THREE.PointLight(colour, power, 34, 1.6);
    l.position.set(x, y, z);
    scene.add(l);
  };
  glow(3, 16.2, -5, '#ffd9ad', 95);
  glow(-3, 7.6, -1, '#ffdcb4', 75);

  let p = calm ? Math.round(where()) : where();
  let wide = 0;
  let high = 0;
  let phone = false;
  // How far down the middle of the picture sits at each stop
  let downs: number[] = [];
  let room: Room = { aspect: 1, wide: 1, tall: 1 };
  let camera = createCamera(made, room);
  function measure() {
    wide = canvas.clientWidth;
    high = canvas.clientHeight;
    const side = innerHeight < 500 && innerWidth > innerHeight;
    phone = !side && wide / high < 0.85;
    room = { aspect: wide / high, wide: phone ? 1 : 0.6, tall: phone ? 0.5 : 0.92 };
    downs = stopNames.map(() => 0.52);
    if (phone) {
      const head = 58 / high;
      // The picture gets what the words leave, but never less than a quarter
      room.talls = hooks.heights().map((need, i) => {
        const free = Math.min(0.5, Math.max(0.24, (high - need - 22) / high - head));
        downs[i] = head + free / 2;
        hooks.onPlace(i, (head + free) * high + 6);
        return free;
      });
    } else stopNames.forEach((_, i) => hooks.onPlace(i, 0));
    camera = createCamera(made, room);
    renderer.setSize(wide, high, false);
    lens.aspect = wide / high;
  }

  // Walking on its own, to where you clicked
  let walker: Walker | null = null;
  let goal: THREE.Vector3 | null = null;
  let stuck = 0;
  let left = 0;
  const freeUp = new THREE.Vector3();
  const freeAt = new THREE.Vector3();
  const freeWay = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function aim(x: number, y: number) {
    pointer.set((x / wide) * 2 - 1, 1 - (y / high) * 2);
    ray.setFromCamera(pointer, lens);
  }
  // The first surface under the pointer, by stepping along the distances
  function surface() {
    let d = 1;
    for (let i = 0; i < 160 && d < 160; i++) {
      tmp.copy(ray.ray.origin).addScaledVector(ray.ray.direction, d);
      const far = world.far(tmp);
      if (far < 0.05) return tmp.clone();
      d += Math.max(0.04, far * 0.9);
    }
    return null;
  }
  const ROOMS = [1, 2, 3, 5, 6];
  type Hit = { kind: 'act' | 'paper'; i: number } | { kind: 'home' | 'mail' };
  function find(x: number, y: number): Hit | null {
    aim(x, y);
    const stop = Math.round(p);
    const i = ROOMS.indexOf(stop);
    if (i >= 0 && ray.intersectObjects(stuff.all[i].hits, true).length) return { kind: 'act', i };
    if (stop === 4 && ray.intersectObjects(stuff.homes.hits, true).length) return { kind: 'home' };
    if (stop === 11 && ray.intersectObject(stuff.mail).length) return { kind: 'mail' };
    if (stop === 10) {
      const hit = ray.intersectObjects(stuff.papers)[0];
      if (hit) return { kind: 'paper', i: stuff.papers.indexOf(hit.object as THREE.Mesh) };
    }
    return null;
  }
  const mine = (e: Event) =>
    !(e.target as HTMLElement).closest?.('a, button, p, h1, h2, h3, li, dialog');
  let start = { x: 0, y: 0 };
  const down = (e: PointerEvent) => {
    sound.wake();
    start = { x: e.clientX, y: e.clientY };
  };
  const over = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const hit = mine(e) && !walker ? find(e.clientX, e.clientY) : null;
    document.documentElement.style.cursor = hit ? 'pointer' : '';
  };
  const up = (e: PointerEvent) => {
    if (!mine(e) || e.button !== 0) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) return;
    const hit = walker ? null : find(e.clientX, e.clientY);
    if (hit?.kind === 'act') return stuff.all[hit.i].act();
    if (hit?.kind === 'home') return next();
    if (hit?.kind === 'paper') return hooks.onPaper(hit.i);
    if (hit?.kind === 'mail') {
      location.href = 'mailto:me@oakar.dev';
      return;
    }
    if (calm) return;
    aim(e.clientX, e.clientY);
    const spot = surface();
    if (!spot || spot.length() > 46) return;
    if (!walker) {
      const from = way.spot(camera.far(p));
      walker = new Walker(world, from.at, HIGH);
      walker.up.copy(from.up);
      walker.head.copy(from.head);
      left = scrollY;
      const shot = now;
      freeUp.copy(shot.up);
      freeAt.copy(shot.at);
      freeWay.copy(shot.eye).sub(shot.at);
      hooks.onFree(true);
    }
    goal = spot;
    stuck = 0;
  };
  const next = () => {
    stuff.homes.act();
    hooks.onHome(stuff.homes.at());
  };
  addEventListener('pointerdown', down);
  addEventListener('pointermove', over);
  addEventListener('pointerup', up);

  function stroll(dt: number): Spot {
    const w = walker!;
    if (goal) {
      const before = w.at.distanceTo(goal);
      let far = Math.min(1, dt * PACE);
      while (far > 0 && w.at.distanceTo(goal) > HIGH + 0.1) {
        w.toward(goal, Math.min(0.1, far));
        far -= 0.1;
      }
      const after = w.at.distanceTo(goal);
      stuck = after < before - dt * 0.5 ? Math.max(0, stuck - dt) : stuck + dt;
      if (after <= HIGH + 0.12 || stuck > 0.9) goal = null;
    }
    return { at: w.at, up: w.up, head: w.head };
  }
  function follow(dt: number): Shot {
    const w = walker!;
    const k = 1 - Math.exp(-dt * 2.6);
    freeUp.lerp(w.up, k).normalize();
    freeAt.lerp(w.at, 1 - Math.exp(-dt * 5));
    // It stays on the side it's on, as far as the surface lets it
    const want = flat(freeWay.clone(), freeUp).normalize().addScaledVector(freeUp, 0.75);
    want.normalize().multiplyScalar(11 / Math.min(1, room.aspect * 1.4));
    freeWay.lerp(want, k);
    const eye = freeAt.clone().add(freeWay);
    camera.clear(w.at, eye);
    return { eye, at: freeAt.clone(), up: freeUp.clone() };
  }

  // Far jumps and coming back go through the dark, like closing your eyes
  let cut: { to: number; t: number; done: boolean } | null = null;
  const dark = (to: number) => {
    if (!cut || cut.done) cut = { to, t: 0, done: false };
    else cut.to = to;
  };

  let now: Shot = camera.shot(p);
  const seen = { eye: new THREE.Vector3(), at: new THREE.Vector3(), up: new THREE.Vector3() };
  let told = '';
  let slide = 0;
  let sink = 0.5;
  function look(dt: number, hard = false) {
    now = walker ? follow(dt) : camera.shot(p);
    const k = hard || calm ? 1 : 1 - Math.exp(-dt * 11);
    seen.eye.lerp(now.eye, k);
    seen.at.lerp(now.at, k);
    seen.up.lerp(now.up, k).normalize();
    lens.position.copy(seen.eye);
    // A tall screen looks from further away, and what it looks at stays as bright
    fog.near = Math.max(60, seen.eye.distanceTo(seen.at) * 1.15);
    fog.far = fog.near + 90;
    lens.up.copy(seen.up);
    lens.lookAt(seen.at);
    const i = Math.min(downs.length - 2, Math.floor(p));
    const down = walker ? 0.5 : downs[i] + (downs[i + 1] - downs[i]) * (p - i);
    slide += ((walker ? 1 : 0) - slide) * k;
    const mid = phone ? 0.5 : 0.68 - slide * 0.18;
    sink += (down - sink) * k;
    lens.setViewOffset(wide, high, (0.5 - mid) * wide, (0.5 - sink) * high, wide, high);
    const on = stopNames.map((_, i) => (walker ? 0 : 1 - part(Math.abs(p - i), 0.06, 0.26)));
    const text = on.map((n) => n.toFixed(2)).join();
    if (text !== told) {
      told = text;
      hooks.onLook(on);
    }
  }

  let frame = 0;
  let last = 0;
  let time = 0;
  let slow = 0;
  let gone = false;
  let paces = 0;

  function step(dt: number) {
    time += dt;
    const to = where();
    if (walker && Math.abs(scrollY - left) > 24 && !cut) dark(to);
    if (!cut && !calm && Math.abs(to - p) > 1.7) dark(to);
    let jumped = false;
    if (cut) {
      cut.t += dt;
      if (cut.t > 0.2 && !cut.done) {
        cut.done = jumped = true;
        if (walker) {
          walker = goal = null;
          hooks.onFree(false);
        }
        p = where();
      }
      veil.style.opacity = String(cut.done ? 1 - part(cut.t, 0.24, 0.55) : part(cut.t, 0, 0.18));
      if (cut.t > 0.55) cut = null;
    } else if (calm) p = Math.round(to);
    else p += (to - p) * (1 - Math.exp(-dt * 6));
    if (Math.abs(p - to) < 0.0004) p = to;
    const spot = walker ? stroll(dt) : way.spot(camera.far(p));
    paces += ant.now.at.distanceTo(spot.at);
    if (paces > 0.62) {
      paces = 0;
      sound.play('step');
    }
    ant.set(spot, dt, jumped);
    stuff.step(dt, p);
    look(dt, jumped);
  }

  function draw(stamp: number) {
    frame = requestAnimationFrame(draw);
    const real = last ? (stamp - last) / 1000 : 0.016;
    last = stamp;
    if (canvas.clientWidth !== wide || canvas.clientHeight !== high) measure();
    step(Math.min(0.1, real));
    renderer.render(scene, lens);
    // A picture that keeps up matters more than a sharp one
    if (time > 4) {
      slow = real > 0.026 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 50 && ratio > 1) {
        ratio = Math.max(1, ratio * 0.75);
        renderer.setPixelRatio(ratio);
        wide = 0;
        slow = 0;
      }
    }
  }
  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    if (!gone) hooks.onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  measure();
  ant.set(way.spot(camera.far(p)), 0, true);
  look(0, true);
  void renderer.compileAsync(scene, lens).then(() => {
    if (gone) return;
    renderer.render(scene, lens);
    hooks.onFirstFrame();
    frame = requestAnimationFrame(draw);
    setTimeout(() => !gone && stuff.load(papers.photos, () => gone), 1200);
  });
  void ease;
  if (process.env.NODE_ENV !== 'production')
    Object.assign(window, {
      ant: { state: () => ({ p, free: !!walker, at: ant.now.at.toArray(), marks }), lamp, scene },
    });

  return {
    act: (i) => stuff.all[i].act(),
    home(i) {
      stuff.homes.put(i);
      hooks.onHome(i);
    },
    light: stuff.light,
    pick: stuff.pick,
    job: stuff.job,
    back: () => walker && dark(where()),
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      removeEventListener('pointerdown', down);
      removeEventListener('pointermove', over);
      removeEventListener('pointerup', up);
      canvas.removeEventListener('webglcontextlost', lost);
      document.documentElement.style.cursor = '';
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of list as THREE.MeshStandardMaterial[]) {
          m?.map?.dispose();
          m?.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
