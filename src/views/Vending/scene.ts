import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { drawnCard, type LiveCard } from './cards';
import { goodByCode, goodById, type Card, type Good } from './goods';
import { bangkokClock, skyAt } from './hour';
import { back, placeOf } from './labels';
import {
  FRONT_Z,
  GLASS_Z,
  MIDDLE,
  Machine,
  PANEL_X,
  PITCH,
  TRAY_X,
  bagSize,
  depthOf,
  heightOf,
  type Item,
  type Slot,
} from './machine';
import { LiddedBox, TornBag, type Openable } from './packet';
import type { Sound } from './sound';
import { SEAT, Street, standard, texture } from './street';
import { tearTo } from './tear';

export type Place = 'street' | 'stool';

export interface Hooks {
  onHold: (id: string | null) => void;
  onOpen: (open: boolean) => void;
  onCard: (index: number) => void;
  // How far along a card you can work is
  onStep: (step: number) => void;
  onSkill: (index: number) => void;
  onPlace: (place: Place) => void;
  onZoom: (zoomed: boolean) => void;
  // While something is on its way down
  onDrop: (dropping: boolean) => void;
  onDisplay: () => void;
  onTag: (name: string | null, x: number, y: number) => void;
  onFirstFrame: () => void;
  onLost: () => void;
}

interface Options {
  // Reduced motion: nothing falls or swings, things are simply there
  calm: boolean;
  sound: Sound;
  hour?: number;
}

interface Drop {
  slot: Slot;
  pack: THREE.Group;
  phase: 'turn' | 'lean' | 'rest' | 'stuck' | 'fall' | 'tray';
  t: number;
  turned: number;
  from: number;
  filled: boolean;
  freed: boolean;
  pace: number;
  tilt: number;
  tiltV: number;
  pz: number;
  x: number;
  y: number;
  z: number;
  vy: number;
  roll: number;
  rollV: number;
  bounces: number;
  still: number;
  squash: number;
  squashV: number;
}

interface Print {
  mesh: THREE.Group;
  card: Card;
  live: LiveCard | null;
  map: THREE.Texture | null;
  velocity: THREE.Vector3;
  flick: number;
  flickT: number;
}

interface Held {
  item: Item;
  group: THREE.Group;
  velocity: THREE.Vector3;
  yaw: number;
  yawTo: number;
  yawV: number;
  pitch: number;
  t: number;
  dragging: 'no' | 'turn' | 'tear' | 'card';
  hinted: boolean;
  opener: Openable | null;
  torn: number;
  tearing: boolean;
  open: boolean;
  openT: number;
  prints: Print[];
  index: number;
  zoom: boolean;
  cardDrag: number;
  skill: number;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt);
const TAU = Math.PI * 2;

const GRAVITY = 25;
const TRAY_FLOOR = 0.32;
const LIP = 0.3;
// How much of a packet is torn before you've touched it
const LOOSE = 0.24;

// Where things go when you put them down: against the machine first, then on the ground
const SPOTS: [number, number, boolean][] = [
  [-1.62, 0.98, false],
  [0.86, 0.98, false],
  [1.45, 1, false],
  [-2.25, 0.5, false],
  [-1.75, 1.75, true],
  [0.2, 1.8, true],
  [1.3, 1.75, true],
  [-2.75, 1.3, true],
  [2.35, 1.5, true],
  [-0.8, 1.95, true],
  [2.4, 0.75, true],
  [-3.3, 0.9, true],
];

function roundedCard(w: number, h: number) {
  const r = Math.min(w, h) * 0.035;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 + r, -h / 2);
  shape.lineTo(w / 2 - r, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r);
  shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  shape.lineTo(-w / 2, -h / 2 + r);
  shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geometry = new THREE.ShapeGeometry(shape, 6);
  const at = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / w + 0.5, at.getY(i) / h + 0.5);
  return geometry;
}

export function startMachine(canvas: HTMLCanvasElement, hooks: Hooks, options: Options) {
  const { calm, sound } = options;
  let phone = innerWidth < 760;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  let sharpness = Math.min(devicePixelRatio, phone ? 2 : 1.75);
  renderer.setPixelRatio(sharpness);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#07080a');
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environment = env;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 70);
  camera.layers.enable(1);
  scene.add(camera);

  const machine = new Machine(env, phone);
  scene.add(machine.group);
  const street = new Street(scene, calm, phone);
  street.onPass = () => sound.pass();
  const silver = standard('#d5dade', {
    metalness: 0.75,
    roughness: 0.36,
    envMap: env,
    envMapIntensity: 0.8,
    side: THREE.BackSide,
  });
  const cardboard = standard('#cbb898', { roughness: 0.9, side: THREE.BackSide });

  // ---------- light

  const top = new THREE.SpotLight('#e6f4ff', 26, 9, 0.82, 0.6, 1.6);
  top.position.set(MIDDLE, 5, 1.75);
  top.target.position.set(MIDDLE, 1.6, -0.3);
  top.castShadow = true;
  top.shadow.mapSize.set(1024, 1024);
  top.shadow.camera.near = 0.3;
  top.shadow.camera.far = 6;
  top.shadow.bias = -0.0006;
  top.shadow.normalBias = 0.02;
  const fill = new THREE.PointLight('#dff0fa', 5.5, 7, 1.5);
  fill.position.set(MIDDLE, 2.5, 1.95);
  const trayLight = new THREE.PointLight('#fff0d0', 0, 2, 1.4);
  trayLight.position.set(TRAY_X, 0.8, 0.5);
  machine.group.add(top, top.target, fill, trayLight);
  // Lights whatever is in your hand, and nothing else until something is
  const hand = new THREE.DirectionalLight('#ffffff', 0);
  hand.position.set(-1.4, 1.6, 2);
  hand.target.position.set(0, 0, -2);
  camera.add(hand, hand.target);
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({
      color: '#050607',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  veil.layers.set(1);
  veil.position.z = -4;
  veil.renderOrder = 50;
  veil.visible = false;
  camera.add(veil);

  let clock = '';
  const readClock = () => {
    const { hour, minute } = bangkokClock(new Date());
    const at = options.hour ?? hour + minute / 60;
    clock = `${String(Math.floor(at)).padStart(2, '0')}:${String(Math.round((at % 1) * 60) % 60).padStart(2, '0')}`;
    const sky = skyAt(at);
    street.setSky(sky);
    scene.environmentIntensity = 0.07 + sky.day * 0.3;
  };
  readClock();
  const clockTimer = setInterval(readClock, 20000);

  // ---------- what's going on

  let held: Held | null = null;
  let job: Drop | null = null;
  let queued: string | null = null;
  let typed = '';
  let messageUntil = 0;
  let overSlot: Slot | null = null;
  let tagged: { name: string; at: () => THREE.Vector3 } | null = null;
  let place: Place = 'street';
  let drops = 0;
  let tornBefore = false;
  let paused = false;
  let gone = false;
  const ground: (THREE.Group | null)[] = [];
  const flying = new Map<
    THREE.Group,
    {
      t: number;
      from: THREE.Vector3;
      to: THREE.Vector3;
      q0: THREE.Quaternion;
      q1: THREE.Quaternion;
      sticker: boolean;
    }
  >();
  const scraps: { mesh: THREE.Object3D; v: THREE.Vector3; spin: THREE.Vector3; t: number }[] = [];
  const rock = { x: 0, vx: 0, z: 0, vz: 0 };
  const flap = { a: 0, v: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let near = 0;
  let eyeY = 0;
  let swing = 0;
  let side = -1;
  let load = 0;
  let sit = 0;
  // On a phone you walk in from the side, which shows there's more street than fits
  let pan = phone && !calm ? 2.6 : 0;
  let panTo = 0;
  let panV = 0;
  let cameraDistance = 11;
  const look = V(0, 2.3, 0);

  const idle = () => {
    if (job?.phase === 'stuck') return 'Stuck. Hit\nthe glass';
    if (typed) return `${typed}_`;
    if (drops) return Math.floor(time / 6) % 3 === 2 ? `${clock}\nin Bangkok` : 'Pick\nsomething';
    return ['Pick\nsomething', 'Not sure?\nTry A1', `${clock}\nin Bangkok`][
      Math.floor(time / 5) % 3
    ];
  };
  const flash = (line: string, ms = 1800) => {
    machine.say(line);
    messageUntil = performance.now() + ms;
  };

  // ---------- buying

  function order(code: string) {
    const slot = machine.slots.find((s) => s.item.code === code);
    if (!slot) return;
    if (place === 'stool') stand();
    if (job?.phase === 'stuck') return shove();
    // The one that got stuck is on its way now, and that's all you asked for
    if (job?.freed) return void (job.phase === 'tray' && take());
    if (job?.phase === 'tray') take();
    if (job) {
      queued = code;
      job.pace = 4;
      return;
    }
    if (held) putDown();
    flash(code, 4000);
    setOver(null);
    if (calm) {
      const pack = machine.make(slot.item);
      machine.group.add(pack);
      pack.position.set(slot.x, slot.y + 0.4, 0.3);
      hold(pack);
      return;
    }
    machine.sharpen(slot.item);
    job = {
      slot,
      pack: slot.packs[0],
      phase: 'turn',
      t: 0,
      turned: 0,
      from: slot.turns,
      filled: false,
      freed: false,
      // The first one is a show. After that you know the machine.
      pace: drops ? 2.1 : 1,
      tilt: 0,
      tiltV: 0,
      pz: 0,
      x: 0,
      y: 0,
      z: 0,
      vy: 0,
      roll: 0,
      rollV: 0,
      bounces: 0,
      still: 0,
      squash: 0,
      squashV: 0,
    };
    drops++;
    hooks.onDrop(true);
    sound.motor(1.2 / job.pace);
  }

  function shove(direction = 1) {
    sound.thud(0.5);
    if (calm) return;
    rock.vz += direction * 1.5;
    rock.vx += 0.5;
    for (const slot of machine.slots) slot.wobbleV = (Math.random() - 0.3) * 2.4;
    if (job?.phase === 'stuck') {
      job.phase = 'rest';
      job.t = -0.12;
      job.freed = true;
    } else if (!job) flash('Hey', 900);
  }

  function take() {
    if (job?.phase !== 'tray') return;
    const { pack } = job;
    flap.v -= 9;
    sound.flap();
    job = null;
    hooks.onDrop(false);
    hold(pack, V(0, 1.2, 4.5));
  }

  // ---------- holding

  const itemOf = (group: THREE.Group) => group.userData.item as Item;

  function hold(group: THREE.Group, velocity = V()) {
    if (held) putDown();
    const item = itemOf(group);
    flying.delete(group);
    scene.attach(group);
    group.traverse((o) => o.layers.set(1));
    const skins = machine.sharpen(item);
    if (item !== 'sticker' && item.kind !== 'can' && !skins.back.map) {
      skins.back.map = texture(back(item));
      skins.back.color.set('#ffffff');
      skins.back.needsUpdate = true;
    }
    const at = ground.indexOf(group);
    if (at >= 0) ground[at] = null;
    const opener = (group.userData.opener as Openable | undefined) ?? null;
    held = {
      item,
      group,
      velocity,
      yaw: 0,
      yawTo: 0,
      yawV: 0,
      pitch: 0,
      t: 0,
      dragging: 'no',
      hinted: false,
      opener,
      torn: opener ? 1 : 0,
      tearing: false,
      open: false,
      openT: 0,
      prints: [],
      index: 0,
      zoom: false,
      cardDrag: 0,
      skill: 0,
    };
    veil.visible = true;
    setOver(null);
    if (item !== 'sticker' && item.kind !== 'can') makePrints(held, item);
    hooks.onHold(item === 'sticker' ? 'say-hi' : item.id);
    if (opener) finishOpening();
  }

  function putDown() {
    if (!held) return;
    const { group, item, prints } = held;
    held = null;
    for (const print of prints) discard(print);
    hooks.onHold(null);
    group.traverse((o) => o.layers.set(0));
    const flight = {
      t: calm ? 1 : 0,
      from: group.position.clone(),
      to: V(),
      q0: group.quaternion.clone(),
      q1: new THREE.Quaternion(),
      sticker: item === 'sticker',
    };
    if (item === 'sticker') {
      flight.to.set(PANEL_X, 1.32, FRONT_Z + 0.012);
      flight.q1.setFromEuler(new THREE.Euler(0, 0, -0.05));
    } else {
      let spot = ground.findIndex((g) => !g);
      if (spot < 0) spot = ground.length;
      // Never more than there's room for: the oldest one is tidied away
      if (spot >= SPOTS.length) {
        spot = 0;
        const oldest = ground[0]!;
        scene.remove(oldest);
        const shell = oldest.userData.shell as THREE.Mesh;
        machine.hits.splice(machine.hits.indexOf(shell), 1);
      }
      ground[spot] = group;
      const [x, z, flat] = SPOTS[spot];
      const can = item.kind === 'can';
      const lean = spot % 2 ? 1 : -1;
      const height = heightOf(item);
      flight.to.set(
        x,
        can ? 0.26 : flat ? depthOf(item) / 2 + 0.005 : (height / 2) * Math.cos(0.2) + 0.01,
        z + (can ? 0.05 : 0),
      );
      flight.q1.setFromEuler(
        new THREE.Euler(
          can ? 0 : flat ? -Math.PI / 2 : -0.2,
          0,
          can ? 0 : lean * (flat ? 0.35 + spot * 0.13 : 0.06),
          'YXZ',
        ),
      );
      const shell = group.userData.shell as THREE.Object3D;
      if (!machine.hits.includes(shell)) machine.hits.push(shell);
    }
    flying.set(group, flight);
    typed = '';
    messageUntil = 0;
  }

  function turn(direction = 1) {
    if (!held || held.open) return;
    held.hinted = true;
    sound.crinkle();
    if (itemOf(held.group) !== 'sticker' && (held.item as Good | { kind: 'can' }).kind === 'can') {
      skill(held.skill + direction);
      return;
    }
    held.yawTo += direction * Math.PI;
    if (calm) held.yaw = held.yawTo;
  }

  function skill(index: number) {
    if (!held || held.item === 'sticker' || held.item.kind !== 'can') return;
    const count = held.item.skills.length;
    held.skill = ((index % count) + count) % count;
    const wanted = -(placeOf(held.item, held.skill) - 0.25) * TAU;
    // The short way round
    held.yawTo = wanted + Math.round((held.yaw - wanted) / TAU) * TAU;
    held.hinted = true;
    if (calm) held.yaw = held.yawTo;
    sound.tick();
    hooks.onSkill(held.skill);
  }

  // ---------- opening

  const loader = new THREE.TextureLoader();

  function makePrints(h: Held, good: Good) {
    h.prints = good.inside.map((card) => {
      const live = card.drawn ? drawnCard[card.drawn]() : null;
      const w = Math.min(1, card.ratio);
      const height = w / card.ratio;
      const material = new THREE.MeshBasicMaterial({ color: '#262a2e', toneMapped: false });
      let map: THREE.Texture | null = null;
      const show = (ready: THREE.Texture) => {
        ready.colorSpace = THREE.SRGBColorSpace;
        ready.anisotropy = 8;
        material.map = ready;
        material.userData.full = new THREE.Color('#ffffff');
        material.needsUpdate = true;
      };
      if (live) {
        live.at(0);
        map = texture(live.canvas);
        show(map);
      } else if (card.src) map = loader.load(card.src, show);
      const mesh = new THREE.Group();
      const geometry = roundedCard(w, height);
      const reverse = new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({ color: good.bg, side: THREE.BackSide }),
      );
      mesh.add(new THREE.Mesh(geometry, material), reverse);
      // Photos have a pale edge, like the cards that used to come in crisps
      if (!live) {
        const edge = new THREE.Mesh(
          roundedCard(w + 0.022, height + 0.022),
          new THREE.MeshBasicMaterial({ color: '#f3f1ea', side: THREE.DoubleSide }),
        );
        edge.position.z = -0.0015;
        reverse.position.z = -0.003;
        mesh.add(edge);
      }
      mesh.traverse((o) => o.layers.set(1));
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, card, live, map, velocity: V(), flick: 0, flickT: 1 };
    });
  }

  function discard(print: Print) {
    scene.remove(print.mesh);
    print.map?.dispose();
    for (const child of print.mesh.children as THREE.Mesh[]) {
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
    }
  }

  // Swaps the sealed packet for one that can be torn. They look the same at this point.
  function readyToTear(h: Held) {
    if (h.opener || h.item === 'sticker' || h.item.kind === 'can') return h.opener;
    const good = h.item;
    const { front, back: reverse, side: edge } = machine.skin(good);
    const opener =
      good.kind === 'box'
        ? new LiddedBox(bagSize(good), front, reverse, edge, cardboard)
        : new TornBag(bagSize(good), front, reverse, silver);
    opener.traverse((o) => {
      o.layers.set(1);
      o.castShadow = true;
    });
    const shell = h.group.userData.shell as THREE.Mesh;
    shell.material = new THREE.MeshBasicMaterial({ visible: false });
    h.group.add(opener);
    h.group.userData.opener = opener;
    h.opener = opener;
    return opener;
  }

  function open() {
    const h = held;
    if (!h || h.open || h.tearing || h.item === 'sticker' || h.item.kind === 'can') return;
    h.yawTo = Math.round(h.yaw / TAU) * TAU;
    h.hinted = true;
    readyToTear(h);
    if (calm) {
      h.yaw = h.yawTo;
      h.torn = 1;
      h.opener?.tear(1);
      finishOpening();
      return;
    }
    h.tearing = true;
    sound.tear(0.42);
  }

  function finishOpening() {
    const h = held;
    if (!h || h.open) return;
    h.open = true;
    h.openT = 0;
    h.tearing = false;
    h.dragging = 'no';
    h.pitch = 0;
    if (h.opener instanceof TornBag && h.opener.strip.parent) {
      const { strip } = h.opener;
      scene.attach(strip);
      h.opener.dropStrip();
      if (calm) scene.remove(strip);
      else {
        scene.add(strip);
        // Down on the left, clear of the words
        scraps.push({ mesh: strip, v: V(-1.3, 0.7, 0.4), spin: V(3, 2, 5), t: 0 });
      }
    } else h.opener?.dropStrip();
    tornBefore = true;
    if (h.prints.length) sound.slide();
    hooks.onOpen(true);
    hooks.onCard(0);
  }

  function card(step: number) {
    const h = held;
    if (!h?.open || h.prints.length < 2) return;
    const count = h.prints.length;
    const leaving = h.prints[h.index];
    leaving.live?.reset?.();
    leaving.flick = step > 0 ? -1 : 1;
    leaving.flickT = 0;
    h.index = (h.index + step + count) % count;
    h.openT = Math.max(h.openT, 1);
    if (h.zoom) zoom(false);
    sound.slide();
    hooks.onCard(h.index);
  }

  function work() {
    const live = held?.open ? held.prints[held.index]?.live : null;
    if (!live?.press) return;
    sound.click();
    hooks.onStep(live.press());
  }

  function zoom(on: boolean) {
    if (!held?.open || !held.prints.length) return;
    held.zoom = on;
    hooks.onZoom(on);
  }

  // ---------- the stool

  function sitDown() {
    if (held) putDown();
    if (place !== 'stool') sound.drag();
    place = 'stool';
    setOver(null);
    hooks.onPlace(place);
  }

  function stand() {
    if (place === 'street') return;
    place = 'street';
    hooks.onPlace(place);
  }

  // ---------- pointing at things

  const ray = new THREE.Raycaster();
  ray.layers.enable(1);
  const spot = new THREE.Vector2();
  let down: { x: number; y: number; moved: number; lx: number; ly: number; t: number } | null =
    null;

  const stoolHit = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.2, 0.9),
    new THREE.MeshBasicMaterial(),
  );
  stoolHit.visible = false;
  stoolHit.position.set(SEAT.x, 0.6, SEAT.z);
  stoolHit.userData = { stool: true };
  scene.add(stoolHit);
  machine.hits.push(stoolHit, street.cat.hit, ...street.hits);
  (machine.sticker.userData.shell as THREE.Object3D).userData.isSticker = true;
  machine.hits.push(machine.sticker.userData.shell as THREE.Object3D);

  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    spot.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(spot, camera);
  };

  // The glass and the body stand in front of the shelves, so look a bit further in
  function under(e: PointerEvent) {
    aim(e);
    const found = ray.intersectObjects(machine.hits, false);
    if (!found.length) return null;
    const thing = found.find((f) => !f.object.userData.body);
    return thing && thing.distance - found[0].distance < 1.6 ? thing.object : found[0].object;
  }

  const touches = (e: PointerEvent, object: THREE.Object3D) => {
    aim(e);
    return ray.intersectObject(object, true)[0] ?? null;
  };

  // The top edge is easy to grab, also a little outside it, where the loose corner sticks out
  const sheet = new THREE.Plane();
  function onSeal(e: PointerEvent) {
    if (!held || held.open || held.item === 'sticker' || held.item.kind === 'can') return false;
    if (Math.cos(held.yaw) < 0.7) return false;
    aim(e);
    const { group, item } = held;
    sheet.setFromNormalAndCoplanarPoint(
      V(0, 0, 1).applyQuaternion(group.quaternion),
      group.position,
    );
    const at = ray.ray.intersectPlane(sheet, V());
    if (!at) return false;
    group.worldToLocal(at);
    const { w, h } = bagSize(item);
    return Math.abs(at.x) < w * 0.64 && at.y > h * 0.3 && at.y < h * 0.62;
  }

  function setOver(slot: Slot | null, other: THREE.Object3D | null = null) {
    if (overSlot !== slot) {
      if (overSlot) overSlot.over = 0;
      overSlot = slot;
      if (slot) {
        slot.over = 1;
        if (!job && !typed) {
          machine.say(slot.item.code);
          messageUntil = Infinity;
        }
      } else if (messageUntil === Infinity) messageUntil = 0;
    }
    if (slot) {
      tagged = { name: slot.item.name, at: () => V(slot.x, slot.y - 0.2, 0.5) };
      return;
    }
    if (!other) {
      tagged = null;
      return;
    }
    const data = other.userData;
    const name = data.stool
      ? 'Sit down'
      : data.display
        ? 'Full list'
        : data.isSticker
          ? 'Say hi'
          : data.cat
            ? 'Cat'
            : data.prize
              ? 'What did it win?'
              : data.product
                ? (itemOf(data.product) as Good).name
                : null;
    tagged = name
      ? {
          name,
          at: () => {
            const p = other.getWorldPosition(V());
            p.y += data.display ? -0.12 : data.stool ? 0.75 : data.cat ? 1.1 : 0.45;
            return p;
          },
        }
      : null;
  }

  function press(letter: string) {
    const key = machine.keys[letter];
    if (!key) return;
    key.pressed = 1;
    sound.click();
    if (letter >= 'A') {
      typed = letter;
      messageUntil = 0;
      machine.say(idle());
    } else if (typed) {
      const code = typed + letter;
      typed = '';
      order(code);
    } else flash('Letter\nfirst', 1200);
  }

  function tap(e: PointerEvent) {
    const object = under(e);
    const data = object?.userData;
    if (data?.cat) {
      street.cat.stroke();
      sound.purr();
      return;
    }
    if (data?.plant) {
      street.brush();
      sound.crinkle();
      return;
    }
    if (data?.meter) {
      street.surge();
      sound.click();
      return;
    }
    if (place === 'stool') {
      if (!data || data.body || data.stool) return stand();
    }
    if (job?.phase === 'tray') return take();
    if (job?.phase === 'stuck') return shove(e.clientX > innerWidth / 2 ? 1 : -1);
    if (!data) return;
    if (data.slot) order((data.slot as Slot).item.code);
    else if (data.key) press(data.key as string);
    else if (data.coin) {
      flash("It's\non me");
      sound.coin();
    } else if (data.display) hooks.onDisplay();
    else if (data.stool) sitDown();
    else if (data.isSticker) hold(machine.sticker, V(0, 0, 3));
    else if (data.prize) order('A3');
    else if (data.product) hold(data.product as THREE.Group, V(0, 1, 2));
    else if (data.flap) {
      flap.v -= 5;
      sound.flap();
      flash('Nothing\nyet', 1200);
    } else if (job) job.pace = 4;
    else shove(e.clientX > innerWidth / 2 ? 1 : -1);
  }

  const onDown = (e: PointerEvent) => {
    sound.wake();
    down = {
      x: e.clientX,
      y: e.clientY,
      moved: 0,
      lx: e.clientX,
      ly: e.clientY,
      t: performance.now(),
    };
    canvas.setPointerCapture(e.pointerId);
    if (!held) return;
    held.yawV = 0;
    held.dragging = 'turn';
    if (held.open) {
      held.dragging =
        held.prints.length && touches(e, held.prints[held.index].mesh) ? 'card' : 'no';
      return;
    }
    if (onSeal(e)) held.dragging = 'tear';
  };

  const onMove = (e: PointerEvent) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
    if (down) {
      const dx = e.clientX - down.lx;
      const dy = e.clientY - down.ly;
      down.lx = e.clientX;
      down.ly = e.clientY;
      down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
      if (down.moved < 6) return;
      if (!held) {
        if (phone && place === 'street' && !job) panTo = clamp(panTo - dx * 0.0085, 0, 3.4);
        return;
      }
      held.hinted = true;
      if (held.dragging === 'tear') {
        const wide = innerWidth * (phone ? 0.5 : 0.17);
        const torn = tearTo(held.torn, Math.abs(e.clientX - down.x) / wide);
        if (torn > held.torn) {
          readyToTear(held);
          if (held.torn <= LOOSE) sound.tear(0.3);
          held.torn = torn;
          held.opener?.tear(torn);
          if (torn >= 1) finishOpening();
        }
      } else if (held.dragging === 'card') held.cardDrag += dx;
      else if (held.dragging === 'turn') {
        held.yaw += dx * 0.0105;
        held.yawV = mix(held.yawV, dx * 0.63, 0.4);
        held.pitch = clamp(held.pitch + dy * 0.006, -0.7, 0.7);
      }
      return;
    }
    if (e.pointerType === 'touch') return;
    if (held) {
      const overCard = held.open && held.prints.length && touches(e, held.prints[held.index].mesh);
      const hit = !held.open && touches(e, held.group);
      canvas.style.cursor = overCard
        ? held.zoom
          ? 'zoom-out'
          : 'zoom-in'
        : onSeal(e)
          ? 'ew-resize'
          : hit
            ? 'grab'
            : 'default';
      return;
    }
    const object = under(e);
    const data = object?.userData;
    setOver((data?.slot as Slot) ?? null, data && !data.slot && !data.body ? object : null);
    canvas.style.cursor = data && !data.body ? 'pointer' : 'default';
  };

  const onUp = (e: PointerEvent) => {
    const d = down;
    down = null;
    if (!d) return;
    const h = held;
    if (!h) {
      if (phone && d.moved > 10 && place === 'street' && !job) {
        // Comes to rest on the window, the keypad or the stool
        const stops = [0, 1.75, 3.4];
        const aimAt = panTo + panV * 0.12;
        panTo = stops.reduce((a, b) => (Math.abs(b - aimAt) < Math.abs(a - aimAt) ? b : a));
        return;
      }
      if (d.moved > 10) shove(e.clientX < d.x ? 1 : -1);
      else tap(e);
      return;
    }
    const was = h.dragging;
    h.dragging = 'no';
    if (d.moved > 6) {
      if (was === 'card') {
        if (Math.abs(h.cardDrag) > innerWidth * 0.06) card(h.cardDrag < 0 ? 1 : -1);
        h.cardDrag = 0;
      } else if (was === 'tear') {
        if (h.torn > 0.45 && !h.open) h.tearing = true;
      } else if (was === 'turn') {
        if (h.item !== 'sticker' && h.item.kind === 'can') {
          const can = h.item;
          const aimAt = h.yaw + h.yawV * 0.14;
          const off = (i: number) => {
            const wanted = -(placeOf(can, i) - 0.25) * TAU;
            return Math.abs(aimAt - wanted - Math.round((aimAt - wanted) / TAU) * TAU);
          };
          const nearest = can.skills.reduce((a, _, i) => (off(i) < off(a) ? i : a), 0);
          h.yaw = h.yaw % TAU;
          skill(nearest);
        } else {
          h.yawTo = Math.round((h.yaw + h.yawV * 0.16) / Math.PI) * Math.PI;
          if (Math.abs(h.yawV) > 2) sound.crinkle();
        }
      }
      return;
    }
    if (h.open) {
      if (was === 'card') zoom(!h.zoom);
      else if (h.zoom) zoom(false);
      else putDown();
      return;
    }
    if (was === 'tear') open();
    else if (touches(e, h.group)) {
      turn();
    } else putDown();
  };

  const onCancel = () => {
    down = null;
    if (held) {
      held.dragging = 'no';
      held.cardDrag = 0;
    }
  };
  const onLeave = () => {
    if (!down) setOver(null);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onCancel);
  canvas.addEventListener('pointerleave', onLeave);

  // Shaking the phone shakes the machine
  let lastShake = 0;
  const onMotion = (e: DeviceMotionEvent) => {
    const a = e.acceleration;
    if (!a || job?.phase !== 'stuck') return;
    const strength = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0);
    if (strength < 11 || performance.now() - lastShake < 500) return;
    lastShake = performance.now();
    shove((a.x ?? 0) > 0 ? 1 : -1);
  };
  addEventListener('devicemotion', onMotion);

  const onLost = (e: Event) => {
    e.preventDefault();
    if (!gone) hooks.onLost();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  // ---------- size

  function resize() {
    const w = canvas.clientWidth || innerWidth;
    const h = canvas.clientHeight || innerHeight;
    const k = 2 * Math.tan((camera.fov * Math.PI) / 360);
    phone = w < 760;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // A phone is the shape of the machine, so there the window fills it from side to side
    cameraDistance = phone
      ? Math.max(3.05 / k / camera.aspect, 5.7 / k) + 0.75
      : Math.max(6.25 / k, 4.25 / k / camera.aspect) + 0.75;
    look.set(phone ? MIDDLE : 0, phone ? 2.55 : 2.2, 0);
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // ---------- the drop: turn, lean, knock on the glass, slip, fall, bounce

  function refill(slot: Slot, drop: Drop) {
    if (drop.filled) return;
    drop.filled = true;
    slot.packs.shift();
    const next = machine.make(slot.item);
    machine.group.add(next);
    slot.packs.push(next);
    slot.off = 0;
  }

  function pose(drop: Drop, dt: number) {
    if (drop.squash) {
      drop.squashV += (-drop.squash * 420 - drop.squashV * 15) * dt;
      drop.squash += drop.squashV * dt;
    }
    const q = drop.squash;
    drop.pack.position.set(drop.x, drop.y - q * depthOf(drop.slot.item) * 0.4, drop.z);
    drop.pack.rotation.set(drop.tilt, 0, drop.roll);
    drop.pack.scale.set(1 + q * 0.5, 1 + q * 0.35, 1 - q);
  }

  function vend(drop: Drop, dt: number) {
    const { slot, pack } = drop;
    const { item } = slot;
    const height = heightOf(item);
    const depth = depthOf(item);
    const stuck = item.kind !== 'can' && !!item.stuck;
    drop.t += dt;
    if (!drop.filled) {
      drop.turned += dt;
      const p = clamp(drop.turned / 1.25, 0, 1);
      const eased =
        p < 0.12 ? (p * p) / 0.2112 : p > 0.88 ? 1 - (1 - p) ** 2 / 0.2112 : (p - 0.06) / 0.88;
      slot.off = eased;
      slot.turns = drop.from + eased;
      if (p >= 1 && drop.phase !== 'turn') refill(slot, drop);
    }
    if (drop.phase === 'turn') {
      const z = 0.02 + slot.off * PITCH;
      pack.position.set(slot.x, slot.y + height / 2 + Math.abs(Math.sin(drop.t * 38)) * 0.003, z);
      pack.rotation.set(Math.sin(drop.t * 31) * 0.012 + 0.02, 0, Math.sin(drop.t * 23) * 0.012);
      if (z >= LIP) {
        drop.phase = 'lean';
        drop.tilt = 0.03;
        drop.tiltV = 0.15;
        drop.pz = z;
      }
    }
    if (drop.phase === 'lean' || drop.phase === 'rest' || drop.phase === 'stuck') {
      const caught = stuck && !drop.freed;
      const limit = Math.asin(clamp((GLASS_Z - drop.pz) / height, 0, 1)) * (caught ? 0.62 : 1);
      if (drop.phase === 'lean' || drop.freed) {
        drop.tiltV += Math.sin(drop.tilt + 0.05) * 34 * dt;
        drop.tilt += drop.tiltV * dt;
        if (drop.tilt > limit) {
          drop.tilt = limit;
          if (drop.tiltV > 0.6) {
            sound.tok(clamp(drop.tiltV / 5, 0.2, 1));
            rock.vx += 0.05 * drop.tiltV;
          }
          drop.tiltV *= -0.28;
          if (drop.phase === 'lean' && Math.abs(drop.tiltV) < 1.1) {
            drop.phase = 'rest';
            drop.t = 0;
          }
        }
      }
      const c = Math.cos(drop.tilt);
      const s = Math.sin(drop.tilt);
      const shiver =
        drop.phase === 'stuck' ? Math.sin(drop.t * 9) * 0.03 * Math.exp(-drop.t * 2) : 0;
      pack.position.set(
        slot.x,
        slot.y + (c * height) / 2,
        drop.pz + (s * height) / 2 - depth * 0.3 * c,
      );
      pack.rotation.set(drop.tilt + shiver, 0, stuck ? drop.tilt * 0.55 : 0);
      if (stuck) pack.position.y -= drop.tilt * 0.12;
      if (drop.phase === 'rest' && caught && drop.t > 0.25) {
        drop.phase = 'stuck';
        drop.t = 0;
        messageUntil = 0;
        hooks.onDrop(false);
      }
      if (drop.phase === 'rest' && !caught) {
        drop.pz += dt * 0.2;
        if (drop.t > 0.2) {
          drop.phase = 'fall';
          drop.vy = -0.3;
          drop.tiltV = 0.5;
          drop.x = slot.x;
          drop.y = pack.position.y;
          drop.z = pack.position.z;
          drop.roll = pack.rotation.z;
          drop.rollV = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.3);
          sound.scrape();
        }
      }
      return;
    }
    if (drop.phase === 'fall') {
      for (let i = 0; i < 2; i++) {
        const q = dt / 2;
        drop.vy -= GRAVITY * q;
        drop.y += drop.vy * q;
        // Below the last shelf there's room to tip over flat
        const roomy = drop.y < 1 + height * 0.3;
        if (roomy) drop.tiltV += (Math.PI / 2 + 0.12 - drop.tilt) * 60 * q;
        drop.tilt += drop.tiltV * q;
        if (!roomy) drop.tilt = Math.min(drop.tilt, Math.asin(clamp(0.4 / height, 0, 0.95)));
        drop.roll += drop.rollV * q;
        drop.z += ((roomy ? 0.3 : 0.5) - drop.z) * (roomy ? 7 : 14) * q;
        if (drop.y < 1.7) drop.x += (clamp(slot.x, -1, -0.02) - drop.x) * 9 * q;
        const low =
          (Math.abs(Math.cos(drop.tilt)) * height) / 2 +
          (Math.abs(Math.sin(drop.tilt)) * depth) / 2;
        if (drop.y - low < TRAY_FLOOR && drop.vy < 0) {
          const hit = -drop.vy;
          drop.y = TRAY_FLOOR + low;
          if (hit > 0.7) {
            sound.thud(clamp(hit / 9, 0.15, 1));
            street.cat.hear();
            if (!drop.bounces && phone) navigator.vibrate?.(18);
            rock.vx += hit * 0.035;
            rock.vz += hit * 0.012 * Math.sign(drop.rollV);
            flap.v -= hit * (drop.bounces ? 0.5 : 0.95);
            drop.squash = Math.min(0.34, hit * 0.036);
            drop.squashV = 0;
          }
          drop.vy = hit > 0.9 ? hit * (item.kind === 'can' ? 0.4 : 0.31) : 0;
          drop.tiltV = drop.tiltV * 0.2 + (Math.PI / 2 - drop.tilt) * 6;
          drop.rollV *= -0.5;
          drop.bounces++;
        }
      }
      if (drop.bounces) {
        drop.tilt += (Math.PI / 2 - drop.tilt) * ease(9, dt);
        drop.tiltV *= 0.8;
        drop.rollV *= 1 - ease(6, dt);
        drop.still += dt;
        if (!drop.vy && drop.still > 0.5) {
          drop.phase = 'tray';
          drop.t = 0;
        }
      }
      pose(drop, dt);
      return;
    }
    pose(drop, dt);
    if (drop.t > 0.3) {
      const next = queued;
      queued = null;
      take();
      if (next) order(next);
    }
  }

  // ---------- what's in your hand

  const target = V();
  const eye = V(1, 1, 1);
  const euler = new THREE.Euler();
  const facing = new THREE.Quaternion();
  const push = V();

  // Moves something towards a point like a weight on a spring
  function chase(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    to: THREE.Vector3,
    k: number,
    dt: number,
  ) {
    push
      .copy(to)
      .sub(position)
      .multiplyScalar(k)
      .addScaledVector(velocity, -2 * Math.sqrt(k) * 0.82);
    velocity.addScaledVector(push, dt);
    position.addScaledVector(velocity, dt);
  }

  function carry(h: Held, dt: number, mx: number, my: number) {
    const { group, item } = h;
    const tall = 2 * Math.tan((camera.fov * Math.PI) / 360);
    const can = item !== 'sticker' && item.kind === 'can';
    const height = can ? 0.6 : heightOf(item);
    const width = height * (can ? 0.6 : 0.72);
    h.t += dt;
    if (h.tearing && !h.open) {
      h.torn = tearTo(h.torn, h.torn + dt / 0.42);
      h.opener?.tear(h.torn);
      if (h.torn >= 1) finishOpening();
    }
    if (h.open) h.openT += dt;

    const D = phone
      ? Math.max(height / (0.47 * tall), width / (0.86 * tall * camera.aspect))
      : height / (0.8 * tall);
    const span = D * tall;
    const empty = h.open && !h.prints.length;
    if (h.open && !empty) {
      // The opened packet steps back and lets its cards have the light
      const far = Math.max(D * (phone ? 2.1 : 1.55), 2.8);
      const wide = far * tall * camera.aspect;
      const high = far * tall;
      target.set(phone ? -0.26 * wide : -0.355 * wide, (phone ? 0.31 : 0.02) * high, -far);
    } else target.set(phone ? 0 : -0.1 * span * camera.aspect, phone ? 0.176 * span : 0, -D);
    target.applyMatrix4(camera.matrixWorld);

    const firstLook = can ? 0.8 : 1.15;
    if (!h.hinted && h.t > firstLook && item !== 'sticker') {
      h.hinted = true;
      if (can) skill(0);
      else if (!calm) h.yawV = -4.2;
    }
    // Until you've opened one, the corner comes loose by itself to show that it can
    if (!tornBefore && !calm && h.t > 2 && h.torn < LOOSE && item !== 'sticker' && !can) {
      if (!h.opener) sound.crinkle();
      readyToTear(h);
      h.torn = Math.min(LOOSE, h.torn + dt * 0.4);
      h.opener?.tear(h.torn);
    }
    if (h.dragging !== 'turn') {
      h.yawV += ((h.yawTo - h.yaw) * 70 - h.yawV * 11.5) * dt;
      h.yaw += h.yawV * dt;
      h.pitch -= h.pitch * ease(6, dt);
    }
    group.scale.lerp(eye, ease(10, dt));
    if (calm) {
      group.position.copy(target);
      if (h.dragging !== 'turn') h.yaw = h.yawTo;
    } else chase(group.position, h.velocity, target, 62, dt);

    // Tips forward so you can see in, and an empty one gets turned over and shaken
    const tip = h.open ? 0.3 : 0;
    const over = empty ? Math.min(1, h.openT / 0.5) * Math.PI * 0.94 : 0;
    const shake = empty && h.openT > 0.5 && h.openT < 1.7 ? Math.sin(h.openT * 34) * 0.05 : 0;
    euler.set(
      h.pitch + my * 0.06 + (empty ? 0 : tip),
      h.yaw + mx * 0.1,
      calm ? 0 : over + shake + (h.open && !empty ? 0.12 : 0),
    );
    facing.setFromEuler(euler).premultiply(camera.quaternion);
    if ((h.t < 0.7 || h.open) && !calm) group.quaternion.slerp(facing, ease(9, dt));
    else group.quaternion.copy(facing);

    if (h.open) layPrints(h, dt, mx, my);
  }

  function layPrints(h: Held, dt: number, mx: number, my: number) {
    if (h.item === 'sticker' || h.item.kind === 'can') return;
    const tall = 2 * Math.tan((camera.fov * Math.PI) / 360);
    const D = 2.2;
    const high = D * tall;
    const wide = high * camera.aspect;
    const count = h.prints.length;
    const packetWide = bagSize(h.item).w;
    h.prints.forEach((print, i) => {
      const { mesh, card: info } = print;
      const order = (i - h.index + count) % count;
      const own = { w: Math.min(1, info.ratio), h: Math.min(1, info.ratio) / info.ratio };
      if (!mesh.visible) {
        mesh.visible = true;
        mesh.position.copy(h.group.position);
        mesh.quaternion.copy(h.group.quaternion);
        mesh.scale.setScalar((packetWide * 0.78) / own.w);
      }
      const rising = !calm && h.openT < 0.34 + order * 0.07;
      const turned = h.zoom && order === 0 && phone && info.ratio > 1.2;
      let scale: number;
      if (rising) {
        // Straight up out of the packet first
        target.set(0, heightOf(h.item) * 0.62, -0.012 * order);
        h.group.localToWorld(target);
        scale = (packetWide * 0.78) / own.w;
        facing.copy(h.group.quaternion);
      } else {
        const room =
          h.zoom && order === 0
            ? { w: 0.94, h: 0.88 }
            : phone
              ? { w: 0.9, h: 0.42 }
              : { w: 0.53, h: 0.72 };
        const [cw, ch] = turned ? [own.h, own.w] : [own.w, own.h];
        const back = 1 + order * 0.035;
        scale = Math.min((room.w * wide) / cw, (room.h * high) / ch);
        const x = h.zoom && order === 0 ? 0 : phone ? 0 : -0.13;
        const y = h.zoom && order === 0 ? 0 : phone ? 0.155 : 0;
        const fan = order === 0 ? 0 : (order % 2 ? 1 : -1) * 0.035 * order;
        target.set(
          x * wide + (order === 0 ? (h.cardDrag / innerWidth) * wide : order * 0.012 * wide),
          y * high - order * 0.012 * high,
          -D * back,
        );
        // The card you flicked away swings out to the side before it goes to the back
        if (print.flickT < 1) {
          print.flickT = Math.min(1, print.flickT + dt / 0.3);
          const out = Math.sin(Math.PI * print.flickT);
          target.x += print.flick * wide * 0.42 * out;
          if (print.flickT < 0.5) target.z = -D * 0.97;
        }
        euler.set(
          my * 0.05,
          mx * 0.07 + (order === 0 ? (h.cardDrag / innerWidth) * 0.5 : 0),
          turned ? Math.PI / 2 : fan - (order === 0 ? (h.cardDrag / innerWidth) * 0.35 : 0),
        );
        if (order !== 0 || !h.zoom) scale *= 1 - order * 0.02;
        target.applyMatrix4(camera.matrixWorld);
        facing.setFromEuler(euler).premultiply(camera.quaternion);
      }
      const shade = order ? 0.42 : 1;
      for (const { material } of mesh.children as THREE.Mesh<
        THREE.BufferGeometry,
        THREE.MeshBasicMaterial
      >[]) {
        const full = (material.userData.full ??= material.color.clone()) as THREE.Color;
        const now = (material.userData.shade ??= shade) as number;
        material.userData.shade = calm ? shade : now + (shade - now) * ease(9, dt);
        material.color.copy(full).multiplyScalar(material.userData.shade);
      }
      if (calm) {
        mesh.position.copy(target);
        mesh.quaternion.copy(facing);
        mesh.scale.setScalar(scale);
      } else {
        chase(mesh.position, print.velocity, target, rising ? 210 : 120, dt);
        mesh.quaternion.slerp(facing, ease(13, dt));
        mesh.scale.lerp(push.setScalar(scale), ease(rising ? 20 : 11, dt));
      }
      if (order === 0 && print.live?.at(calm ? 1e6 : h.openT) && print.map)
        print.map.needsUpdate = true;
    });
  }

  // ---------- every frame

  let time = 0;
  let last = performance.now();
  let first = true;
  let slow = 0;
  const cameraTo = V();
  const lookTo = V();
  const stoolEye = V(4.5, 1.55, 6.9);
  const stoolLook = V(1.35, 2.15, 0);
  const seatUnder = V(4.7, 0, 7);
  const point = V();

  function step(dt: number) {
    time += dt;
    // The camera waits until the still picture has faded
    const arrived = calm || time > 0.3;
    if (arrived) load = Math.min(1, load + dt / 1.1);
    street.tick(time, dt);
    if (performance.now() > messageUntil) machine.say(idle());

    let moving = !!job;
    for (const slot of machine.slots) {
      const was = slot.lift;
      slot.lift += (slot.over - slot.lift) * ease(14, dt);
      if (Math.abs(was - slot.lift) > 1e-4) moving = true;
      if (slot.wobble || slot.wobbleV) {
        slot.wobbleV += (-slot.wobble * 300 - slot.wobbleV * 7) * dt;
        slot.wobble += slot.wobbleV * dt;
        if (Math.abs(slot.wobble) + Math.abs(slot.wobbleV) < 0.003) slot.wobble = slot.wobbleV = 0;
        moving = true;
      }
    }
    if (job) {
      const pace = job.phase === 'stuck' ? 1 : job.pace;
      const steps = Math.ceil(pace);
      for (let i = 0; i < steps && job; i++) vend(job, (dt * pace) / steps);
    }
    for (const slot of machine.slots)
      machine.settle(slot, job?.slot === slot && !job.filled ? job.pack : null);
    for (const letter in machine.keys) {
      const key = machine.keys[letter];
      key.pressed -= key.pressed * ease(9, dt);
      key.mesh.position.z = FRONT_Z + 0.045 - Math.min(1, key.pressed * 1.4) * 0.04;
    }
    rock.vx += (-rock.x * 260 - rock.vx * 9) * dt;
    rock.x += rock.vx * dt;
    rock.vz += (-rock.z * 190 - rock.vz * 6.5) * dt;
    rock.z += rock.vz * dt;
    machine.group.rotation.set(rock.x * 0.35, 0, rock.z * 0.32);
    machine.group.position.y = Math.abs(rock.z) * 0.3;
    flap.v += (-flap.a * 95 - flap.v * 5) * dt;
    flap.a += flap.v * dt;
    if (flap.a > 0.02) {
      flap.a = 0.02;
      flap.v *= -0.3;
    }
    machine.flap.rotation.x = clamp(flap.a, -1.3, 0.02);
    const lit = job && (job.bounces || job.phase === 'tray') ? 3.4 : 0;
    trayLight.intensity += (lit - trayLight.intensity) * ease(10, dt);

    // The camera: leans in on a drop, sits down on the stool, slides along on a phone
    const arrive = 1 - Math.pow(1 - load, 3);
    const still = calm || phone;
    pointer.sx += (pointer.x - pointer.sx) * ease(4, dt);
    pointer.sy += (pointer.y - pointer.sy) * ease(4, dt);
    const mx = still ? 0 : pointer.sx;
    const my = still ? 0 : pointer.sy;
    const close = held ? 0.4 : job ? (phone ? 2.4 : 3) : 0;
    near = calm ? 0 : near + (close - near) * ease(job ? 1.9 : 2.6, dt);
    const drop = job;
    const watch = !drop || calm ? 0 : (Math.max(drop.pack.position.y, 1.1) - look.y) * 0.55;
    eyeY += (watch - eyeY) * ease(drop?.phase === 'fall' ? 7 : 2.4, dt);
    swing = calm ? 0 : swing + ((drop ? 1 : 0) - swing) * ease(1.9, dt);
    if (drop) side += ((drop.slot.x < MIDDLE ? 1 : -1) - side) * ease(6, dt);
    if (drop || held) panTo = 0;
    panV = (panTo - pan) * 9;
    if (calm) pan = panTo;
    else if (arrived) pan += (panTo - pan) * ease(time < 2.4 ? 2.6 : 9, dt);
    lookTo.set(
      look.x +
        mx * 0.06 +
        pan +
        swing * ((phone ? 0 : MIDDLE * 0.7) + (drop ? (drop.slot.x - MIDDLE) * 0.3 : 0)),
      look.y + eyeY,
      0,
    );
    cameraTo.set(
      (phone ? MIDDLE : -0.95) + mx * 0.55 + pan + swing * side * (phone ? 1.1 : 2.1),
      look.y + (phone ? 0.2 : 0.55) - my * 0.22 + eyeY * 0.5,
      cameraDistance - near + (calm ? 0 : (1 - arrive) * 1.6),
    );
    const seat = place === 'stool' ? 1 : 0;
    sit = calm ? seat : sit + (seat - sit) * ease(2.6, dt);
    if (sit > 0.001) {
      const s = sit * sit * (3 - 2 * sit);
      const eyeAt = phone ? point.set(3.4, 1.5, 12.4) : point.copy(stoolEye);
      eyeAt.x += mx * 0.25;
      cameraTo.lerp(eyeAt, s);
      lookTo.lerp(phone ? push.set(0.1, 0.9, 0) : push.copy(stoolLook), s);
    }
    camera.position.copy(cameraTo);
    camera.lookAt(lookTo);
    camera.updateMatrixWorld();
    // Pulled up underneath you when you sit
    street.seat.position.lerpVectors(SEAT, seatUnder, sit * sit * (3 - 2 * sit));
    if (job) job.pack.getWorldPosition(point);
    else point.set(mx * 6, -my * 3, 0).applyMatrix4(camera.matrixWorld);
    street.cat.tick(dt, point, calm);

    const cover = veil.material;
    const dark = held ? 0.86 : 0;
    cover.opacity = calm ? dark : cover.opacity + (dark - cover.opacity) * ease(7, dt);
    if (!held && cover.opacity < 0.01) {
      cover.opacity = 0;
      veil.visible = false;
    }
    hand.intensity = cover.opacity * 2.3;
    if (held) carry(held, dt, mx, my);

    for (const [group, f] of flying) {
      f.t = Math.min(1, f.t + dt / 0.62);
      const k = f.t < 0.5 ? 2 * f.t * f.t : 1 - 2 * (1 - f.t) ** 2;
      moving = true;
      group.position.lerpVectors(f.from, f.to, k);
      group.position.y += Math.sin(Math.PI * k) * 0.25;
      group.quaternion.slerpQuaternions(f.q0, f.q1, k);
      if (f.sticker) group.scale.setScalar(mix(1, 1.18, k));
      if (f.t < 1) continue;
      flying.delete(group);
      if (f.sticker) machine.group.attach(group);
      else sound.thud(0.18);
    }
    for (let i = scraps.length - 1; i >= 0; i--) {
      const scrap = scraps[i];
      scrap.t += dt;
      // Foil is light: it falls slowly and rocks from side to side
      scrap.v.y -= 5 * dt;
      scrap.v.multiplyScalar(1 - 1.4 * dt);
      scrap.mesh.position.addScaledVector(scrap.v, dt);
      scrap.mesh.rotation.x += scrap.spin.x * dt;
      scrap.mesh.rotation.z += Math.sin(scrap.t * 7) * scrap.spin.z * dt;
      if (scrap.t < 2.2) continue;
      scene.remove(scrap.mesh);
      (scrap.mesh as THREE.Mesh).geometry.dispose();
      scraps.splice(i, 1);
    }
    if (moving) renderer.shadowMap.needsUpdate = true;

    if (tagged && !held && place === 'street') {
      point.copy(tagged.at()).project(camera);
      hooks.onTag(
        tagged.name,
        ((point.x + 1) / 2) * canvas.clientWidth,
        ((1 - point.y) / 2) * canvas.clientHeight,
      );
    } else hooks.onTag(null, 0, 0);
  }

  function frame(now: number) {
    if (gone) return;
    requestAnimationFrame(frame);
    const passed = (now - last) / 1000;
    last = now;
    if (document.hidden || paused) return;
    // Real time, in steps small enough for the springs
    let left = Math.min(0.12, passed);
    while (left > 0) {
      const dt = Math.min(0.02, left);
      step(dt);
      left -= dt;
    }
    renderer.render(scene, camera);
    if (first) {
      first = false;
      hooks.onFirstFrame();
    }
    // A slower computer gets a softer picture and keeps the movement
    if (time > 2 && passed < 0.2) {
      slow = passed > 0.026 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 45 && sharpness > 1) {
        slow = 0;
        sharpness = Math.max(1, sharpness - 0.35);
        renderer.setPixelRatio(sharpness);
        resize();
      }
    }
  }

  // Has the graphics card prepare everything while the still picture is showing, also what
  // you'll only see once a packet is in your hand, so nothing stops halfway
  async function warm() {
    const spare = new THREE.Group();
    const good = goodByCode('A2') as Good;
    const { front: face, back: reverse, side: edge } = machine.skin(good);
    const printed = reverse.clone();
    printed.map = face.map;
    spare.add(
      new TornBag(bagSize(good), face, printed, silver),
      new LiddedBox(bagSize(good), face, printed, edge, cardboard),
      new THREE.Mesh(
        new THREE.PlaneGeometry(),
        new THREE.MeshBasicMaterial({ map: face.map, toneMapped: false }),
      ),
      new THREE.Mesh(
        new THREE.PlaneGeometry(),
        new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
      ),
      new THREE.Mesh(
        new THREE.PlaneGeometry(),
        new THREE.MeshBasicMaterial({ side: THREE.BackSide }),
      ),
    );
    scene.add(spare);
    veil.visible = true;
    const ready = [renderer.compileAsync(scene, camera)];
    street.asReflection(renderer, () => ready.push(renderer.compileAsync(scene, camera)));
    veil.visible = !!held;
    scene.remove(spare);
    await Promise.race([Promise.all(ready), new Promise((r) => setTimeout(r, 6000))]);
    if (gone) return;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  void warm();

  // ---------- from outside

  const showById = (id: string) => {
    if (id === 'say-hi') {
      if (held?.item !== 'sticker') hold(machine.sticker, V(0, 0, 3));
      return;
    }
    const item = goodById(id);
    if (!item) return;
    if (held && held.item !== 'sticker' && held.item.id === id) return;
    const lying = ground.find((g) => g && (itemOf(g) as Good).id === id);
    if (lying) return hold(lying, V(0, 1, 2));
    const pack = machine.make(item);
    pack.position.set(0, 0.6, 1.4);
    scene.add(pack);
    hold(pack);
  };

  return {
    order,
    show: showById,
    putDown,
    turn,
    open,
    card,
    work,
    skill,
    zoom,
    shove,
    sitDown,
    stand,
    press(letter: string) {
      if (held || !machine.keys[letter]) return false;
      press(letter);
      return true;
    },
    get jammed() {
      return job?.phase === 'stuck';
    },
    // Moves things on: hurries a drop, picks it up, or frees it
    nudge() {
      if (!job) return false;
      if (job.phase === 'tray') take();
      else if (job.phase === 'stuck') shove();
      else job.pace = 4;
      return true;
    },
    point(code: string | null) {
      const item = code ? goodByCode(code) : null;
      setOver(machine.slots.find((s) => s.item === item) ?? null);
    },
    pause(on: boolean) {
      paused = on;
    },
    // Draws one frame and hands back the picture, for the still versions of the page.
    // arriving gives the very first one, before the camera has moved in.
    still(arriving = false) {
      if (arriving) {
        load = 0;
        pan = phone ? 2.6 : 0;
        step(1e-4);
      }
      renderer.render(scene, camera);
      return canvas.toDataURL('image/png');
    },
    dispose() {
      gone = true;
      clearInterval(clockTimer);
      removeEventListener('resize', resize);
      removeEventListener('devicemotion', onMotion);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onCancel);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('webglcontextlost', onLost);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const material of [mesh.material].flat()) {
          if (!material) continue;
          (material as THREE.MeshStandardMaterial).map?.dispose();
          material.dispose();
        }
      });
      env.dispose();
      renderer.dispose();
    },
  };
}

export type RunningMachine = ReturnType<typeof startMachine>;
