import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { drawnCard, type LiveCard } from './cards';
import { Cat } from './cat';
import { cans, goods, stock, type Card } from './goods';
import { Packet } from './held';
import { bangkokClock, skyAt } from './hour';
import { placeOf } from './labels';
import { FRONT_Z, GLASS_Z, Machine, MIDDLE, PITCH, SHELF_Z, TRAY_X, type Slot } from './machine';
import { atEdge, enough, finish, TALL, type Path, type Point } from './rip';
import type { Sound } from './sound';
import { rainfall, Street, texture } from './street';
import { CANS, look, part, small, SMALL, soft, stops, type Look } from './way';

// The machine is drawn once and shown as a picture, with its depth. Only what moves is drawn on
// top of it, and only while it moves. The camera stays where it is.

export interface Hooks {
  onFirstFrame: () => void;
  onLost: () => void;
  // How visible the words of each stop are
  // and whether each one's name is there, which stays while a packet is torn open
  onWords: (words: number[], names: number[]) => void;
  onTag: (name: string | null, x: number, y: number) => void;
  // Something in the machine was pressed: the name of a thing, 'contact' or a stop
  onPick: (id: string) => void;
  onLook: (good: number, card: number) => void;
  // A packet was torn open by hand
  onTorn: (good: number) => void;
  onCard: (good: number, index: number) => void;
  onStep: (good: number, step: number) => void;
  // A picture that plays is over
  onEnd: (good: number) => void;
  onSkill: (can: number, index: number) => void;
}

interface Options {
  calm: boolean;
  sound: Sound;
  hour?: number;
  where: () => number;
}

interface Print {
  mesh: THREE.Group;
  card: Card;
  live: LiveCard | null;
  map: THREE.Texture | null;
  // Where it is in the pile, 0 in front
  place: number;
  swing: number;
  shade: number;
}

interface Thing {
  good: number;
  // It has been open since it was torn
  opened: boolean;
  packet: Packet;
  prints: Print[];
  index: number;
  yaw: number;
  yawTo: number;
  pitch: number;
  // Seconds the picture has been out, and until when it moves
  shown: number;
  until: number;
  // For the small ones, which open where they stand
  open: number;
  openTo: number;
  drag: number;
}

interface Pose {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const near = (k: number, dt: number) => 1 - Math.exp(-k * dt);
const TAU = Math.PI * 2;
const FOV = 28;
// How far away you hold a picture
const FAR = 2.8;
const K = 2 * Math.tan((FOV * Math.PI) / 360);

function cardShape(w: number, h: number) {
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

const backdropVertex = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`;
const backdropFragment = `
uniform sampler2D tFull, tFullDepth, tBare, tBareDepth;
uniform float uBare, uDark;
uniform vec4 uShade, uOver;
varying vec2 vUv;
void main() {
  vec4 colour = uBare > .5 ? texture2D(tBare, vUv) : texture2D(tFull, vUv);
  gl_FragDepth = uBare > .5 ? texture2D(tBareDepth, vUv).r : texture2D(tFullDepth, vUv).r;
  vec2 d = abs(vUv - uOver.xy) - uOver.zw;
  float over = uOver.z > 0. ? 1. - smoothstep(0., .012, max(d.x, d.y)) : 0.;
  float words = max(1. - smoothstep(uShade.x, uShade.y, vUv.x), smoothstep(uShade.z, uShade.w, vUv.y));
  colour.rgb *= pow(1. - uDark, 1.7) * (1. + over * .75) * mix(1., .16, words);
  gl_FragColor = vec4(colour.rgb, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Which row of the machine empties on the way to a stop
const slotsOf = (stop: number) => {
  const s = stops[stop];
  if (s?.kind === 'sealed') return [goods[s.good].code];
  if (s?.kind === 'small') return small.map((i) => goods[i].code);
  if (s?.kind === 'cans') return cans.map((can) => can.code);
  return [];
};

export function startStage(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  hooks: Hooks,
  options: Options,
) {
  const { calm, sound, where } = options;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  let sharpness = Math.min(devicePixelRatio, 2);

  const world = new THREE.Scene();
  world.background = new THREE.Color('#07080a');
  const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  world.environment = env;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 70);
  const machine = new Machine(env, innerWidth < 760);
  world.add(machine.group);
  const street = new Street(world, innerWidth < 760);

  const sun = () => {
    const top = new THREE.SpotLight('#f1f8ff', 38, 9, 0.82, 0.6, 1.6);
    top.position.set(MIDDLE, 5, 1.75);
    top.target.position.set(MIDDLE, 1.6, -0.3);
    const fill = new THREE.PointLight('#eef7fc', 10, 7, 1.5);
    fill.position.set(MIDDLE, 2.5, 1.95);
    return { top, fill };
  };
  const shelf = sun();
  shelf.top.castShadow = true;
  shelf.top.shadow.mapSize.set(1024, 1024);
  shelf.top.shadow.camera.near = 0.3;
  shelf.top.shadow.camera.far = 6;
  shelf.top.shadow.bias = -0.0006;
  shelf.top.shadow.normalBias = 0.02;
  world.add(shelf.top, shelf.top.target, shelf.fill);

  // ---------- what moves

  const scene = new THREE.Scene();
  scene.environment = env;
  const inside = sun();
  const hand = new THREE.DirectionalLight('#ffffff', 0);
  const sky = new THREE.HemisphereLight();
  const lampOnCat = new THREE.PointLight('#ffd58a', 5, 3.5, 1.6);
  lampOnCat.position.set(0.9, 5.7, 1.7);
  scene.add(inside.top, inside.top.target, inside.fill, hand, hand.target, sky);

  const { bangkok, day } = (() => {
    const { hour, minute } = bangkokClock(new Date());
    const now = skyAt(options.hour ?? hour + minute / 60);
    return { bangkok: now, day: now.day };
  })();
  street.setSky(bangkok);
  world.environmentIntensity = scene.environmentIntensity = 0.16 + day * 0.24;
  sky.color.setRGB(...bangkok.above);
  sky.groundColor.setRGB(...bangkok.below);
  sky.intensity = bangkok.strength;

  const target = () => {
    const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    t.depthTexture = new THREE.DepthTexture(4, 4);
    return t;
  };
  const full = target();
  const bare = target();
  const uniforms = {
    tFull: { value: full.texture },
    tFullDepth: { value: full.depthTexture },
    tBare: { value: bare.texture },
    tBareDepth: { value: bare.depthTexture },
    uBare: { value: 0 },
    uDark: { value: 0 },
    uShade: { value: new THREE.Vector4() },
    uOver: { value: new THREE.Vector4() },
  };
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: backdropVertex,
      fragmentShader: backdropFragment,
      depthFunc: THREE.AlwaysDepth,
    }),
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -10;
  scene.add(backdrop);

  const front = new THREE.Group();
  const wet = rainfall(calm ? 0 : innerWidth < 760 ? 220 : 420);
  wet.uniforms.uDay.value = day;
  const cat = new Cat();
  cat.position.set(1.05, 5.06, 0.3);
  cat.rotation.y = -0.18;
  front.add(wet.rain, cat);
  scene.add(front, lampOnCat);
  machine.hits.push(cat.hit);
  (machine.sticker.userData.shell as THREE.Object3D).userData.isSticker = true;
  machine.hits.push(machine.sticker.userData.shell as THREE.Object3D);
  // The display shows what you type on the keys
  scene.add(machine.display);
  machine.say('Pick a\nproject');

  const slotOf = (code: string) => machine.slots.find((s) => s.item.code === code) as Slot;
  // The second one of a row and its coil, which move up when the first is pushed out
  const rows = [0, 1, 2, 3].map(() => ({
    next: null as THREE.Group | null,
    coil: new THREE.Mesh(),
    code: '',
  }));
  for (const row of rows) scene.add(row.coil);

  // ---------- the things you hold

  // Pictures are unpacked beside the page, so none of them holds up a move
  async function picture(src: string) {
    const file = await fetch(src);
    const map = new THREE.Texture(await createImageBitmap(await file.blob()));
    map.flipY = false;
    map.repeat.y = -1;
    map.offset.y = 1;
    map.needsUpdate = true;
    return map;
  }
  const fresh: THREE.Texture[] = [];
  const things = new Map<number, Thing>();
  // The picture each packet was left at
  const turned = new Map<number, number>();

  function prints(good: number): Print[] {
    return goods[good].inside.map((card, i) => {
      const live = card.drawn ? drawnCard[card.drawn]() : null;
      const w = Math.min(1, card.ratio);
      const h = w / card.ratio;
      const material = new THREE.MeshBasicMaterial({ color: '#262a2e', toneMapped: false });
      let map: THREE.Texture | null = null;
      const show = (ready: THREE.Texture) => {
        ready.colorSpace = THREE.SRGBColorSpace;
        ready.anisotropy = 8;
        material.map = ready;
        material.userData.full = new THREE.Color('#ffffff');
        material.needsUpdate = true;
        wake();
      };
      if (live) {
        live.at(0);
        map = texture(live.canvas);
        show(map);
      }
      const mesh = new THREE.Group();
      const geometry = cardShape(w, h);
      mesh.add(
        new THREE.Mesh(geometry, material),
        new THREE.Mesh(
          geometry,
          new THREE.MeshBasicMaterial({ color: goods[good].bg, side: THREE.BackSide }),
        ),
      );
      if (!live) {
        // A pale edge, like the cards that used to come in crisps
        const edge = new THREE.Mesh(
          cardShape(w + 0.022, h + 0.022),
          new THREE.MeshBasicMaterial({ color: '#f3f1ea', side: THREE.DoubleSide }),
        );
        edge.position.z = -0.0015;
        mesh.children[1].position.z = -0.003;
        mesh.add(edge);
      }
      scene.add(mesh);
      const print: Print = { mesh, card, live, map, place: i, swing: 1, shade: i ? 0.42 : 1 };
      if (card.src)
        void picture(card.src).then(
          (ready) => {
            if (gone || !things.get(good)?.prints.includes(print)) return ready.dispose();
            print.map = ready;
            show(ready);
            fresh.push(ready);
          },
          () => {}, // without its picture the card stays grey, with the words next to it
        );
      return print;
    });
  }

  function thing(good: number) {
    let t = things.get(good);
    if (t) return t;
    const packet = new Packet(goods[good], machine, env, 1);
    scene.add(packet.group);
    const index = turned.get(good) ?? 0;
    const all = prints(good);
    all.forEach((print, i) => (print.place = (i - index + all.length) % all.length));
    t = {
      good,
      opened: false,
      packet,
      prints: all,
      index,
      yaw: 0,
      yawTo: 0,
      pitch: 0,
      shown: 0,
      until: 0,
      open: 0,
      openTo: 0,
      drag: 0,
    };
    things.set(good, t);
    return t;
  }

  // Everything takes memory, so only what's around you is kept
  function tidy(keep: number[]) {
    for (const [good, t] of things) {
      if (keep.includes(good)) continue;
      things.delete(good);
      if (t.prints[t.index]?.live?.press) hooks.onStep(good, 0);
      scene.remove(t.packet.group);
      t.packet.dispose();
      for (const print of t.prints) {
        scene.remove(print.mesh);
        print.map?.dispose();
        for (const child of print.mesh.children as THREE.Mesh[]) {
          child.geometry.dispose();
          (child.material as THREE.Material).dispose();
        }
      }
    }
  }
  const goodsAt = (stop: number) => {
    const s = stops[stop];
    return s?.kind === 'sealed' || s?.kind === 'open' ? [s.good] : s?.kind === 'small' ? small : [];
  };

  const tins = cans.map((can) => {
    const group = machine.make(can);
    group.visible = false;
    scene.add(group);
    return { group, yaw: 0, yawTo: 0 };
  });

  // ---------- size

  let phone = false;
  let w = 1;
  let h = 1;
  const right = V();
  const up = V();
  const ahead = V();

  // A place on the screen, from -1 to 1, for something this tall to fill part of the window's height
  function spot(x: number, y: number, tall: number, fills: number) {
    const d = tall / (fills * K);
    const v = V(x, y, 0.5).applyMatrix4(camera.projectionMatrixInverse);
    return v.multiplyScalar(-d / v.z).applyMatrix4(camera.matrixWorld);
  }

  function bake(into: THREE.WebGLRenderTarget, without: string[]) {
    const hidden: THREE.Object3D[] = [];
    for (const code of without) {
      const slot = slotOf(code);
      hidden.push(slot.packs[0], slot.packs[1], slot.coil);
    }
    for (const o of hidden) o.visible = false;
    const { toneMapping } = renderer;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(into);
    renderer.render(world, camera);
    renderer.setRenderTarget(null);
    renderer.toneMapping = toneMapping;
    for (const o of hidden) o.visible = true;
  }
  let emptied = '';
  function empty(codes: string[]) {
    const key = codes.join();
    if (key === emptied) return;
    emptied = key;
    bake(bare, codes);
    rows.forEach((row, i) => {
      const code = codes[i] ?? '';
      if (row.next) scene.remove(row.next);
      row.next = null;
      row.code = code;
      row.coil.visible = false;
      if (!code) return;
      const slot = slotOf(code);
      row.next = machine.make(slot.item);
      scene.add(row.next);
      row.next.visible = false;
      row.coil.geometry = slot.coil.geometry;
      row.coil.material = slot.coil.material;
      row.coil.position.copy(slot.coil.position);
    });
  }

  function resize() {
    w = canvas.clientWidth || innerWidth;
    h = canvas.clientHeight || innerHeight;
    phone = w / h < 0.85;
    renderer.setPixelRatio(sharpness);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Units of the street that fit from top to bottom: the machine is 5.6 tall with the cat on it
    const tall = phone ? Math.max(4.15 / camera.aspect, (5.6 * h) / Math.max(h - 292, 200)) : 6.5;
    const d = tall / K;
    const foot = phone ? (84 / h) * tall : 0.62;
    const middle = tall / 2 - foot;
    camera.position.set(phone ? -0.25 : -0.5, middle + 0.25, d + FRONT_Z);
    camera.lookAt(phone ? 0 : 0, middle, 0);
    camera.setViewOffset(w, h, phone ? 0 : -w * clamp((w / h - 0.9) * 0.24, 0.05, 0.19), 0, w, h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    camera.matrixWorld.extractBasis(right, up, ahead);
    uniforms.uShade.value.set(
      ...((phone ? [-2, -1, 0.72, 0.86] : [0.3, 0.52, 2, 3]) as [number, number, number, number]),
    );
    hand.position
      .copy(camera.position)
      .addScaledVector(right, -1.4)
      .addScaledVector(up, 1.6)
      .addScaledVector(ahead, 0.6);
    hand.target.position.copy(camera.position).addScaledVector(ahead, -2);
    hand.target.updateMatrixWorld();
    const size = [Math.round(w * sharpness), Math.round(h * sharpness)] as const;
    full.setSize(...size);
    bare.setSize(...size);
    bake(full, []);
    const codes = emptied ? emptied.split(',') : [];
    emptied = '';
    if (codes.length) empty(codes);
    wake();
  }

  // ---------- where things are

  const pose = (position = V(), quaternion = new THREE.Quaternion()): Pose => ({
    position,
    quaternion,
  });
  const euler = new THREE.Euler();
  const tilt = new THREE.Quaternion();
  const facing = (x: number, y: number, z: number) =>
    camera.quaternion.clone().multiply(tilt.setFromEuler(euler.set(x, y, z)));

  // Turned to you, also at the side of the window
  function towards(position: THREE.Vector3, x: number, y: number) {
    const seen = position.clone().applyMatrix4(camera.matrixWorldInverse);
    return pose(position, facing(x, y + Math.atan2(-seen.x, -seen.z), 0));
  }

  // In the hand: near and closed, or stepped back behind its picture
  // On a phone the words begin at the same height in the styles, and the picture has what's above
  const above = () => {
    const from = 60 / h;
    const to = Math.min(0.58, 1 - 342 / h) - 14 / h;
    return { from, to, fills: to - from };
  };
  const closed = (tall: number) => {
    if (!phone) return spot(-0.28, 0.03, tall, 0.72);
    const { from, to, fills } = above();
    return spot(0, 1 - from - to, tall, fills);
  };
  const stepped = (tall: number) => {
    if (!phone) return spot(-0.72, 0.06, tall, 0.46);
    const { from, fills } = above();
    return spot(-0.6, 1 - 2 * from - fills * 0.52, tall, fills * 0.46);
  };
  // Four of them next to each other
  const four = (i: number, tall: number) =>
    phone ? spot(-0.7, 0.66 - i * 0.41, tall, 0.155) : spot(-0.705 + i * 0.47, 0.32, tall, 0.4);
  const tin = (i: number, tall: number) =>
    phone ? spot(-0.72 + i * 0.48, 0.67, tall, 0.165) : spot(-0.8 + i * 0.265, 0.42, tall, 0.3);

  // From its place on the shelf, over the edge, down into the tray and out to wherever it's held
  function vend(code: string, l: Look, late: number, held: Pose): Pose {
    const slot = slotOf(code);
    const pack = slot.packs[0];
    const tall = pack.userData.shell.geometry.boundingBox
      ? pack.userData.shell.geometry.boundingBox.max.y * 2
      : (pack.userData.shell.geometry.computeBoundingBox(),
        pack.userData.shell.geometry.boundingBox!.max.y * 2);
    const rise = late ? soft(part(l.f, 0.56 + late * 0.25, 1 - (0.12 - late * 0.25))) : l.rise;
    const lean = part(l.coil, 0.72, 1) ** 2 * 0.3;
    const z = SHELF_Z + l.coil * PITCH;
    const from = slot.y + tall / 2;
    const y = from - (from - 0.52) * l.fall ** 2;
    const over = mix(lean, Math.PI / 2, part(l.fall, 0.55, 1));
    const p = pose(
      V(
        mix(slot.x, clamp(slot.x, TRAY_X - 0.4, TRAY_X + 0.4), part(l.fall, 0.3, 0.9)),
        y,
        mix(z + Math.sin(lean) * tall * 0.4, Math.min(GLASS_Z - 0.32, 0.42), part(l.fall, 0, 0.4)),
      ),
      tilt.clone().setFromEuler(euler.set(over, 0, 0)),
    );
    if (!rise) return p;
    // Out through the flap first, so it never goes through the front of the machine
    const door = V(p.position.x, 0.62, FRONT_Z + 0.5);
    const a = p.position.clone().lerp(door, part(rise, 0, 0.18));
    p.position.copy(a).lerp(held.position, soft(part(rise, 0.1, 1)));
    p.quaternion.slerp(held.quaternion, soft(part(rise, 0.05, 0.75)));
    return p;
  }

  const down = (p: Pose, gone: number, tall: number, fills: number) => {
    // One window further down, as large as it looks from here
    p.position.addScaledVector(up, (-gone * 1.25 * tall) / fills);
    return p;
  };

  function place(object: THREE.Object3D, p: Pose) {
    object.visible = true;
    object.position.copy(p.position);
    object.quaternion.copy(p.quaternion);
  }

  // The pictures: up out of the packet, then in front of it
  function lay(t: Thing, l: Look, out: number, gone: number, dt: number) {
    const { packet, prints: all } = t;
    const count = all.length;
    all.forEach((print, i) => {
      const { mesh, card } = print;
      mesh.visible = out > 0.001 || packet.slits.length > 0 || l.rip > 0 || !!packet.own;
      if (!mesh.visible) return;
      const want = (i - t.index + count) % count;
      print.place = calm ? want : print.place + (want - print.place) * near(11, dt);
      if (Math.abs(want - print.place) > 0.002) busy = true;
      else print.place = want;
      if (print.swing < 1) {
        print.swing = calm ? 1 : Math.min(1, print.swing + dt / 0.4);
        busy = true;
      }
      const own = { w: Math.min(1, card.ratio), h: Math.min(1, card.ratio) / card.ratio };
      const start =
        (packet.size.w * 0.74) / Math.max(own.w, (own.h / packet.size.h) * packet.size.w * 1.05);
      const climb = soft(part(out, 0, 0.55));
      const from = V(
        0,
        climb * packet.size.h * 0.62 - packet.size.h * 0.02,
        -0.004 * i,
      ).applyMatrix4(packet.group.matrixWorld);
      const top = above();
      const room = phone
        ? {
            w: 0.9,
            h: top.fills * 0.86,
            x: 0,
            y: 1 - top.from - top.to - top.fills * 0.12,
          }
        : { w: 0.47, h: 0.72, x: -0.27, y: 0.04 };
      const wide = camera.aspect;
      const fills = Math.min(room.h, (room.w * wide * own.h) / own.w);
      const order = print.place;
      const drag = want === 0 ? t.drag / w : 0;
      const side = Math.sin(Math.PI * print.swing) * (want === 0 ? 0 : -0.5);
      // All of them equally far away, or a wide one would come in front of a tall one
      const size = (fills * K * FAR) / own.h;
      const to = spot(
        room.x + drag * 2 + side + order * 0.02,
        room.y - order * 0.022,
        own.h * size,
        fills,
      ).addScaledVector(ahead, -0.02 * order);
      const go = soft(part(out, 0.3, 1));
      mesh.position.copy(from).lerp(to, go);
      mesh.scale.setScalar(mix(start, size * (1 - order * 0.03), go));
      mesh.quaternion
        .copy(packet.group.quaternion)
        .slerp(
          facing(
            0,
            drag * 0.4,
            (order ? (Math.round(want) % 2 ? 1 : -1) * 0.035 * order : 0) - drag * 0.3,
          ),
          go,
        );
      if (gone) mesh.position.addScaledVector(up, -gone * 1.25 * K * FAR);
      const shade = mix(1, 0.42, Math.min(1, order));
      for (const { material } of mesh.children as THREE.Mesh<
        THREE.BufferGeometry,
        THREE.MeshBasicMaterial
      >[]) {
        const colour = (material.userData.full ??= material.color.clone()) as THREE.Color;
        material.color.copy(colour).multiplyScalar(shade);
      }
      if (want === 0 && print.live && out === 1 && !l.f) {
        const { ends } = print.live;
        const before = t.shown;
        t.shown = ends ? Math.min(ends, before + dt) : before + dt;
        if (print.live.at(calm ? 1e6 : t.shown) && print.map) print.map.needsUpdate = true;
        if (!calm && t.shown < (ends ?? t.until)) busy = true;
        if (ends && !calm && before < ends && t.shown === ends) hooks.onEnd(t.good);
      }
    });
  }

  // ---------- one picture

  let busy = false;
  let jump: { to: number; began: number; from: number; dark: number } | null = null;
  let time = 0;
  let dark = 0;
  let over: { slot: Slot | null; name: string; at: THREE.Vector3 } | null = null;
  let typed = '';
  const pointer = { x: 0.2, y: -0.2 };
  const was = { coil: 0, fall: 0, rise: 0, rip: 0, out: 0 };
  let said = '';

  // Where the page is, or on the way to a stop you jumped to
  function here(now: number): Look {
    const u = where();
    if (jump) {
      const t = Math.min(1, (now - jump.began) / jump.from);
      if (t >= 1 || Math.abs(u - jump.to) > 0.02) jump = null;
      else {
        busy = true;
        const kind = stops[jump.to].kind;
        const f = soft(t);
        if (kind === 'front' || kind === 'open') {
          const l = look(jump.to);
          return {
            ...l,
            dark: mix(jump.dark, l.dark, f),
            words: l.words.map((x) => x * part(t, 0.3, 1)),
          };
        }
        const l = look(jump.to - 1 + Math.min(0.9999, f));
        const words = l.words.map((x, i) => (i === jump!.to ? x : 0));
        return {
          ...l,
          gone: 1,
          dark: Math.max(l.dark * soft(part(t, 0.5, 1)), jump.dark * (1 - part(t, 0, 0.25))),
          words,
        };
      }
    }
    if (calm) {
      const l = look(Math.round(u));
      return { ...l, words: look(u).words };
    }
    return look(u);
  }

  // trying: nobody sees it, so nothing remembers it
  function draw(l: Look, dt: number, trying = false) {
    const stop = stops[l.at];
    const next = l.f ? stops[l.at + 1] : undefined;
    const vending = !!next && stop.kind !== 'sealed';
    if (vending) empty(slotsOf(l.at + 1));
    dark = l.dark;
    uniforms.uBare.value = vending ? 1 : 0;
    uniforms.uDark.value = l.dark;
    // The words of the first page need the wall behind them dark
    const reading = l.at === 0 ? l.words[0] : 0;
    uniforms.uShade.value.x = phone ? -2 : mix(-2, 0.3, reading);
    uniforms.uShade.value.y = phone ? -1 : mix(-1, 0.52, reading);
    uniforms.uShade.value.z = phone ? mix(2, 0.72, reading) : 2;
    uniforms.uShade.value.w = phone ? mix(3, 0.86, reading) : 3;
    uniforms.uOver.value.z = 0;

    front.visible = l.dark < 0.8;
    machine.display.visible = l.dark < 0.8;
    (machine.display.material as THREE.MeshBasicMaterial).color.setScalar(1 - l.dark);
    wet.uniforms.uOn.value = 1 - part(l.dark, 0, 0.7);
    lampOnCat.intensity = 5 * (1 - l.dark);
    if (front.visible && !calm) {
      time += dt;
      wet.uniforms.uT.value = time;
      if (l.at === 0) busy = true;
    }
    // In the machine a thing has the machine's light, in your hand its own
    const held = next ? (vending ? Math.max(l.rise, 1 - part(l.gone, 0, 0.8)) : 1) : l.at ? 1 : 0;
    hand.intensity = 2 * held;
    inside.top.intensity = 38 * (1 - held);
    inside.fill.intensity = 10 * (1 - held);

    for (const t of things.values()) {
      t.packet.group.visible = false;
      for (const print of t.prints) print.mesh.visible = false;
    }
    for (const t of tins) t.group.visible = false;

    rows.forEach(({ next: second, coil, code }) => {
      if (second) second.visible = vending;
      coil.visible = vending && !!code;
      if (!second || !vending) return;
      const slot = slotOf(code);
      second.position.copy(slot.packs[1].position);
      second.position.z += l.coil * PITCH;
      coil.rotation.z = -l.coil * TAU;
    });

    let falling: THREE.Object3D | null = null;
    const one = (good: number, k: Look, coming: boolean, gone: number) => {
      const t = thing(good);
      const { packet } = t;
      const tall = packet.size.h;
      turn(t, coming || gone ? 1 : k.f, dt);
      // Back in one piece when you go back to it
      if (trying) {
        // It stays as it is
      } else if (k.f > 0.3 || k.out) t.opened = true;
      else if (t.opened && !k.f) {
        t.opened = false;
        packet.mend();
      }
      const out = packet.own ? Math.max(k.out, 0) : k.out;
      const open = soft(part(out, 0.25, 1));
      const near = pose(closed(tall), facing(t.pitch, t.yaw, 0));
      const back = pose(stepped(tall), facing(0.12, 0.12, phone ? 0.1 : 0.08));
      let p = near;
      if (open) {
        p.position.lerp(back.position, open);
        p.quaternion.slerp(back.quaternion, open);
      }
      if (coming) p = vend(goods[good].code, l, 0, near);
      if (gone)
        down(
          p,
          gone,
          tall,
          mix(phone ? above().fills : 0.72, phone ? above().fills * 0.46 : 0.46, open),
        );
      place(packet.group, p);
      packet.group.updateMatrixWorld();
      packet.show(
        k.rip,
        packet.own ? Math.max(k.off, part(k.f, 0, 0.6), k.out === 1 ? 1 : 0) : k.off,
      );
      lay(t, k, coming ? 0 : out, gone, dt);
      if (coming) falling = packet.group;
    };
    const several = (k: 'small' | 'cans', coming: boolean, gone: number) => {
      const list = k === 'small' ? small : cans;
      list.forEach((_, i) => {
        const tall = k === 'small' ? thing(small[i]).packet.size.h : 0.5;
        const fills = phone ? 0.18 : 0.4;
        let object: THREE.Object3D;
        let p: Pose;
        if (k === 'small') {
          const t = thing(small[i]);
          turn(t, coming || gone ? 1 : 0, dt);
          object = t.packet.group;
          p = towards(four(i, tall), t.pitch, t.yaw);
          t.packet.show(0, 0);
          if (t.packet.own) t.packet.show(1, t.open);
        } else {
          const t = tins[i];
          t.yaw += (t.yawTo - t.yaw) * (calm ? 1 : near(9, dt));
          if (Math.abs(t.yawTo - t.yaw) > 0.002) busy = true;
          object = t.group;
          p = towards(tin(i, tall), 0.08, t.yaw);
        }
        const code = k === 'small' ? goods[small[i]].code : cans[i].code;
        if (coming) p = vend(code, l, i * 0.12, p);
        if (gone) down(p, gone, tall, fills);
        place(object, p);
        if (coming && !i) falling = object;
        if (k === 'small') {
          const t = thing(small[i]);
          t.packet.group.updateMatrixWorld();
          if (t.packet.own && t.open < 1) {
            t.open = calm ? 1 : Math.min(1, t.open + dt / 0.6);
            busy = true;
          }
          if (!coming && !gone) lay(t, look(SMALL), 0, 0, dt);
        }
      });
    };

    if (l.gone < 1) {
      if (stop.kind === 'sealed') one(stop.good, l, false, 0);
      else if (stop.kind === 'open') one(stop.good, l, false, l.gone);
      else if (stop.kind !== 'front') several(stop.kind, false, l.gone);
    }
    if (vending && next) {
      if (next.kind === 'sealed') one(next.good, { ...look(l.at + 1) }, true, 0);
      else if (next.kind === 'small' || next.kind === 'cans') several(next.kind, true, 0);
    }

    if (front.visible) {
      const eye = V(pointer.x, pointer.y, 0.5).applyMatrix4(camera.projectionMatrixInverse);
      eye.multiplyScalar(-4 / eye.z).applyMatrix4(camera.matrixWorld);
      if (falling && l.coil > 0.2) (falling as THREE.Object3D).getWorldPosition(eye);
      cat.tick(dt, eye, calm);
    }

    if (trying) return renderer.render(scene, camera);
    if (over && l.at === 0 && !l.f) {
      if (over.slot) {
        const { x, y } = over.slot;
        const a = V(x - 0.31, y - 0.02, 0.25).project(camera);
        const b = V(x + 0.31, y + (over.slot.item.kind === 'can' ? 0.6 : 0.82), 0.25).project(
          camera,
        );
        uniforms.uOver.value.set(
          (a.x + b.x) / 4 + 0.5,
          (a.y + b.y) / 4 + 0.5,
          (b.x - a.x) / 4,
          (b.y - a.y) / 4,
        );
      }
      const p = over.at.clone().project(camera);
      hooks.onTag(over.name, ((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h);
    } else hooks.onTag(null, 0, 0);

    noises(l, vending);
    const tearing = stop.kind === 'sealed' && l.f > 0;
    const names = l.words.map((x, i) =>
      tearing && (i === l.at || i === l.at + 1) ? Number((i === l.at) === l.f < 0.5) : x,
    );
    const key = [...l.words, ...names].map((x) => x.toFixed(2)).join();
    if (key !== said) {
      said = key;
      hooks.onWords(l.words, names);
    }
    renderer.render(scene, camera);
  }

  function noises(l: Look, vending: boolean) {
    const passed = (key: keyof typeof was, at: number, now: number) => was[key] < at && now >= at;
    if (vending) {
      if (passed('coil', 0.12, l.coil)) sound.motor(0.35);
      if (passed('coil', 0.98, l.coil)) sound.tok(0.5);
      if (passed('fall', 0.95, l.fall)) {
        sound.thud(0.55);
        cat.hear();
      }
      if (passed('rise', 0.08, l.rise)) sound.flap();
      Object.assign(was, { coil: l.coil, fall: l.fall, rise: l.rise });
    } else if (stops[l.at].kind === 'sealed') {
      if (Math.floor(l.rip * 9) > Math.floor(was.rip * 9)) sound.tear(0.05);
      if (passed('out', 0.1, l.out)) sound.slide();
      Object.assign(was, { rip: l.rip, out: l.out, coil: 0, fall: 0, rise: 0 });
    } else if (!l.f) Object.assign(was, { coil: 0, fall: 0, rise: 0, rip: 0, out: 0 });
  }

  // Goes to the side it was left nearest to, without swinging past it
  function turn(t: Thing, leaving: number, dt: number) {
    if (grip?.thing === t && grip.does === 'turn') return;
    const to = leaving ? Math.round(t.yaw / TAU) * TAU : t.yawTo;
    if (calm) t.yaw = to;
    const k = near(leaving ? 16 : 9, dt);
    t.yaw += (to - t.yaw) * k;
    t.pitch -= t.pitch * k;
    if (Math.abs(to - t.yaw) + Math.abs(t.pitch) > 0.001) busy = true;
    else {
      t.yaw = to;
      t.pitch = 0;
      if (leaving) t.yaw = t.yawTo = 0;
    }
  }

  // ---------- the clock, which only runs while something moves

  let frame = 0;
  let last = 0;
  let gone = false;
  let slow = 0;
  let count = 0;
  let compiled = false;
  let idle = 0;

  function tick(now: number) {
    frame = 0;
    if (gone || document.hidden || !compiled) return;
    // The drawing takes over from the still picture while the page rests, never in the middle of a turn
    if (!count && (jump || where() % 1)) return;
    const passed = last ? (now - last) / 1000 : 0;
    last = now;
    busy = false;
    const l = here(now);
    draw(l, Math.min(0.05, passed));
    if (!count++) hooks.onFirstFrame();
    // A slower computer gets a softer picture and keeps the movement
    if (count > 40 && passed > 0 && passed < 0.2) {
      slow = passed > 0.024 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 30 && sharpness > 1 && !l.f) {
        slow = 0;
        sharpness = Math.max(1, sharpness * 0.75);
        resize();
      }
    }
    if (l.f || grip) {
      clearTimeout(idle);
      idle = 0;
    } else if (!idle && !prepared()) idle = window.setTimeout(ready, 160);
    if (busy || grip) wake();
    else last = 0;
  }
  function wake() {
    if (!frame && !gone) frame = requestAnimationFrame(tick);
  }

  // While you read, what the next push needs is made ready, so nothing has to be made in the middle
  // of a move. That goes for the graphics chip too: it draws the next move once, a dot of it
  let known = -1;
  let moment = 0;
  const MOMENTS = [0.12, 0.42, 0.62, 0.95];
  const prepared = () =>
    known === Math.round(where()) && moment === MOMENTS.length && !fresh.length;
  function ready() {
    idle = 0;
    if (gone || jump || grip || document.hidden) return;
    const u = where();
    const at = Math.round(u);
    if (Math.abs(u - at) > 0.001) return;
    if (known !== at) {
      known = at;
      moment = 0;
      const { kind } = stops[at];
      if (kind !== 'front') tidy([at - 2, at - 1, at, at + 1, at + 2].flatMap(goodsAt));
      if (kind === 'sealed') empty(slotsOf(at));
      else if (at < stops.length - 1) empty(slotsOf(at + 1));
    } else {
      const wanted = [at + 1, at - 1].flatMap(goodsAt).find((good) => !things.has(good));
      if (wanted !== undefined) thing(wanted);
      else if (fresh.length) renderer.initTexture(fresh.shift()!);
      else if (at === stops.length - 1) moment = MOMENTS.length;
      else {
        renderer.setScissorTest(true);
        renderer.setScissor(0, 0, 1, 1);
        draw(look(at + MOMENTS[moment++]), 0, true);
        renderer.setScissorTest(false);
        draw(look(at), 0, true);
      }
    }
    if (!prepared()) idle = window.setTimeout(ready, 40);
  }

  // ---------- the hand

  type Grip = {
    thing: Thing | null;
    tin: number;
    does: 'none' | 'turn' | 'tear' | 'card' | 'cat';
    path: Path;
    x: number;
    y: number;
    lx: number;
    moved: number;
    id: number;
  };
  let grip: Grip | null = null;
  const ray = new THREE.Raycaster();
  const aim = new THREE.Vector2();
  const aimed = (e: PointerEvent) => {
    aim.set((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2);
    ray.setFromCamera(aim, camera);
  };
  const resting = () => {
    const u = where();
    return Math.abs(u - Math.round(u)) < 0.01 && !jump ? Math.round(u) : -1;
  };
  const sheet = new THREE.Plane();
  function onPacket(t: Thing): Point | null {
    const { group, size } = t.packet;
    if (Math.cos(t.yaw) < 0.7) return null;
    sheet.setFromNormalAndCoplanarPoint(
      V(0, 0, 1).applyQuaternion(group.quaternion),
      group.position,
    );
    const p = ray.ray.intersectPlane(sheet, V());
    if (!p) return null;
    group.worldToLocal(p);
    return [p.x / size.w + 0.5, (p.y / size.h + 0.5) * TALL];
  }
  const touching = (o: THREE.Object3D) => o.visible && ray.intersectObject(o, true).length > 0;
  const isControl = (e: Event) => (e.target as Element).closest?.('a, button, dialog, [data-read]');

  // What's under the pointer, and what a drag from here would do
  function find(e: PointerEvent) {
    aimed(e);
    const stop = resting();
    if (stop < 0) return null;
    const s = stops[stop];
    if (s.kind === 'front') {
      const hit = ray.intersectObjects(machine.hits, false);
      const best = hit.find((f) => !f.object.userData.body);
      return best && best.distance - hit[0].distance < 1.6
        ? { data: best.object.userData, object: best.object }
        : null;
    }
    if (s.kind === 'open') {
      const t = thing(s.good);
      return touching(t.prints[t.index]?.mesh ?? t.packet.group)
        ? { thing: t, does: 'card' as const }
        : null;
    }
    if (s.kind === 'cans') {
      const i = tins.findIndex((t) => touching(t.group));
      return i < 0 ? null : { tin: i, does: 'turn' as const };
    }
    for (const good of s.kind === 'small' ? small : [s.good]) {
      const t = thing(good);
      if (t.packet.own) continue;
      const p = onPacket(t);
      if (p && atEdge(p)) return { thing: t, does: 'tear' as const, at: p };
      if (touching(t.packet.group)) return { thing: t, does: 'turn' as const };
    }
    return null;
  }

  const cursors = { turn: 'grab', tear: 'crosshair', card: 'zoom-in', cat: 'grab', none: '' };

  const onDown = (e: PointerEvent) => {
    sound.wake();
    if (e.button || isControl(e)) return;
    const found = find(e);
    grip = {
      thing: found?.thing ?? null,
      tin: found?.tin ?? -1,
      does: found?.does ?? 'none',
      path: found?.at ? [found.at] : [],
      x: e.clientX,
      y: e.clientY,
      lx: e.clientX,
      moved: 0,
      id: e.pointerId,
    };
    if (grip.does === 'tear') host.setPointerCapture(e.pointerId);
    wake();
  };

  const onMove = (e: PointerEvent) => {
    pointer.x = (e.clientX / w) * 2 - 1;
    pointer.y = 1 - (e.clientY / h) * 2;
    if (!grip) {
      if (e.pointerType === 'touch') return;
      const found = isControl(e) ? null : find(e);
      host.style.cursor = found
        ? 'does' in found && found.does
          ? cursors[found.does]
          : 'pointer'
        : '';
      point(
        found && 'data' in found
          ? (found as { data: Record<string, unknown>; object: THREE.Object3D })
          : null,
      );
      return;
    }
    const dx = e.clientX - grip.lx;
    grip.lx = e.clientX;
    grip.moved = Math.max(grip.moved, Math.hypot(e.clientX - grip.x, e.clientY - grip.y));
    if (grip.moved < 5) return;
    const { thing: t } = grip;
    if (grip.does === 'tear' && t) {
      aimed(e);
      const p = onPacket(t);
      if (!p) return;
      const end = grip.path.at(-1)!;
      if (Math.hypot(p[0] - end[0], p[1] - end[1]) < 0.012) return;
      if (grip.path.length === 1) {
        // The tear begins at the edge, also when the finger came down a little inside it
        const [x, y] = grip.path[0];
        const gaps = [x, 1 - x, y, TALL - y];
        const side = gaps.indexOf(Math.min(...gaps));
        const start: Point = [
          [-0.05, y],
          [1.05, y],
          [x, -0.05],
          [x, TALL + 0.05],
        ][side] as Point;
        grip.path = [start, grip.path[0]];
        t.packet.slits.push(grip.path);
      }
      grip.path.push(p);
      t.packet.slits[t.packet.slits.length - 1] = grip.path;
      if (grip.path.length % 2) sound.tear(0.04);
      const inIt = p[0] > 0 && p[0] < 1 && p[1] > 0 && p[1] < TALL;
      if (!inIt && grip.path.length > 5) through(t, grip.path);
    } else if (grip.does === 'turn') {
      if (t) {
        t.yaw += dx * 0.0095;
        t.pitch = clamp(t.pitch + (e.movementY || 0) * 0.004, -0.5, 0.5);
      } else {
        const can = tins[grip.tin];
        can.yaw += dx * 0.012;
        can.yawTo = can.yaw;
      }
    } else if (grip.does === 'card' && t && t.prints.length > 1) t.drag += dx;
    wake();
  };

  // The tear got to another edge
  function through(t: Thing, path: Path) {
    t.packet.slits.pop();
    if (grip) grip.does = 'none';
    if (!t.packet.tear(path)) {
      t.packet.slits.push(path);
      return;
    }
    sound.tear(0.25);
    t.open = 0;
    hooks.onTorn(t.good);
    wake();
  }

  const onUp = (e: PointerEvent) => {
    const g = grip;
    grip = null;
    if (!g) return;
    wake();
    const { thing: t } = g;
    if (g.moved < 6) {
      if (isControl(e)) return;
      const found = find(e);
      if (found && 'data' in found) return tap((found as { data: Record<string, unknown> }).data);
      if (g.does === 'turn' && t) return flip(t);
      if (g.does === 'turn') return skill(g.tin, 1, true);
      if (g.does === 'card' && t) return hooks.onLook(t.good, t.index);
      return;
    }
    if (!t) {
      if (g.does === 'turn') {
        // Rests with the nearest name in front
        const can = tins[g.tin];
        const away = (i: number) => {
          const d = can.yaw + (placeOf(cans[g.tin], i) - 0.25) * TAU;
          return Math.abs(d - Math.round(d / TAU) * TAU);
        };
        const best = cans[g.tin].skills.reduce((a, _, i) => (away(i) < away(a) ? i : a), 0);
        skill(g.tin, best);
        hooks.onSkill(g.tin, best);
      }
      return;
    }
    if (g.does === 'turn') {
      // A third of the way round is enough to go on to the other side
      const way = Math.sign(t.yaw - t.yawTo);
      const sides = Math.floor(Math.abs(t.yaw - t.yawTo) / Math.PI + 0.7);
      t.yawTo += way * sides * Math.PI;
    }
    if (g.does === 'tear' && g.path.length > 2 && enough(g.path)) through(t, finish(g.path));
    if (g.does === 'card') {
      if (Math.abs(t.drag) > w * 0.07) card(t.drag < 0 ? 1 : -1);
      t.drag = 0;
    }
  };
  const onCancel = () => {
    if (grip?.thing) {
      grip.thing.drag = 0;
      grip.thing.yawTo = Math.round(grip.thing.yaw / Math.PI) * Math.PI;
    }
    grip = null;
    wake();
  };

  const named = (data: Record<string, unknown>) =>
    data.slot
      ? (data.slot as Slot).item.name
      : data.isSticker
        ? 'Contact'
        : data.prize
          ? '2nd place, KMUTT IoT Hackathon'
          : data.cat
            ? 'Cat'
            : null;
  function point(found: { data: Record<string, unknown>; object: THREE.Object3D } | null) {
    const name = found && named(found.data);
    const slot = (found?.data.slot as Slot) ?? null;
    if (!name) {
      if (over) wake();
      over = null;
      return;
    }
    const at = slot ? V(slot.x, slot.y - 0.2, 0.5) : found!.object.getWorldPosition(V());
    if (!slot) at.y += found!.data.cat ? 0.4 : 0.42;
    over = { slot, name, at };
    wake();
  }
  function tap(data: Record<string, unknown>) {
    if (data.slot) hooks.onPick((data.slot as Slot).item.id);
    else if (data.key) press(data.key as string);
    else if (data.isSticker) hooks.onPick('contact');
    else if (data.prize) hooks.onPick('nfc-attendance');
    else if (data.cat) {
      cat.stroke();
      sound.purr();
    }
  }
  function press(key: string) {
    sound.click();
    if (key >= 'A') typed = key;
    else if (typed) {
      const code = typed + key;
      typed = '';
      machine.say(code);
      wake();
      hooks.onPick(stock.find((thing) => thing.code === code)!.id);
      setTimeout(() => machine.say('Pick a\nproject'), 1200);
      return;
    }
    machine.say(typed ? `${typed}_` : 'Letter\nfirst');
    wake();
  }

  function flip(t: Thing) {
    sound.crinkle();
    t.yawTo = Math.round(t.yaw / Math.PI) * Math.PI + Math.PI;
    wake();
  }
  function skill(can: number, index: number, on = false) {
    const t = tins[can];
    const all = cans[can].skills;
    if (on) {
      index = ((t.group.userData.skill ?? -1) + 1) % all.length;
      hooks.onSkill(can, index);
    }
    t.group.userData.skill = index;
    const wanted = -(placeOf(cans[can], index) - 0.25) * TAU;
    t.yawTo = wanted + Math.round((t.yaw - wanted) / TAU) * TAU;
    sound.tick();
    wake();
  }
  const current = () => {
    const s = stops[Math.round(where())];
    return s.kind === 'open' || s.kind === 'sealed' ? thing(s.good) : null;
  };
  function card(way: number) {
    const t = current();
    if (!t || t.prints.length < 2) return;
    const n = t.prints.length;
    const leaving = t.prints[t.index];
    leaving.swing = 0;
    leaving.live?.reset?.();
    t.index = (t.index + way + n) % n;
    t.shown = 0;
    turned.set(t.good, t.index);
    sound.slide();
    hooks.onCard(t.good, t.index);
    hooks.onStep(t.good, 0);
    wake();
  }

  // Holding something doesn't select the words next to it
  const onMouse = (e: MouseEvent) => {
    if (grip && grip.does !== 'none') e.preventDefault();
  };
  host.addEventListener('mousedown', onMouse);
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerup', onUp);
  host.addEventListener('pointercancel', onCancel);
  const onLeave = () => point(null);
  host.addEventListener('pointerleave', onLeave);
  addEventListener('scroll', wake, { passive: true });
  const onShow = () => {
    last = 0;
    wake();
  };
  document.addEventListener('visibilitychange', onShow);
  const sizes = new ResizeObserver(() => {
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) resize();
  });
  const onLost = (e: Event) => {
    e.preventDefault();
    if (!gone) hooks.onLost();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  resize();
  sizes.observe(canvas);
  // The first packet is made before the still picture goes away, so the first push is as smooth as the rest
  thing(goodsAt(Math.max(1, Math.round(where())))[0] ?? small[0]);
  const start = () => {
    compiled = true;
    wake();
  };
  renderer.compileAsync(scene, camera).then(start, start);

  return {
    wake,
    // Goes to a stop straight from here, without everything in between
    jump(to: number) {
      if (!count) return;
      const kind = stops[to].kind;
      jump = {
        to,
        began: performance.now(),
        from: calm ? 1 : kind === 'front' || kind === 'open' ? 450 : 1000,
        dark,
      };
      last = 0;
      wake();
    },
    flip() {
      const t = current();
      if (t) flip(t);
    },
    card,
    work() {
      const t = current();
      const live = t?.prints[t.index].live;
      if (!live?.press) return;
      sound.click();
      const step = live.press();
      t!.prints[t!.index].map!.needsUpdate = true;
      t!.until = t!.shown + 1.2;
      hooks.onStep(t!.good, step);
      wake();
    },
    again() {
      const t = current();
      if (t) t.shown = 0;
      wake();
    },
    skill,
    // Tears one of the small ones open
    rip(good: number) {
      const t = thing(good);
      if (t.packet.own) return hooks.onLook(good, 0);
      const y = TALL * 0.86;
      through(t, [
        [-0.05, y],
        [0.5, y - 0.02],
        [1.05, y + 0.01],
      ]);
    },
    dispose() {
      gone = true;
      clearTimeout(idle);
      cancelAnimationFrame(frame);
      sizes.disconnect();
      removeEventListener('scroll', wake);
      document.removeEventListener('visibilitychange', onShow);
      host.removeEventListener('mousedown', onMouse);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointercancel', onCancel);
      host.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('webglcontextlost', onLost);
      tidy([]);
      for (const s of [world, scene])
        s.traverse((o) => {
          const mesh = o as THREE.Mesh;
          mesh.geometry?.dispose();
          for (const material of [mesh.material].flat()) {
            if (!material) continue;
            (material as THREE.MeshStandardMaterial).map?.dispose();
            material.dispose();
          }
        });
      full.dispose();
      bare.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}

export type Stage = ReturnType<typeof startStage>;
