import * as THREE from 'three';
import { createContainer } from './container';
import { Hoist } from './hoist';
import { add, box, createKit, ease, group, mix, part, Spring } from './kit';
import { distance, drop, haul, nearest, sideways, spots } from './path';
import { DEEP, HIGH, LONG, ROOM, roomX, TRUCK } from './places';
import { rooms as about } from './content';
import { BEAM, createCrane, createPort } from './port';
import { createBot } from './rooms/bot';
import { createCheckin } from './rooms/checkin';
import { createChess } from './rooms/chess';
import type { MakeRoom, RoomScene } from './rooms/room';
import { createServer } from './rooms/server';
import { createWallet } from './rooms/wallet';
import type { Sound } from './sound';
import { CERTS, END, FIRST, JOBS, poses, SKILLS, SMALL, type Pose } from './stops';
import { BED, createYard } from './yard';

const FOV = 22;
const makers: MakeRoom[] = [createCheckin, createWallet, createServer, createBot, createChess];

export interface Hooks {
  onFirstFrame(): void;
  onLost(): void;
  onStand(spot: number): void;
  onGrab(): void;
  onSay(room: number, text: string): void;
  onOffer(room: number, name: string): void;
  // How much height the words of each stop take, then where they can start and where the ramp ends
  heights(): number[];
  onPlace(stop: number, at: number, ramp: number): void;
  // Where the words of each stop belong now, and the label on the container's side
  onLook(
    words: { x: number; on: number }[],
    label: { x: number; y: number; turn: number; on: number },
  ): void;
  onCrate(index: number | null, press: boolean): void;
  // The picture on the wall was pressed
  onPhoto(room: number): void;
  onPaper(i: number): void;
}

export interface Running {
  act(room: number): void;
  hop(crate: number): void;
  put(spot: number): void;
  dispose(): void;
}

export function startPort(
  canvas: HTMLCanvasElement,
  where: () => number,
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
  renderer.toneMappingExposure = 1;
  const small = innerWidth < 760;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 260);
  const kit = createKit();
  const port = createPort(kit, scene, small);
  const crane = createCrane(kit, scene);
  const container = createContainer(kit, small);
  scene.add(container.group);
  const yard = createYard(kit, scene, calm);

  const reach = { left: spots[0], right: spots[5], floor: 0, roof: 6, top: BEAM - HIGH };
  const hoist = new Hoist(reach);
  let p = where();
  if (calm) p = Math.round(p);
  let home = spots[4];
  let away = false;
  const arrive = p < 0.6 && !calm;

  let wide = 0;
  let high = 0;
  let phone = false;
  // A phone has no room above it: any higher and the name goes behind the menu
  const height = (y: number) => (phone ? Math.min(1.7, y) : y);
  let stops: Pose[] = [];
  const eye = new THREE.Vector3();
  const at = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const follow = new Spring(home, 26, 10);
  const jolt = new Spring(0, 260, 11);
  const fold = new Spring(0, 60, 14);
  const free = new Spring(0, 40, 12);
  const sink = new Spring(0, 160, 9);
  const swing = new Spring(0, 30, 2.4);
  const carry = new Spring(0, 90, 19);

  // Rooms
  const rooms = makers.map((make, i) => {
    const jobs: { at: number; run: () => void }[] = [];
    let time = 0;
    const g = group(container.inside, roomX(i), 0.19, 0);
    const scene: RoomScene = make(g, {
      kit,
      calm,
      after: (seconds, run) => void jobs.push({ at: time + seconds, run }),
      say: (text) => hooks.onSay(i, text),
      offer: (name) => hooks.onOffer(i, name),
      beep: (kind) => sound.play(kind),
    });
    // Rooms next to the one you're in go a little darker
    const shade = new THREE.Mesh(
      new THREE.PlaneGeometry(ROOM - 0.07, HIGH - 0.2),
      new THREE.MeshBasicMaterial({
        color: '#13204a',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    shade.position.set(0, HIGH / 2 - 0.19, DEEP / 2 - 0.12);
    shade.renderOrder = 5;
    g.add(shade);
    // The real thing, in a frame on the wall
    const { photo } = about[i];
    const { x, y, wide } = scene.wall;
    const tall = (wide * photo.high) / photo.wide;
    const frame = add(box(wide + 0.07, tall + 0.07, 0.04), kit.dark, g, x, y, -1.22);
    const print = new THREE.MeshBasicMaterial({ color: '#f4efe4', toneMapped: false });
    add(new THREE.PlaneGeometry(wide, tall), print, frame, 0, 0, 0.022).castShadow = false;
    return {
      scene,
      group: g,
      frame,
      shade: shade.material,
      // Only fetched once the page itself is up
      load() {
        new THREE.TextureLoader().load(photo.src, (map) => {
          if (gone) return map.dispose();
          map.colorSpace = THREE.SRGBColorSpace;
          map.anisotropy = 8;
          print.map = map;
          print.color.set('#ffffff');
          print.needsUpdate = true;
        });
      },
      step(dt: number) {
        time += dt;
        for (let k = 0; k < jobs.length; k++)
          if (jobs[k].at <= time) {
            const [{ run }] = jobs.splice(k--, 1);
            run();
          }
        scene.step(dt, time);
      },
    };
  });

  function measure() {
    wide = canvas.clientWidth;
    high = canvas.clientHeight;
    // A phone on its side has the picture on the left and the words on the right
    const side = innerHeight < 500 && innerWidth > innerHeight;
    phone = side || wide / high < 0.85;
    stops = poses(phone);
    if (side) for (const s of stops) s.up = 0.54;
    renderer.setSize(wide, high, false);
    camera.aspect = wide / high;
    if (side) {
      hooks.heights().forEach((_, k) => hooks.onPlace(k, 0, 0));
      return;
    }
    const s = stops[FIRST];
    const far = distance(s, camera.aspect, FOV);
    const down = (y: number, z: number) => {
      const dy = y - s.y;
      const dz = z - s.z;
      const deep = far - dz * Math.cos(s.pitch) - dy * Math.sin(s.pitch);
      const drop = dz * Math.sin(s.pitch) - dy * Math.cos(s.pitch);
      return s.up * high + (drop / deep / Math.tan((FOV * Math.PI) / 360)) * (high / 2);
    };
    const lip = down(0.15, DEEP / 2) + (phone ? 8 : 26);
    const ramp = down(0.1, DEEP / 2 + 2.8) + 6;
    // When the words need more room, the whole picture gets smaller towards the top
    const start = stops.map((_, k) => (k && k < END ? lip : high * (phone ? 0.6 : 0.7)));
    const fit = hooks.heights().map((need, k) => {
      return Math.min(1, Math.max(0.5, (high - need - (phone ? 30 : 14)) / start[k]));
    });
    const least = Math.min(...fit.slice(FIRST, SKILLS));
    stops.forEach((stop, k) => {
      const f = k >= FIRST && k < SKILLS ? least : fit[k];
      stop.up *= f;
      stop.tall /= f;
      stop.wide /= f;
      hooks.onPlace(k, start[k] * f, ramp * f);
    });
  }

  const now = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, up: 0, far: 0 };
  function look() {
    const i = Math.min(stops.length - 2, Math.floor(p));
    const t = p - i;
    const [a, b] = [stops[i], stops[i + 1]];
    const aspect = wide / high;
    for (const key of ['x', 'y', 'z', 'yaw', 'pitch', 'up'] as const)
      now[key] = mix(a[key], b[key], t);
    // Distances multiply, they don't add, so the pace stays even between near and far
    now.far = Math.exp(
      mix(Math.log(distance(a, aspect, FOV)), Math.log(distance(b, aspect, FOV)), t),
    );
    at.set(follow.value + now.x, now.y + jolt.value * 0.03, now.z);
    eye
      .set(
        Math.sin(now.yaw) * Math.cos(now.pitch),
        Math.sin(now.pitch),
        Math.cos(now.yaw) * Math.cos(now.pitch),
      )
      .multiplyScalar(now.far)
      .add(at);
    camera.position.copy(eye);
    camera.lookAt(at);
    camera.near = Math.max(1, now.far * 0.25);
    camera.far = now.far + 210;
    camera.setViewOffset(wide, high, 0, (0.5 - now.up) * high, wide, high);
    camera.updateMatrixWorld();
    const close = now.far * Math.tan((FOV * Math.PI) / 360) * Math.max(1, aspect);
    port.light(at.x, 0, Math.min(26, Math.max(9, close * 1.25)), now.far);

    hooks.onLook(
      stops.map((_, k) => {
        const off = Math.abs(p - k);
        const slides = k >= FIRST && k < END;
        return {
          // Between rooms the words move over like pages, everywhere else they fade
          x: slides && p > FIRST - 0.5 && p < END - 0.5 ? (k - p) * wide : 0,
          on:
            slides && p >= FIRST && p <= JOBS
              ? 1 - part(off, 0.5, 0.95)
              : (1 - part(off, 0.12, 0.4)) * (k ? 1 : Math.min(1, Math.max(0, 1 - carry.value))),
        };
      }),
      (() => {
        tmp
          .set(4.55, 1.5, DEEP / 2 + 0.1)
          .applyMatrix4(container.group.matrixWorld)
          .project(camera);
        return {
          x: (tmp.x * 0.5 + 0.5) * wide,
          y: (0.5 - tmp.y * 0.5) * high,
          turn: -hoist.angle * 0.42,
          on: away ? part(p, JOBS + 0.45, JOBS + 0.8) : 0,
        };
      })(),
    );
  }

  // What the crane does at which point of the way
  function direct() {
    const far = p > JOBS - 0.05;
    if (far !== away) {
      away = far;
      reach.floor = away ? BED : 0;
      reach.right = away ? home + TRUCK : spots[5];
      reach.left = away ? home + TRUCK - 9 : spots[0];
      if (away) hoist.place(home + TRUCK - (calm ? 0 : 9), calm ? BED : 6);
      else hoist.place(home, 0);
      fold.set(away ? 0 : 1);
      free.set(away ? 0 : 1);
      loaded = away && calm;
    }
    if (away) {
      if (loaded && p > JOBS + 0.3) return;
      if (p > JOBS + 0.5) {
        const x = home + TRUCK;
        if (Math.abs(hoist.hook - x) < 0.5 && Math.abs(hoist.angle) < 0.06) hoist.let(x);
        else if (hoist.held || hoist.standing) hoist.hold(x, height(3.4));
      } else {
        loaded = false;
        hoist.hold(home + TRUCK - 9, 5.4);
      }
      return;
    }
    if (p > 1.12 && (hoist.held || held)) {
      held = null;
      hoist.let(spots[nearest(hoist.hook)]);
    }
    fold.to = hoist.standing
      ? ease(part(p, 1.18, 1.85)) * (1 - ease(part(p, SKILLS - 0.75, SKILLS - 0.2)))
      : 0;
    free.to = hoist.standing && p > 1.1 ? 1 : 0;
  }

  // Grabbing the container, and pressing things
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  let held: { x: number; dx: number; dy: number; from: number } | null = null;
  // A finger that's down on something, before it's clear if it wants to scroll or to carry
  let maybe: { x: number; y: number } | null = null;
  // A card or a crate in your hand
  let carried: { z: number; dx: number; dy: number; move(x: number, y: number): void; end(): void };
  let carrying = false;
  let moved = false;
  let loaded = false;
  type Hit =
    | { kind: 'box' | 'truck' }
    | { kind: 'room' | 'photo' | 'crate' | 'paper'; i: number }
    | { kind: 'loose'; i: number; thing: number };

  function aim(x: number, y: number) {
    pointer.set((x / wide) * 2 - 1, 1 - (y / high) * 2);
    ray.setFromCamera(pointer, camera);
  }
  function find(x: number, y: number): Hit | null {
    if (x > wide) return null;
    aim(x, y);
    if (p < 1.12) {
      container.hit.visible = true;
      const hit = ray.intersectObject(container.hit).length > 0;
      container.hit.visible = false;
      return hit ? { kind: 'box' } : null;
    }
    const stop = Math.round(p);
    if (stop >= FIRST && stop < SKILLS) {
      const i = stop - FIRST;
      const { hits, loose } = rooms[i].scene;
      const thing = loose?.things.findIndex((o) => ray.intersectObject(o, true).length > 0) ?? -1;
      if (thing >= 0) return { kind: 'loose', i, thing };
      if (ray.intersectObject(rooms[i].frame, true).length) return { kind: 'photo', i };
      return ray.intersectObjects(hits, true).length ? { kind: 'room', i } : null;
    }
    if (stop === JOBS) return ray.intersectObject(yard.cab, true).length ? { kind: 'truck' } : null;
    if (stop === CERTS) {
      const i = yard.papers.indexOf(ray.intersectObjects(yard.papers, false)[0]?.object as never);
      return i < 0 ? null : { kind: 'paper', i };
    }
    if (stop === SMALL) {
      const hit = ray.intersectObjects(yard.crates.map((c) => c.mesh))[0];
      const i = yard.crates.findIndex((c) => c.mesh === hit?.object);
      return i < 0 ? null : { kind: 'crate', i };
    }
    return null;
  }
  const mine = (e: Event) =>
    !(e.target as HTMLElement).closest?.('a, button, p, h1, h2, h3, li, dialog');
  let over = -1;
  function point(e: PointerEvent) {
    if (held) {
      aim(e.clientX, e.clientY);
      if (!ray.ray.intersectPlane(plane, tmp)) return;
      const x = phone ? held.from + haul(e.clientX - held.x, wide) : tmp.x + held.dx;
      hoist.hold(x, height(tmp.y + held.dy));
      return;
    }
    if (carrying) {
      aim(e.clientX, e.clientY);
      flat.constant = -carried.z;
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) moved = true;
      if (moved && ray.ray.intersectPlane(flat, tmp))
        carried.move(tmp.x + carried.dx, tmp.y + carried.dy);
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const hit = mine(e) ? find(e.clientX, e.clientY) : null;
    document.documentElement.style.cursor = !hit
      ? ''
      : hit.kind === 'box' || hit.kind === 'loose' || hit.kind === 'crate'
        ? 'grab'
        : 'pointer';
    const crate = hit?.kind === 'crate' ? hit.i : -1;
    if (crate !== over) {
      over = crate;
      if (crate >= 0) yard.crates[crate].hop.speed = 2.2;
      hooks.onCrate(crate < 0 ? null : crate, false);
    }
  }
  const flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  // Picks up a card or a crate, by the spot where you took hold of it
  function pick(hit: Hit) {
    const crate = hit.kind === 'crate' ? yard.crates[hit.i] : null;
    const room = hit.kind === 'loose' ? rooms[hit.i] : null;
    if (!crate && !room) return false;
    const thing = crate ? crate.mesh : room!.scene.loose!.things[(hit as { thing: number }).thing];
    const place = thing.getWorldPosition(new THREE.Vector3());
    flat.constant = -place.z;
    if (!ray.ray.intersectPlane(flat, tmp)) return false;
    const by = { dx: place.x - tmp.x, dy: place.y - tmp.y };
    if (crate) {
      const z = place.z + 1;
      const base = yard.group.position.x;
      carried = {
        ...by,
        z,
        move: (x, y) => crate.loose.hold(x - base, y),
        end: () => crate.loose.let(),
      };
    } else {
      const { thing } = hit as { thing: number };
      const at = room!.group.getWorldPosition(new THREE.Vector3());
      const { loose, hold } = room!.scene;
      carried = {
        ...by,
        z: at.z + loose!.z,
        move: (x, y) => hold!(thing, x - at.x, y - at.y),
        end: () => room!.scene.let!(),
      };
    }
    carrying = true;
    moved = false;
    return true;
  }
  function press(e: PointerEvent) {
    sound.wake();
    if (!mine(e) || e.button !== 0) return;
    const hit = find(e.clientX, e.clientY);
    if (!hit) return;
    if (e.pointerType === 'touch' && hit.kind !== 'loose') {
      if (hit.kind === 'box' || hit.kind === 'crate') maybe = { x: e.clientX, y: e.clientY };
      return;
    }
    if (hit.kind === 'box') take(e.clientX, e.clientY);
    else if (!pick(hit)) return;
    document.documentElement.style.cursor = 'grabbing';
    e.preventDefault();
  }
  function take(x: number, y: number) {
    if (!ray.ray.intersectPlane(plane, tmp)) return;
    held = { x, from: hoist.hook, dx: hoist.hook - tmp.x, dy: hoist.y - tmp.y };
    hoist.hold(hoist.hook, Math.max(hoist.y, 1.1));
    sound.play('winch');
    hooks.onGrab();
  }
  let start = { x: 0, y: 0 };
  const note = (e: PointerEvent) => (start = { x: e.clientX, y: e.clientY });
  function lift(e: PointerEvent) {
    maybe = null;
    if (carrying) {
      carrying = false;
      carried.end();
      document.documentElement.style.cursor = '';
      if (moved) return;
    }
    if (held) {
      held = null;
      hoist.let(spots[drop(nearest(home), hoist.aim)]);
      document.documentElement.style.cursor = '';
      return;
    }
    if (e.type !== 'pointerup' || !mine(e)) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) return;
    const hit = find(e.clientX, e.clientY);
    if (hit?.kind === 'room' || hit?.kind === 'loose') rooms[hit.i].scene.act();
    if (hit?.kind === 'photo') hooks.onPhoto(hit.i);
    if (hit?.kind === 'paper') hooks.onPaper(hit.i);
    if (hit?.kind === 'truck') {
      yard.honk();
      sound.play('horn');
    }
    if (hit?.kind === 'crate') hooks.onCrate(hit.i, true);
  }
  // Up and down always scrolls. Only a finger that starts sideways on something carries it.
  const touch = (e: TouchEvent) => {
    if (held || carrying) return e.preventDefault();
    if (!maybe || e.type !== 'touchmove' || e.touches.length > 1) return;
    const { clientX: x, clientY: y } = e.touches[0];
    if (Math.hypot(x - maybe.x, y - maybe.y) < 4) return;
    if (sideways(x - maybe.x, y - maybe.y)) {
      const hit = find(maybe.x, maybe.y);
      if (hit?.kind === 'box') take(maybe.x, maybe.y);
      else if (hit) pick(hit);
      e.preventDefault();
    }
    maybe = null;
  };
  addEventListener('pointermove', point);
  addEventListener('pointerdown', note);
  addEventListener('pointerdown', press);
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  addEventListener('touchstart', touch, { passive: false });
  addEventListener('touchmove', touch, { passive: false });

  let frame = 0;
  let last = 0;
  let time = 0;
  let slow = 0;
  let gone = false;

  function step(dt: number) {
    time += dt;
    direct();
    const spin = hoist.angle;
    hoist.step(dt);
    if (hoist.landed) {
      const power = Math.min(1, hoist.landed / 6);
      jolt.speed -= hoist.landed * 5;
      swing.speed += 0.5 + hoist.landed * 0.12;
      sound.play('land', power);
      if (away) {
        loaded = true;
        sink.speed -= 1.6;
      } else {
        home = spots[nearest(hoist.x)];
        hooks.onStand(nearest(hoist.x));
      }
    }
    // Slides the last bit onto the middle of its spot
    if (hoist.standing && !away && Math.abs(hoist.hook - home) > 0.001)
      hoist.place(mix(home, hoist.hook, Math.exp(-dt * 9)), 0);
    follow.to = away ? home : mix(hoist.x, hoist.hook, 0.4);
    follow.step(dt);
    jolt.step(dt);
    sink.step(dt);
    swing.speed += (hoist.angle - spin) * 5;
    swing.step(dt);

    const before = fold.value;
    fold.step(dt);
    if (before < 0.97 && fold.value >= 0.97 && fold.speed > 0.2) {
      jolt.speed -= 9;
      swing.speed += 0.9;
      sound.play('land', 0.6);
    }
    const open = Math.min(1, Math.max(0, fold.value));
    container.fold(open);
    container.door(away ? 0 : ease(part(p, SKILLS - 1.2, SKILLS - 0.35)));
    container.lamps.forEach((lamp, i) => (lamp.rotation.z = swing.value * (0.8 + i * 0.08)));

    // Four cables hold it flatter than one would, and a corner never goes into the ground
    const tilt = hoist.angle * 0.42;
    const y =
      Math.max(hoist.y, reach.floor + Math.sin(Math.abs(tilt)) * (LONG / 2)) +
      (away && hoist.standing ? sink.value * 0.1 : 0);
    container.group.position.set(hoist.x, y, 0);
    container.group.rotation.z = tilt;
    const up = Math.max(0, free.step(dt)) * 6;
    crane.set(hoist.hook, hoist.x - Math.sin(tilt) * HIGH, y + Math.cos(tilt) * HIGH + up, tilt);
    port.step(dt, time);
    yard.group.position.x = home;
    yard.group.visible = p > SKILLS - 1.5;
    // On a phone the words stand where the next plots are painted, so only one of them shows
    carry.to = phone && held ? 1 : 0;
    carry.step(dt);
    port.clear(
      yard.group.visible,
      nearest(home),
      phone ? Math.max(part(p, 0.3, 0.9), Math.min(1, Math.max(0, carry.value))) : 1,
    );
    if (yard.group.visible) yard.step(dt, time);
    const near = p - FIRST;
    rooms.forEach((room, i) => {
      room.group.visible = open > 0.02 && (phone ? Math.abs(near - i) < 1.6 : true);
      room.shade.opacity = 0.42 * Math.min(1, Math.max(0, Math.abs(near - i) - 0.15));
      if (open > 0.02 && Math.abs(near - i) < 2.2) room.step(dt);
    });
  }

  function draw(stamp: number) {
    frame = requestAnimationFrame(draw);
    const real = last ? (stamp - last) / 1000 : 0.016;
    last = stamp;
    const dt = Math.min(0.12, real);
    if (canvas.clientWidth !== wide || canvas.clientHeight !== high) measure();
    const to = where();
    p = calm ? Math.round(to) : mix(to, p, Math.exp(-dt * 9));
    if (Math.abs(p - to) < 0.0005) p = to;
    step(dt);
    look();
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
  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    if (!gone) hooks.onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  measure();
  hoist.place(home, arrive ? height(3.6) : 0);
  container.fold(0.5);
  step(0);
  look();
  let first: ReturnType<typeof setTimeout>;
  void renderer.compileAsync(scene, camera).then(() => {
    if (gone) return;
    renderer.render(scene, camera);
    hooks.onFirstFrame();
    frame = requestAnimationFrame(draw);
    setTimeout(() => !gone && [...rooms, yard].forEach((part) => part.load()), 1500);
    if (arrive) first = setTimeout(() => !held && hoist.held && hoist.let(home), 1100);
  });
  if (process.env.NODE_ENV !== 'production')
    Object.assign(window, {
      port: { hoist, state: () => ({ p, x: hoist.x, y: hoist.y, home, away, loaded }) },
    });

  return {
    act: (i) => rooms[i]?.scene.act(),
    hop(i) {
      yard.crates[i].hop.speed = 2.6;
    },
    put(i) {
      if (p > 1.12) return;
      if (calm) {
        home = spots[i];
        hoist.place(home, 0);
        hooks.onStand(i);
        return;
      }
      hoist.hold(spots[i], height(3));
      const go = () => {
        if (gone || held) return;
        if (Math.abs(hoist.hook - spots[i]) < 0.6) hoist.let(spots[i]);
        else setTimeout(go, 60);
      };
      setTimeout(go, 500);
    },
    dispose() {
      gone = true;
      clearTimeout(first);
      cancelAnimationFrame(frame);
      removeEventListener('pointermove', point);
      removeEventListener('pointerdown', note);
      removeEventListener('pointerdown', press);
      removeEventListener('pointerup', lift);
      removeEventListener('pointercancel', lift);
      removeEventListener('touchstart', touch);
      removeEventListener('touchmove', touch);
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
