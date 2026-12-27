import * as THREE from 'three';
import { add, group } from './kit';
import type { Layout } from './layout';
import { createLook } from './look';
import { createMachines } from './machines';
import { R, Run, type Marble } from './run';
import type { Sound } from './sound';
import { sources } from './content';

// How far the camera is from the wall, in centimetres
const FAR = 150;
// How often a new marble starts by itself, and how many can be on the way
const EVERY = 3.4;
const MOST = 26;
// More of the wall than the window shows, so a quick scroll never runs past the picture
const SPARE = 0.22;

export interface Hooks {
  onFirstFrame(): void;
  onLost(): void;
  onSay(id: string, text: string): void;
  onHost(i: number): void;
  onPaper(i: number): void;
  onSkill(i: number): void;
  onFollow(on: boolean): void;
}
export interface Running {
  act(id: string): void;
  host(i: number): void;
  skill(i: number): void;
  drop(): void;
  follow(on: boolean): void;
  dispose(): void;
}

export function startRun(
  canvas: HTMLCanvasElement,
  plan: Layout,
  papers: { src: string; wide: number; high: number }[],
  hooks: Hooks,
  { calm, sound }: { calm: boolean; sound: Sound },
): Running {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'low-power',
  });
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const look = createLook(renderer);
  const run = new Run(plan);
  const machines = createMachines({ look, plan, run }, scene);
  const { wide } = plan.size;

  // The wall: sheets of birch, screwed on
  const wall = new THREE.PlaneGeometry(wide * 2, plan.high + 300);
  const uv = wall.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (uv.getX(i) * wide * 2) / 90, (uv.getY(i) * (plan.high + 300)) / 140);
  add(
    wall,
    new THREE.MeshStandardMaterial({ map: look.sheet, roughness: 0.75 }),
    scene,
    wide / 2,
    -plan.high / 2,
    0,
  ).castShadow = false;
  const seam = new THREE.MeshBasicMaterial({ color: '#a07c4d', transparent: true, opacity: 0.55 });
  for (let y = -122; y > -plan.high; y -= 122)
    add(new THREE.PlaneGeometry(wide * 2, 0.16), seam, scene, wide / 2, y, 0.02).castShadow = false;

  // The certificates, pinned up between the last tubes
  const pinned = plan.stops.find((s) => s.id === 'certificates')!;
  const sheets = papers.map(({ src, wide: w, high: h }, i) => {
    const across = 4;
    const cell = (pinned.wide * 0.86) / across;
    const k = Math.min((cell * 0.9) / w, 9.4 / h);
    const row = Math.floor(i / across);
    const col = i % across;
    const [x] = pinned.spot(0.5, 0);
    const y = -pinned.top - (plan.size.phone ? 9.5 : 12) - row * (plan.size.phone ? 9.6 : 12);
    const left = x - (pinned.wide * 0.86) / 2 - pinned.wide * 0.03 * (pinned.flip ? -1 : 1);
    const at = group(scene, left + cell * (col + 0.5 + (row ? 0.5 : 0)), y, 0.1);
    at.rotation.z = Math.sin(i * 4.1) * 0.05;
    const m = new THREE.MeshStandardMaterial({ color: '#f4f1e8', roughness: 0.7 });
    const mesh = add(new THREE.PlaneGeometry(w * k, h * k), m, at);
    mesh.userData.paper = i;
    add(new THREE.SphereGeometry(0.42, 16, 12), look.coat.red, at, 0, (h * k) / 2 - 0.7, 0.35);
    new THREE.TextureLoader().load(src, (map) => {
      if (gone) return map.dispose();
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      m.map = map;
      m.color.set('#ffffff');
      m.needsUpdate = true;
    });
    return mesh;
  });

  // Daylight from a window on the upper left
  scene.add(new THREE.HemisphereLight('#ffffff', '#e2c193', 1.5));
  const sun = new THREE.DirectionalLight('#fff3dd', 2.5);
  const from = new THREE.Vector3(-34, 52, 78);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  // The marbles, and the coloured light each one leaves in its shadow
  const ball = new THREE.SphereGeometry(R, 40, 28);
  const flat = new THREE.PlaneGeometry(2.3, 2.3);
  const shown = new Map<Marble, { ball: THREE.Mesh; spot: THREE.Mesh; tilt: THREE.Quaternion }>();
  const Z = new THREE.Vector3(0, 0, 1);
  function place() {
    for (const [m, { ball: b, spot }] of shown)
      if (!run.marbles.includes(m)) {
        scene.remove(b, spot);
        shown.delete(m);
      }
    for (const m of run.marbles) {
      let one = shown.get(m);
      if (!one) {
        one = {
          ball: add(ball, look.balls[m.colour], scene),
          spot: add(flat, look.spots[m.colour], scene),
          tilt: new THREE.Quaternion().setFromEuler(new THREE.Euler(m.card * 1.7, m.card * 2.3, 0)),
        };
        one.spot.castShadow = one.spot.receiveShadow = false;
        one.spot.renderOrder = 1;
        shown.set(m, one);
      }
      one.ball.position.copy(m.at);
      const way = m.rest ? 1 : Math.sign(m.piece.at(m.s).way.x) || 1;
      one.ball.quaternion.setFromAxisAngle(Z, -m.turned * way).multiply(one.tilt);
      one.spot.position.set(m.at.x - (from.x / from.z) * 3, m.at.y - (from.y / from.z) * 3, 0.06);
      one.ball.visible = m.s >= 0 || m.rest;
      one.spot.visible = one.ball.visible;
    }
  }

  const lens = new THREE.PerspectiveCamera(30, 1, 20, 400);
  let unit = 1;
  let high = 0;
  let view = 0;
  function measure() {
    const w = canvas.parentElement!.clientWidth;
    view = innerHeight;
    unit = w / wide;
    high = Math.round(view * (1 + SPARE * 2));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, high);
    lens.aspect = w / high;
    lens.fov = (Math.atan(high / unit / 2 / FAR) * 360) / Math.PI;
    lens.updateProjectionMatrix();
    const reach = Math.max(wide, high / unit) * 0.62;
    Object.assign(sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 10,
      far: 220,
    });
    sun.shadow.camera.updateProjectionMatrix();
  }

  // The picture sits on the page and moves with it, so the words and the wood never drift apart
  let shownAt = -1;
  function frameUp() {
    const top = scrollY - view * SPARE;
    canvas.style.transform = `translateY(${top}px)`;
    const y = -(top + high / 2) / unit;
    if (y !== shownAt) {
      shownAt = y;
      lens.position.set(wide / 2, y, FAR);
      lens.lookAt(wide / 2, y, 0);
      sun.position.set(wide / 2, y, 0).add(from);
      sun.target.position.set(wide / 2, y, 0);
    }
    const [a, b] = [y + high / unit / 2 + 12, y - high / unit / 2 - 12];
    plan.stops.forEach((stop, i) => {
      const above = i ? 40 : 0;
      machines[i].group.visible = -stop.top + above > b && -stop.top - stop.high - 8 < a;
    });
  }

  // What each press leads to, told when it has really happened
  const waiting: { marble: Marble; at: (name: string) => string | undefined; id: string }[] = [];
  const hear = (name: string) => {
    const skill = /^skill (\d+)$/.exec(name);
    if (skill) sound.note(Number(skill[1]));
    else if (/^(checkin in)$/.test(name)) sound.play('yes');
    else if (name === 'checkin out') sound.play('no');
    else if (name === 'wallet drop') sound.play('coin');
    else if (/^peg|^name \d bowl/.test(name)) sound.play('knock');
    else if (!/^tube|^site lane/.test(name)) sound.play('tock');
  };
  run.onto = (piece, marble) => {
    const { name } = piece;
    for (const machine of machines) machine.onto?.(name, marble);
    const mid = (-(marble.at.y * unit) - scrollY) / view;
    if (mid > -0.05 && mid < 1.05) hear(name);
    for (let i = waiting.length - 1; i >= 0; i--) {
      const w = waiting[i];
      const text = w.marble === marble && w.at(name);
      if (!text) continue;
      hooks.onSay(w.id, text);
      waiting.splice(i, 1);
    }
  };
  const tell = (id: string, marble: Marble, at: (name: string) => string | undefined) => {
    for (let i = waiting.length - 1; i >= 0; i--) if (waiting[i].id === id) waiting.splice(i, 1);
    waiting.push({ id, marble, at });
  };
  let asked = false;
  const acts: Record<string, () => void> = {
    'check-in-box'() {
      const [, twin] = run.sendTwice();
      hooks.onSay('check-in-box', 'The first tap checks you in.');
      tell('check-in-box', twin, (n) =>
        n === 'checkin out'
          ? 'The first tap checked you in. The second one didn’t count.'
          : undefined,
      );
    },
    'city-wallet'() {
      const both = run.payTwice();
      hooks.onSay('city-wallet', 'Both are on their way to the same wallet.');
      let through = 0;
      for (const m of both)
        waiting.push({
          id: 'city-wallet',
          marble: m,
          at: (n) => {
            if (n !== 'wallet drop') return undefined;
            through++;
            return through === 2
              ? 'One after the other, and both count.'
              : 'The first one went through.';
          },
        });
    },
    'coding-challenges'() {
      const on = run.lift.on;
      const m = run.drop('runner in');
      asked = true;
      hooks.onSay('coding-challenges', on ? 'It was already on.' : 'The server is starting.');
      tell('coding-challenges', m, (n) =>
        n === 'runner lift' ? 'It’s on. It turns off when nobody runs anything.' : undefined,
      );
    },
    'class-bot'() {
      const m = run.drop('bot in');
      hooks.onSay('class-bot', 'It’s looking for the answer.');
      let slot = 0;
      tell('class-bot', m, (n) => {
        const peg = /^peg 2 (\d) (\d)$/.exec(n);
        if (peg) slot = Number(peg[1]) + Number(peg[2]);
        if (!/^bot (floor|end)/.test(n)) return undefined;
        return slot < 2
          ? `It found this one in the textbook, on ${sources[slot].toLowerCase()}.`
          : `It found this one in the lecture, ${sources[slot].toLowerCase()}.`;
      });
    },
    'chess-engine'() {
      const { long } = plan.pieces['tube 5'];
      run.drop('chess start');
      const slow = run.drop('tube 5', long - 5);
      hooks.onSay('chess-engine', 'Stockfish took the short tube.');
      const done = (n: string) =>
        n === 'chess out' ? 'Mine got there too, but it needed far longer.' : undefined;
      tell('chess-engine', slow, done);
    },
  };

  // Rolling along with one marble. Any scroll of your own stops it.
  let friend: Marble | null = null;
  let aim = 0;
  const letGo = () => {
    if (!friend) return;
    friend = null;
    hooks.onFollow(false);
  };
  const keys = (e: KeyboardEvent) => {
    if (/^(Arrow|Page|Home|End| )/.test(e.key) && !(e.target as HTMLElement).closest('button, a'))
      letGo();
  };

  // A press on the wall
  const ray = new THREE.Raycaster();
  const spotOf = (e: PointerEvent | MouseEvent) => {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(
        ((e.clientX - box.left) / box.width) * 2 - 1,
        1 - ((e.clientY - box.top) / box.height) * 2,
      ),
      lens,
    );
  };
  const paper = () => ray.intersectObjects(sheets)[0]?.object.userData.paper as number | undefined;
  const key = () => {
    const d = ray.ray;
    const t = (3 - d.origin.z) / d.direction.z;
    const [x, y] = [d.origin.x + d.direction.x * t, d.origin.y + d.direction.y * t];
    return plan.keys.findIndex(
      ({ at }) => Math.abs(at[0] - x) < 1.5 && Math.abs(at[1] - 1.4 - y) < 1.6,
    );
  };
  const press = (e: MouseEvent) => {
    spotOf(e);
    const p = paper();
    if (p !== undefined) return hooks.onPaper(p);
    const k = key();
    if (k >= 0) {
      sound.note(k);
      machines.find((m) => m.id === 'skills')!.onto!(`skill ${k}`, run.marbles[0]);
      hooks.onSkill(k);
    }
  };
  const hover = (e: PointerEvent) => {
    spotOf(e);
    canvas.style.cursor = paper() !== undefined || key() >= 0 ? 'pointer' : '';
  };

  let frame = 0;
  let last = 0;
  let time = 0;
  let since = 0;
  let slow = 0;
  let gone = false;
  function step(dt: number) {
    time += dt;
    since += dt;
    if (since > EVERY && run.marbles.filter((m) => !m.rest).length < MOST) {
      since = 0;
      run.drop();
    }
    run.step(dt);
    if (asked && !run.lift.on && run.lift.idle > 5) {
      asked = false;
      hooks.onSay('coding-challenges', 'Nobody ran anything for a while, so it’s off again.');
    }
    for (const m of machines) if (m.group.visible) m.step(dt, time);
    if (!friend) return;
    if (friend.rest) return letGo();
    const to = -friend.at.y * unit - view * 0.46;
    aim += (to - aim) * (1 - Math.exp(-dt * 5));
    scrollTo({ top: aim, behavior: 'instant' });
  }
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (!calm) step(dt);
    place();
    frameUp();
    renderer.render(scene, lens);
    // Fewer pixels when the graphics chip can't keep up
    slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && ratio > 1) {
      ratio = Math.max(1, ratio * 0.75);
      slow = 0;
      measure();
    }
  }

  measure();
  // When you arrive there are already some on the way
  for (let i = 0; i < 13; i++) {
    run.drop();
    for (let t = 0; t < EVERY; t += 1 / 60) run.step(1 / 60);
  }
  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    hooks.onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('click', press);
  canvas.addEventListener('pointermove', hover);
  addEventListener('resize', measure);
  addEventListener('wheel', letGo, { passive: true });
  addEventListener('touchmove', letGo, { passive: true });
  addEventListener('keydown', keys);
  const hide = () => {
    cancelAnimationFrame(frame);
    if (!document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  };
  document.addEventListener('visibilitychange', hide);
  frame = requestAnimationFrame((now) => {
    last = now;
    draw(now);
    hooks.onFirstFrame();
  });

  return {
    act(id) {
      acts[id]?.();
    },
    host(i) {
      run.setHost(i);
      hooks.onHost(i);
    },
    skill(i) {
      run.picked = i;
      sound.note(i);
    },
    drop() {
      run.drop();
    },
    follow(on) {
      if (!on) return letGo();
      friend = run.drop();
      aim = scrollY;
      hooks.onFollow(true);
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('click', press);
      canvas.removeEventListener('pointermove', hover);
      removeEventListener('resize', measure);
      removeEventListener('wheel', letGo);
      removeEventListener('touchmove', letGo);
      removeEventListener('keydown', keys);
      document.removeEventListener('visibilitychange', hide);
      scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      renderer.dispose();
    },
  };
}
