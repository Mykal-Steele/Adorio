import * as THREE from 'three';
import { type } from '../fonts';
import { add, bar, box, ease, group, Pile, rod, screen, Spring, std } from '../kit';
import type { MakeRoom } from './room';

// A server asleep in a hammock. It gets up when somebody needs it.
export const createServer: MakeRoom = (to, { kit, calm, after, say, offer, beep }) => {
  const still = new Pile();
  // A stool with the clock that sends it back to bed
  still.put(kit.wood, rod(0.24, 0.05, 24), 1.02, 0.56, 0.62);
  for (const a of [0.5, 2.6, 4.7])
    still.put(
      kit.wood,
      bar(
        [1.02 + Math.cos(a) * 0.14, 0.55, 0.62 + Math.sin(a) * 0.14],
        [1.02 + Math.cos(a) * 0.23, 0, 0.62 + Math.sin(a) * 0.23],
        0.022,
      ),
    );
  // Slippers
  for (const x of [-0.62, -0.42]) {
    const sole = new THREE.CapsuleGeometry(0.065, 0.15, 4, 12);
    sole.scale(1, 1, 0.42);
    sole.rotateX(Math.PI / 2);
    still.put(kit.red, sole, x, 0.04, 0.82);
  }
  still.done(to);

  // The hammock, tied to both walls
  const cloth = new THREE.PlaneGeometry(2, 0.86, 36, 6);
  const place = cloth.attributes.position as THREE.BufferAttribute;
  const flat = place.clone();
  const weave = new THREE.Mesh(
    cloth,
    std({ color: '#f6b91d', roughness: 0.9, side: THREE.DoubleSide }),
  );
  weave.castShadow = weave.receiveShadow = true;
  const bed = group(to, 0, 1.08, -0.25);
  bed.add(weave);
  for (const s of [-1, 1])
    for (const z of [-0.3, 0, 0.3])
      add(bar([s * 1, 0.3, z], [s * 1.44, 0.62, 0], 0.012, 6), kit.cream, bed);
  const sag = new Spring(1, 60, 7);
  const shape = (deep: number) => {
    for (let i = 0; i < flat.count; i++) {
      const x = flat.getX(i);
      const z = flat.getY(i);
      const long = 1 - x * x;
      place.setXYZ(i, x, 0.3 - long * (0.16 + 0.3 * deep) + z * z * 0.55 * long, z);
    }
    place.needsUpdate = true;
    cloth.computeVertexNormals();
  };
  shape(1);

  // The server: a grey tower with a screen for a face
  const body = group(to);
  const tower = new Pile();
  tower.put(std({ color: '#e9ebee', roughness: 0.5 }), box(0.56, 1.1, 0.5), 0, 0.6, 0);
  tower.put(kit.dark, box(0.46, 0.34, 0.03), 0, 0.92, 0.25);
  for (let i = 0; i < 4; i++) tower.put(kit.dark, box(0.4, 0.028, 0.02), 0, 0.6 - i * 0.07, 0.25);
  for (const x of [-0.2, 0.2])
    for (const z of [-0.18, 0.18]) tower.put(kit.dark, rod(0.045, 0.06, 12), x, 0.03, z);
  tower.done(body);
  let awake = false;
  let line = '';
  const face = screen(
    body,
    0.42,
    0.3,
    (g, w, h) => {
      g.fillStyle = awake ? '#0f3b2a' : '#1b2027';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = g.fillStyle = awake ? '#7df0b4' : '#8fa0b5';
      g.lineWidth = 14;
      g.lineCap = 'round';
      if (line) {
        g.textAlign = 'center';
        g.font = `600 ${h * 0.3}px ${type.text}`;
        g.fillText(line, w / 2, h * 0.6);
        return;
      }
      for (const x of [0.3, 0.7]) {
        g.beginPath();
        if (awake) {
          g.arc(w * x, h * 0.46, h * 0.1, 0, 7);
          g.fill();
        } else {
          g.arc(w * x, h * 0.4, h * 0.13, 0.35, Math.PI - 0.35);
          g.stroke();
        }
      }
      if (!awake) {
        g.beginPath();
        g.arc(w / 2, h * 0.76, h * 0.05, 0, 7);
        g.fill();
      }
    },
    320,
  );
  face.mesh.position.set(0, 0.92, 0.268);
  // A sleeping cap, because of course
  const cap = group(body, 0, 1.15, 0);
  const cone = add(new THREE.ConeGeometry(0.25, 0.46, 24), kit.red, cap, 0, 0.23, 0);
  cone.scale.z = 0.9;
  add(new THREE.TorusGeometry(0.245, 0.045, 10, 28), kit.white, cap).rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(0.07, 14, 12), kit.white, cap, 0, 0.47, 0);

  // What it costs, on the wall
  let cost = 6;
  const meter = group(to, -0.86, 1.86, -1.2);
  add(rod(0.36, 0.09, 40).rotateX(Math.PI / 2), kit.dark, meter);
  const dial = screen(
    meter,
    0.62,
    0.62,
    (g, w, h) => {
      g.fillStyle = '#1b2027';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.arc(w / 2, h / 2, w * 0.5, 0, 7);
      g.fill();
      g.lineWidth = w * 0.05;
      for (const [a, b, c] of [
        [0.8, 1.3, '#1f9d63'],
        [1.34, 1.72, '#f6b91d'],
        [1.76, 2.2, '#e2371f'],
      ] as const) {
        g.strokeStyle = c;
        g.beginPath();
        g.arc(w / 2, h / 2, w * 0.4, a * Math.PI, b * Math.PI);
        g.stroke();
      }
      const angle = (0.8 + (cost / 66) * 1.4) * Math.PI;
      g.strokeStyle = '#1b2027';
      g.lineWidth = w * 0.03;
      g.beginPath();
      g.moveTo(w / 2, h / 2);
      g.lineTo(w / 2 + Math.cos(angle) * w * 0.32, h / 2 + Math.sin(angle) * w * 0.32);
      g.stroke();
      g.fillStyle = '#1b2027';
      g.textAlign = 'center';
      g.font = `700 ${h * 0.2}px ${type.paint}`;
      g.fillText(`$${Math.round(cost)}`, w / 2, h * 0.78);
      g.font = `600 ${h * 0.075}px ${type.text}`;
      g.fillText('a month', w / 2, h * 0.88);
    },
    256,
    true,
  );
  dial.mesh.position.z = 0.05;

  // The clock on the stool
  let left = '30 min';
  const clock = group(to, 1.02, 0.585, 0.62);
  add(box(0.42, 0.24, 0.16), kit.cream, clock, 0, 0.12, 0);
  const time = screen(
    clock,
    0.36,
    0.17,
    (g, w, h) => {
      g.fillStyle = '#1b2027';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffd36b';
      g.textAlign = 'center';
      g.font = `700 ${h * 0.62}px ${type.paint}`;
      g.fillText(left, w / 2, h * 0.72);
    },
    192,
  );
  time.mesh.position.set(0, 0.12, 0.082);
  const show = (text: string) => {
    left = text;
    time.redraw();
  };

  const up = new Spring(0, 34, 8);
  const lying = new THREE.Vector3(0.52, 1.2, -0.22);
  const standing = new THREE.Vector3(0.12, 0, 0.35);
  let busy = false;

  return {
    hits: [body, clock, meter, bed],
    wall: { x: 0.85, y: 1.87, wide: 0.8 },
    act() {
      if (busy) return;
      busy = true;
      beep('wake');
      say('Someone opened a problem. 24 seconds, a bit faster in here.');
      for (let i = 0; i <= 8; i++) after(i * 0.16, () => show(`${24 - i * 3} s`));
      after(1.35, () => {
        awake = true;
        line = '';
        face.redraw();
        up.to = 1;
        sag.to = 0;
        if (calm) up.set(1);
        show('30 min');
      });
      after(2.7, () => {
        line = 'Passed';
        face.redraw();
        beep('ok');
        say('Checked, right away. Left on all month, the needle ends up at $60.');
        cost = 60;
        dial.redraw();
      });
      after(5.4, () => {
        line = '';
        awake = false;
        face.redraw();
        up.to = 0;
        sag.to = 1;
        cost = 6;
        dial.redraw();
        say('30 minutes without a run, and it’s off again.');
      });
      after(7, () => {
        busy = false;
        offer('Wake it up again');
      });
    },
    step(dt, now) {
      const t = up.step(dt);
      const s = ease(t);
      const rock = calm ? 0 : Math.sin(now * 0.9) * 0.05 * (1 - s);
      body.position.lerpVectors(lying, standing, t);
      body.position.y += Math.sin(s * Math.PI) * 0.35;
      body.position.z += rock;
      body.rotation.set(-0.5 * (1 - s) + rock, 0, (Math.PI / 2) * (1 - t) * 0.96);
      cap.rotation.z = (1 - s) * -0.25;
      bed.rotation.x = rock;
      const before = sag.value;
      sag.step(dt);
      if (Math.abs(before - sag.value) > 0.0004) shape(sag.value);
      if (!awake && !calm) cap.scale.y = 1 + Math.sin(now * 1.7) * 0.03;
    },
  };
};
