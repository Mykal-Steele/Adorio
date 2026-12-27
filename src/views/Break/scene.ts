import * as THREE from 'three';
import { bitMakers } from './bits';
import { createBot } from './bot';
import { createCheckin } from './checkin';
import { createDrawers } from './drawers';
import { createEnd } from './end';
import { createKit, Spring } from './kit';
import type { Bench, Hit, Machine } from './machine';
import { createName } from './name';
import type { Damage } from './rules';
import type { Sound } from './sound';
import { createRace } from './race';
import { createSleeper } from './runner';
import { createTable } from './table';
import { createWallet } from './wallet';

// The page and the table are one surface. Each machine stands where its empty space is in
// the page, so words and machines always move together and never cross.

const PX = 100;
const TILT = THREE.MathUtils.degToRad(47);
const FOV = 9;
const COS = Math.cos(TILT);
const SIN = Math.sin(TILT);

const makers: Record<string, (bench: Bench) => Machine> = {
  name: createName,
  checkin: createCheckin,
  wallet: createWallet,
  runner: createSleeper,
  bot: createBot,
  race: createRace,
  ...bitMakers,
  drawers: createDrawers,
  end: createEnd,
};

export interface Hooks {
  onSay(id: string, text: string): void;
  onOffer(id: string, names: string[]): void;
  onTag(name: string | null, x: number, y: number): void;
  onSaved(): void;
  onFirstFrame(): void;
  onLost(): void;
}

export interface RunningTable {
  act(id: string, name: string): void;
  tell(id: string, part: number): void;
  still(): void;
  dispose(): void;
}

export function startTable(
  canvas: HTMLCanvasElement,
  page: HTMLElement,
  hooks: Hooks,
  { calm, sound, damage, day }: { calm: boolean; sound: Sound; damage: Damage; day?: number },
): RunningTable {
  // The same line the styles use
  const phone = matchMedia(
    '(max-width: 759px), (max-width: 1023px) and (orientation: portrait)',
  ).matches;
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
  renderer.toneMappingExposure = 0.92;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#3b140b');
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
  const kit = createKit();
  const table = createTable(scene, phone, calm);
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const shaking = new Spring(0, 240, 9);

  let wide = 0;
  let high = 0;
  let far = 0;
  let reach = 0;

  interface Placed {
    id: string;
    spot: HTMLElement;
    machine: Machine;
    shown: boolean;
  }
  const placed: Placed[] = [];
  const eye = new THREE.Vector3();
  const at = new THREE.Vector3();
  const lamp = new THREE.Vector3();
  const bulb = { on: true };
  const glow = new Spring(1, 300, 22);
  const depthOf = (y: number) => y / (PX * COS);

  function measure() {
    wide = canvas.clientWidth;
    high = canvas.clientHeight;
    renderer.setSize(wide, high, false);
    camera.aspect = wide / high;
    far = high / (2 * PX * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    camera.near = far * 0.4;
    camera.far = far * 2.2;
    camera.updateProjectionMatrix();
    reach = Math.hypot(wide / 2, high / 2 / COS) / PX + 1.5;
    const long = Math.max(page.scrollHeight, high);
    table.lay(phone ? 0.9 : 1.05, depthOf(long) + 14, wide / PX + 5);
  }

  function put(p: Placed, scroll: number) {
    const r = p.spot.getBoundingClientRect();
    const [w, d, h] = p.machine.size;
    const scale = Math.min(r.width / (w * PX), r.height / ((d * COS + h * SIN) * PX));
    const g = p.machine.group;
    const ground = r.top + scroll + r.height / 2 + (h * SIN * scale * PX) / 2;
    g.position.set((r.left + r.width / 2 - wide / 2) / PX, 0, depthOf(ground));
    g.scale.setScalar(scale);
    p.shown = r.bottom > -260 && r.top < high + 260 && r.width > 0;
    g.visible = p.shown;
  }

  function look() {
    const scroll = scrollY;
    const jolt = shaking.value * 0.03;
    at.set(0, 0, depthOf(scroll + high / 2));
    eye.set(0, COS * far, SIN * far).add(at);
    camera.position.copy(eye);
    camera.position.y += jolt;
    camera.lookAt(at);
    camera.position.x += jolt * 0.4;
    for (const p of placed) put(p, scroll);
    const long = Math.max(1, page.scrollHeight - innerHeight);
    const end = placed.find((p) => p.id === 'end');
    if (end) lamp.copy(end.machine.group.position);
    else lamp.set(0, 0, depthOf(long + high * 0.5));
    table.light(day ?? Math.min(1, Math.max(0, scroll / long)), at, reach, lamp, glow.value);
  }

  const build = (id: string) => {
    const spot = page.querySelector<HTMLElement>(`[data-spot="${id}"]`);
    if (!spot || !makers[id]) return;
    const machine = makers[id]({
      kit,
      sound,
      calm,
      narrow: phone,
      damage,
      say: (text) => hooks.onSay(id, text),
      offer: (...names) => hooks.onOffer(id, names),
      saved: hooks.onSaved,
      wait(run, ms) {
        const timer = setTimeout(() => {
          timers.delete(timer);
          run();
        }, ms);
        timers.add(timer);
      },
      shake: (power) => {
        if (!calm) shaking.speed += power * 6;
        table.blow(power * 0.4);
      },
      lamp: bulb,
      mend: () => placed.find((p) => p.id === 'name')?.machine.act('Tape it up'),
    });
    scene.add(machine.group);
    placed.push({ id, spot, machine, shown: true });
  };

  // Pointing and pressing
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const grabbed = new THREE.Vector3();
  const pulled = new THREE.Vector3();
  let over: Hit | null = null;
  // A finger's pull counts once it's clear that it isn't a scroll
  let down: { hit: Hit; x: number; y: number; dragging: boolean; free: boolean } | null = null;

  function find(x: number, y: number): Hit | null {
    pointer.set((x / wide) * 2 - 1, -(y / high) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    let best: Hit | null = null;
    let near = Infinity;
    for (const p of placed) {
      if (!p.shown) continue;
      for (const hit of p.machine.hits) {
        const found = ray.intersectObject(hit.mesh, false)[0];
        if (found && found.distance < near) {
          near = found.distance;
          best = hit;
          grabbed.copy(found.point);
        }
      }
    }
    return best;
  }
  const mine = (e: Event) => {
    const el = e.target as HTMLElement;
    return !el.closest('a, button, p, h1, h2, h3, img, nav, input');
  };
  function point(e: PointerEvent) {
    if (down) {
      if (down.free && !down.dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6)
        down.dragging = !!down.hit.drag;
      if (down.dragging) {
        pointer.set((e.clientX / wide) * 2 - 1, -(e.clientY / high) * 2 + 1);
        ray.setFromCamera(pointer, camera);
        if (ray.ray.intersectPlane(plane, pulled)) down.hit.drag?.(pulled);
        document.documentElement.style.cursor = 'grabbing';
        hooks.onTag(null, 0, 0);
      } else if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) hooks.onTag(null, 0, 0);
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const now = mine(e) ? find(e.clientX, e.clientY) : null;
    if (now !== over) {
      over?.hover?.(false);
      now?.hover?.(true);
      over = now;
    }
    const name = now?.name() ?? null;
    document.documentElement.style.cursor = name ? (now?.drag ? 'grab' : 'pointer') : '';
    hooks.onTag(now?.quiet ? null : name, e.clientX, e.clientY);
  }
  const leave = () => {
    if (!over || down) return;
    over.hover?.(false);
    over = null;
    document.documentElement.style.cursor = '';
    hooks.onTag(null, 0, 0);
  };
  const touched = (e: TouchEvent) => {
    if (!down || e.touches.length > 1) return;
    const { touch } = down.hit;
    if (!touch) return;
    const x = Math.abs(e.touches[0].clientX - down.x);
    const y = Math.abs(e.touches[0].clientY - down.y);
    if (touch === 'any' || x > y * 1.3) down.free = true;
    if (down.free) e.preventDefault();
  };
  // Pulling at something shouldn't paint the words blue
  const select = (e: MouseEvent) => mine(e) && e.preventDefault();
  function press(e: PointerEvent) {
    sound.wake();
    if (!mine(e) || e.button !== 0) return;
    const hit = find(e.clientX, e.clientY);
    if (!hit) return;
    const free = e.pointerType === 'mouse';
    down = { hit, x: e.clientX, y: e.clientY, dragging: false, free };
    plane.set(new THREE.Vector3(0, 1, 0), -grabbed.y);
    if (hit.release) hit.press?.();
  }
  function lift(e: PointerEvent) {
    if (!down) return;
    const { hit, dragging, x, y } = down;
    down = null;
    if (e.pointerType === 'mouse') document.documentElement.style.cursor = '';
    if (hit.release) hit.release();
    else if (dragging) hit.drop?.();
    else if (e.type === 'pointerup' && Math.hypot(e.clientX - x, e.clientY - y) < 12) {
      hit.press?.();
      if (e.pointerType === 'mouse' && !hit.quiet) hooks.onTag(hit.name(), e.clientX, e.clientY);
    }
  }
  addEventListener('pointermove', point);
  addEventListener('pointerdown', press);
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  addEventListener('touchmove', touched, { passive: false });
  addEventListener('mousedown', select);
  addEventListener('scroll', leave, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);

  let frame = 0;
  let last = 0;
  let time = 0;
  let slow = 0;
  let gone = false;

  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    const real = last ? (now - last) / 1000 : 0.016;
    last = now;
    const dt = Math.min(0.12, real);
    time += dt;
    if (canvas.clientWidth !== wide || canvas.clientHeight !== high) measure();
    shaking.step(dt);
    glow.to = bulb.on ? 1 : 0;
    glow.step(dt);
    look();
    for (const p of placed) if (p.shown) p.machine.step(dt, time);
    table.step(dt, time);
    renderer.render(scene, camera);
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

  const sizes = new ResizeObserver(() => {
    wide = 0;
  });
  sizes.observe(page);
  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    if (!gone) hooks.onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  measure();
  build('name');
  look();
  void renderer.compileAsync(scene, camera).then(async () => {
    if (gone) return;
    renderer.render(scene, camera);
    hooks.onFirstFrame();
    frame = requestAnimationFrame(draw);
    for (const id of Object.keys(makers).slice(1)) {
      await new Promise((r) => setTimeout(r, 60));
      if (gone) return;
      build(id);
    }
    // Everything goes to the graphics card now, so a jump down the page doesn't wait for it
    for (const { machine } of placed) {
      await renderer.compileAsync(machine.group, camera, scene);
      if (gone) return;
      const maps = new Set<THREE.Texture>();
      machine.group.traverse((o) => {
        const { material } = o as THREE.Mesh;
        for (const m of [material].flat() as THREE.MeshStandardMaterial[])
          if (m?.map) maps.add(m.map);
      });
      for (const map of maps) {
        renderer.initTexture(map);
        await new Promise((r) => setTimeout(r, 8));
        if (gone) return;
      }
    }
  });

  return {
    act: (id, name) => placed.find((p) => p.id === id)?.machine.act(name),
    tell: (id, part) => placed.find((p) => p.id === id)?.machine.tell?.(part),
    still: () => renderer.render(scene, camera),
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      sizes.disconnect();
      removeEventListener('pointermove', point);
      removeEventListener('pointerdown', press);
      removeEventListener('pointerup', lift);
      removeEventListener('pointercancel', lift);
      removeEventListener('touchmove', touched);
      removeEventListener('mousedown', select);
      removeEventListener('scroll', leave);
      document.documentElement.removeEventListener('pointerleave', leave);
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
