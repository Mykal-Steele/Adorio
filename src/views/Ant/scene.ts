import * as THREE from 'three';
import { createAnt } from './ant';
import { createBox } from './box';
import { part } from './kit';
import { Lead } from './lead';
import { lid, lift, stopNames, wiring, worlds } from './place';
import type { Sound } from './sound';
import { createStuff } from './stuff';
import { D, R, screen, U, view, type Room, type Spot } from './view';

const NIGHT = '#160906';

export interface Hooks {
  // Where the page is, in stops
  where(): number;
  room(): Room;
  onFirstFrame(): void;
  onLost(): void;
  onSay(room: number, text: string): void;
  onOffer(room: number, name: string): void;
  onHome(host: number): void;
  // How much of each stop's words can be read
  onLook(words: number[]): void;
  // Something in the picture was pressed
  onPaper(i: number): void;
  onSkill(i: number): void;
  onJob(i: number): void;
  onOpen(i: number): void;
}
export interface Papers {
  names: string[];
  tapes: string[];
  skills: string[];
  photos: { src: string; wide: number; high: number }[];
}

type Hit =
  | { kind: 'act' | 'paper' | 'skill' | 'job' | 'open'; i: number }
  | { kind: 'home' }
  | { kind: 'mail' };
const ROOMS = [1, 2, 3, 5, 6];

export function startBox(
  canvas: HTMLCanvasElement,
  veil: HTMLElement,
  papers: Papers,
  hooks: Hooks,
  { calm, sound }: { calm: boolean; sound: Sound },
) {
  const { where } = hooks;
  // What was drawn stays, so at rest only the few px that move are drawn again
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'low-power',
  });
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 170);
  lens.up.copy(U);

  const things = createBox(scene, wiring(papers.skills.length));
  const ant = createAnt(scene);
  const stuff = createStuff(scene, things, papers.skills.length, {
    calm,
    say: hooks.onSay,
    offer: hooks.onOffer,
    beep: (kind) => sound.play(kind),
  });
  stuff.fill(papers.names, papers.tapes, papers.skills, papers.photos);

  scene.add(new THREE.HemisphereLight('#fff3e4', '#5a3a28', 1.15));
  const lamp = new THREE.DirectionalLight('#fff0da', 2.5);
  lamp.position.set(24, 62, 66);
  lamp.target.position.set(0, 6, 18);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  Object.assign(lamp.shadow.camera, {
    left: -20,
    right: 22,
    top: 34,
    bottom: -34,
    near: 20,
    far: 130,
  });
  lamp.shadow.bias = -0.0008;
  lamp.shadow.normalBias = 0.03;
  lamp.shadow.radius = 3;
  scene.add(lamp, lamp.target);
  const glow = new THREE.PointLight('#ffd9ad', 60, 34, 1.6);
  glow.position.set(3, 17, -2);
  scene.add(glow);

  let p = calm ? Math.round(where()) : where();
  let wide = 0;
  let high = 0;
  let room = hooks.room();
  // The middle of the picture, in centimetres, and how many of them a px is
  let now = { a: 0, b: 0, k: 1 };
  let sink = 0.5;
  function measure() {
    wide = canvas.clientWidth;
    high = canvas.clientHeight;
    room = hooks.room();
    renderer.setPixelRatio(ratio);
    renderer.setSize(wide, high, false);
  }
  function look(at: number) {
    now = view(at, room);
    const i = Math.min(stopNames.length - 2, Math.floor(at));
    sink = room.sink(i) + (room.sink(i + 1) - room.sink(i)) * (at - i);
    lens.position.copy(R).multiplyScalar(now.a).addScaledVector(U, now.b).addScaledVector(D, 75);
    lens.lookAt(lens.position.clone().sub(D));
    frameOf(0, 0, wide, high);
  }
  // Only this part of the window, in px from its top left
  function frameOf(x: number, y: number, w: number, h: number) {
    lens.left = (x - room.mid * wide) * now.k;
    lens.right = lens.left + w * now.k;
    lens.top = (sink * high - y) * now.k;
    lens.bottom = lens.top - h * now.k;
    lens.updateProjectionMatrix();
  }
  const pointOf = (x: number, y: number): Spot => [
    now.a + (x - room.mid * wide) * now.k,
    now.b + (sink * high - y) * now.k,
  ];

  const lead = new Lead(0, 0);
  // Where you sent it, and at which stop that was
  let goal: Spot | null = null;
  let sent = 0;
  let paces = 0;
  function walk(dt: number) {
    if (goal && Math.abs(p - sent) > 0.02) goal = null;
    const world = worlds(p);
    const moving = goal ? lead.toward(world, goal, dt) : lead.follow(p, dt);
    paces += ant.now.at.distanceTo(lead.at);
    if (paces > 0.62) {
      paces = 0;
      sound.play('step');
    }
    ant.set(lead, world, dt);
    return moving;
  }

  // A long way goes through the dark, so nothing rushes past
  let cut: { t: number; done: boolean } | null = null;
  let told = '';
  function tell() {
    const i = Math.floor(p + 1e-6);
    const f = p - i;
    const dim = cut ? (cut.done ? part(cut.t, 0.24, 0.5) : 1 - part(cut.t, 0, 0.16)) : 1;
    const on = stopNames.map(
      (_, k) => dim * (k === i ? 1 - part(f, 0.04, 0.4) : k === i + 1 ? part(f, 0.62, 0.95) : 0),
    );
    const text = on.map((n) => n.toFixed(2)).join();
    if (text === told) return;
    told = text;
    hooks.onLook(on);
  }

  const lidAt = lid(0, 0, 0);
  // Everything where it is at this moment. True while something is still on its way.
  function step(dt: number, all = false) {
    const to = calm ? Math.round(where()) : where();
    let moving = false;
    if (!cut && Math.abs(to - p) > 1.05) cut = { t: 0, done: false };
    if (cut) {
      moving = true;
      cut.t += dt;
      if (cut.t > 0.18 && !cut.done) {
        cut.done = true;
        p = to;
        goal = null;
        lead.leap(p);
        ant.set(lead, worlds(p), 0, true);
      }
      const dark = cut.done ? 1 - part(cut.t, 0.2, 0.5) : part(cut.t, 0, 0.16);
      veil.style.opacity = dark.toFixed(3);
      if (cut.t > 0.52) {
        veil.style.opacity = '0';
        cut = null;
      }
    } else if (to !== p) {
      p = to;
      moving = true;
    }
    things.lid.position.copy(lidAt).setY(lidAt.y + lift(p));
    stuff.show(p, all);
    if (stuff.step(dt, p, all)) moving = true;
    if (walk(Math.min(0.06, dt))) moving = true;
    return moving;
  }

  function full(at = p) {
    look(at);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, wide, high);
    renderer.render(scene, lens);
  }
  // At rest there's only the ant's nose and feelers, and that's a small square
  function small() {
    const s = screen(ant.now.at);
    const side = Math.ceil(4.4 / now.k);
    const x = Math.round((s[0] - now.a) / now.k + room.mid * wide - side / 2);
    const y = Math.round(sink * high - (s[1] - now.b) / now.k - side / 2);
    frameOf(x, y, side, side);
    renderer.setScissorTest(true);
    renderer.setViewport(x, high - y - side, side, side);
    renderer.setScissor(x, high - y - side, side, side);
    renderer.render(scene, lens);
    frameOf(0, 0, wide, high);
  }

  let frame = 0;
  let last = 0;
  let slow = 0;
  let count = 0;
  let ready = false;
  let gone = false;
  let rest: ReturnType<typeof setTimeout> | undefined;
  let looks = 0;

  function tick(stamp: number) {
    frame = 0;
    if (gone || document.hidden || !ready) return;
    // The drawing takes over from the still picture while the page rests, never during a turn
    if (!count && where() % 1) return;
    clearTimeout(rest);
    const passed = last ? (stamp - last) / 1000 : 0;
    last = stamp;
    if (canvas.clientWidth !== wide || canvas.clientHeight !== high) measure();
    const moving = step(Math.min(0.25, passed), !count);
    tell();
    renderer.shadowMap.needsUpdate = true;
    full();
    if (!count++) {
      hooks.onFirstFrame();
      setTimeout(() => {
        if (!gone) stuff.load(papers.photos, () => gone, fresh);
      }, 900);
    }
    // A slow computer gets a softer picture and keeps the movement
    if (count > 40 && passed > 0 && passed < 0.2) {
      slow = passed > 0.024 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 30 && ratio > 1 && !(p % 1)) {
        ratio = Math.max(1, ratio * 0.75);
        slow = 0;
        measure();
      }
    }
    if (moving || held) return wake();
    last = 0;
    still();
  }
  function wake() {
    if (!frame && !gone) frame = requestAnimationFrame(tick);
  }

  // While you read: first what the next pages need goes to the graphics chip, a bit at a time,
  // so nothing has to be made during a turn. After that it only looks around now and then.
  let warm = 0;
  const maps: THREE.Texture[] = [];
  const fresh = (map: THREE.Texture) => {
    maps.push(map);
    wake();
  };
  scene.traverse((o) => {
    for (const m of [(o as THREE.Mesh).material].flat() as THREE.MeshStandardMaterial[])
      if (m?.map && !maps.includes(m.map)) maps.push(m.map);
  });
  function still() {
    if (gone) return;
    if (maps.length) {
      rest = setTimeout(() => {
        if (gone || frame) return;
        renderer.initTexture(maps.shift()!);
        if (maps.length) still();
        else wake();
      }, 30);
      return;
    }
    if (warm < stopNames.length) {
      rest = setTimeout(() => {
        if (gone || frame) return;
        look(warm);
        stuff.show(warm, false);
        renderer.setScissorTest(true);
        renderer.setScissor(0, 0, 1, 1);
        renderer.render(scene, lens);
        warm++;
        stuff.show(p, false);
        full();
        still();
      }, 40);
      return;
    }
    if (calm) return;
    rest = setTimeout(() => {
      const from = performance.now();
      let before = from;
      looks++;
      const long = looks % 3 ? 900 : 1700;
      const nod = () => {
        if (gone || frame || document.hidden) return;
        const t = performance.now();
        ant.set(lead, worlds(p), Math.min(0.05, (t - before) / 1000));
        before = t;
        small();
        if (t - from < long) rest = setTimeout(nod, 33);
        else still();
      };
      nod();
    }, 1600);
  }

  // ---------- the hand

  const ray = new THREE.Raycaster();
  const aim = new THREE.Vector2();
  const resting = () => (cut || Math.abs(p - Math.round(p)) > 0.004 ? -1 : Math.round(p));
  function find(x: number, y: number): Hit | null {
    const stop = resting();
    if (stop < 1) return null;
    aim.set((x / wide) * 2 - 1, 1 - (y / high) * 2);
    ray.setFromCamera(aim, lens);
    const touches = (list: THREE.Object3D[]) => ray.intersectObjects(list, true)[0];
    const i = ROOMS.indexOf(stop);
    if (i >= 0) return touches(stuff.all[i].hits) ? { kind: 'act', i } : null;
    if (stop === 4) return touches(stuff.homes.hits) ? { kind: 'home' } : null;
    if (stop === 7) {
      const k = stuff.wire(pointOf(x, y));
      return k < 0 ? null : { kind: 'skill', i: k };
    }
    if (stop === 8) {
      const spot = touches([stuff.list])?.uv;
      const k = spot ? stuff.named(spot) : -1;
      return k < 0 ? null : { kind: 'open', i: k };
    }
    if (stop === 9) {
      const flag = touches(stuff.flags)?.object;
      return flag ? { kind: 'job', i: stuff.flags.indexOf(flag.parent as THREE.Group) } : null;
    }
    if (stop === 10) {
      const paper = touches(stuff.papers)?.object as THREE.Mesh | undefined;
      return paper ? { kind: 'paper', i: stuff.papers.indexOf(paper) } : null;
    }
    return stop === 11 && touches([stuff.mail]) ? { kind: 'mail' } : null;
  }
  function press(hit: Hit) {
    if (hit.kind === 'mail') location.href = 'mailto:me@oakar.dev';
    else if (hit.kind === 'home') {
      stuff.homes.act();
      hooks.onHome(stuff.homes.at());
    } else if (hit.kind === 'act') stuff.all[hit.i].act();
    else if (hit.kind === 'paper') hooks.onPaper(hit.i);
    else if (hit.kind === 'job') hooks.onJob(hit.i);
    else if (hit.kind === 'open') hooks.onOpen(hit.i);
    else pluck(hit.i);
    wake();
  }
  let string = -1;
  function pluck(i: number) {
    if (i === string) return;
    string = i;
    sound.play('tick');
    hooks.onSkill(i);
  }
  // Somewhere in the picture, and never under the words
  function send(x: number, y: number) {
    if (resting() < 0) return;
    const side = room.wide < 1 ? (room.mid - room.wide / 2) * wide : 0;
    const low = room.wide < 1 ? high : (sink + room.free(resting()) / 2) * high;
    goal = pointOf(Math.min(wide - 24, Math.max(side + 24, x)), Math.min(low - 20, y));
    sent = p;
    wake();
  }

  const mine = (e: Event) =>
    !(e.target as Element).closest?.('a, button, p, h1, h2, h3, li, header, dialog');
  // What the mouse is doing while its button is down
  let held: 'lead' | 'wires' | 'thing' | null = null;
  let from = { x: 0, y: 0 };
  const down = (e: PointerEvent) => {
    sound.wake();
    from = { x: e.clientX, y: e.clientY };
    if (e.pointerType === 'touch' || e.button || !mine(e) || !count) return;
    const hit = find(e.clientX, e.clientY);
    held = hit?.kind === 'skill' ? 'wires' : hit ? 'thing' : 'lead';
    if (hit?.kind === 'skill') press(hit);
    if (held === 'lead') send(e.clientX, e.clientY);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || !count) return;
    if (held === 'lead') return send(e.clientX, e.clientY);
    const hit = mine(e) ? find(e.clientX, e.clientY) : null;
    if (held === 'wires') {
      if (hit?.kind === 'skill') press(hit);
      return;
    }
    document.documentElement.style.cursor = hit ? 'pointer' : '';
    if (hit?.kind === 'open' && stuff.pick(hit.i)) wake();
  };
  const up = (e: PointerEvent) => {
    const was = held;
    held = null;
    if (e.button || !mine(e) || !count) return;
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) return;
    if (e.pointerType !== 'touch' && was !== 'thing') return;
    const hit = find(e.clientX, e.clientY);
    if (hit) press(hit);
    else if (e.pointerType === 'touch') send(e.clientX, e.clientY);
  };
  const drop = () => (held = null);
  // Holding the button in the picture doesn't select the words next to it
  const grab = (e: MouseEvent) => held && e.preventDefault();
  const shown = () => {
    last = 0;
    wake();
  };
  const lost = (e: Event) => {
    e.preventDefault();
    if (!gone) hooks.onLost();
  };
  addEventListener('pointerdown', down);
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', drop);
  addEventListener('blur', drop);
  addEventListener('mousedown', grab);
  addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', shown);
  canvas.addEventListener('webglcontextlost', lost);
  const sizes = new ResizeObserver(() => {
    measure();
    wake();
  });

  measure();
  lead.leap(p);
  ant.set(lead, worlds(p), 0, true);
  look(p);
  sizes.observe(canvas);
  const start = () => {
    ready = true;
    wake();
  };
  renderer.compileAsync(scene, lens).then(start, start);

  return {
    wake,
    measure() {
      measure();
      wake();
    },
    state: () => ({ p, ant: pxOf(), goal: !!goal, drawn: count }),
    act(i: number) {
      stuff.all[i].act();
      wake();
    },
    home(i: number) {
      stuff.homes.put(i);
      hooks.onHome(i);
      wake();
    },
    light(i: number) {
      string = i;
      stuff.light(i);
      wake();
    },
    pick(i: number) {
      if (stuff.pick(i)) wake();
    },
    job(i: number) {
      stuff.job(i);
      wake();
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      sizes.disconnect();
      removeEventListener('pointerdown', down);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', drop);
      removeEventListener('blur', drop);
      removeEventListener('mousedown', grab);
      removeEventListener('scroll', wake);
      document.removeEventListener('visibilitychange', shown);
      canvas.removeEventListener('webglcontextlost', lost);
      document.documentElement.style.cursor = '';
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const m of [mesh.material].flat() as THREE.MeshStandardMaterial[]) {
          m?.map?.dispose();
          m?.dispose();
        }
      });
      renderer.dispose();
    },
  };

  function pxOf() {
    const s = screen(ant.now.at);
    return [
      Math.round((s[0] - now.a) / now.k + room.mid * wide),
      Math.round(sink * high - (s[1] - now.b) / now.k),
    ];
  }
}
export type Running = ReturnType<typeof startBox>;
