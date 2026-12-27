import * as THREE from 'three';
import {
  add,
  bead,
  box,
  Cable,
  crate,
  group,
  panel,
  pencil,
  rect,
  rod,
  Spring,
  tapeRoll,
  THICK,
} from './kit';
import type { Bench, Machine } from './machine';
import { carried, coin, hitBox, Throw } from './parts';
import { noDamage } from './rules';

// Night. A tray with whatever you broke on the way down, and the light switch.

export function createEnd(bench: Bench): Machine {
  const { kit, sound, calm, narrow, damage, lamp, say, offer, saved, mend } = bench;
  const root = new THREE.Group();
  const g = group(root, narrow ? 0 : 0.1, 0, 0);

  const tray = group(g, narrow ? 0 : -0.5, 0, narrow ? -0.9 : -0.3);
  const W = 4.3;
  const D = 2.9;
  crate(kit, tray, W, 0.4, D, { lid: false });
  const bed = panel(kit, tray, rect(W - 0.1, D - 0.1));
  bed.rotation.x = -Math.PI / 2;
  bed.position.y = 0.02;
  bed.material = new THREE.MeshStandardMaterial({ color: '#3d5157', roughness: 0.95 });
  const label = pencil(tray, 'things you broke', 0.32, { tilt: -0.01 });
  label.position.set(-W / 2 + 0.2, 0.21, D / 2 + 0.01);

  interface Piece {
    broke: () => boolean;
    thing: THREE.Group;
    at: THREE.Vector3;
    fall: Throw;
    here: boolean;
  }
  const pieces: Piece[] = [];
  const piece = (broke: () => boolean, x: number, z: number, turn: number) => {
    const thing = group(tray);
    thing.rotation.y = turn;
    thing.visible = false;
    pieces.push({
      broke,
      thing,
      at: new THREE.Vector3(x, 0.09, z),
      fall: new Throw(thing),
      here: false,
    });
    return thing;
  };

  // A length of cable with both ends cut
  const wire = piece(() => damage.cuts > 0, -1.15, -0.8, 0.25);
  const cable = new Cable(
    kit,
    wire,
    new THREE.Vector3(-0.75, 0.1, 0),
    new THREE.Vector3(0.75, 0.1, 0.1),
    1.75,
    0.1,
    new THREE.Vector3(0, 0, 0.35),
  );
  cable.cut(12, true);

  // The letter that fell
  const oh = piece(() => damage.down > 0, 0.95, -0.72, -0.4);
  const ring = add(new THREE.TorusGeometry(0.4, 0.17, 4, 26), kit.plain, oh, 0, 0.12, 0);
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(0.86, 1.12, 1);

  const money = piece(() => damage.fake > 0, 0.35, 0.35, 0);
  coin(kit, money, 0.26);
  const second = coin(kit, money, 0.26);
  second.position.set(0.3, 0.06, 0.14);
  second.rotation.set(0.22, 0, -0.1);

  const card = piece(() => damage.taps > 1, -1.3, 0.62, -0.3);
  add(
    box(1.05, 0.04, 0.66),
    new THREE.MeshStandardMaterial({ color: '#1c4f9c', roughness: 0.35 }),
    card,
  );
  add(box(1.05, 0.042, 0.16), kit.plain, card, 0, 0.002, -0.25);

  const slip = piece(() => damage.lol > 0, 1.4, 0.45, 0.35);
  add(box(1.1, 0.04, 0.6), kit.plain, slip);
  const word = pencil(slip, 'never say “lol”', 0.2, { align: 'center', tilt: 0 });
  word.rotation.x = -Math.PI / 2;
  word.position.set(0, 0.03, 0.02);

  const pile = piece(() => damage.awake >= 1, -0.25, -0.62, 0);
  for (let i = 0; i < 5; i++)
    coin(kit, pile, 0.2).position.set((i % 2) * 0.03, i * 0.055, (i % 3) * 0.02);

  const result = piece(() => damage.fair > 0, 0.55, 0.95, 0.12);
  panel(kit, result, rect(1.15, 0.6)).rotation.x = -Math.PI / 2;
  const win = pencil(result, 'I win!', 0.34, { align: 'center', tilt: 0 });
  win.rotation.x = -Math.PI / 2;
  win.position.set(0, THICK + 0.01, 0.04);

  const nothing = pencil(tray, 'nothing yet', 0.4, {
    align: 'center',
    colour: '#d5dcdc',
    tilt: -0.06,
  });
  nothing.rotation.x = -Math.PI / 2;
  nothing.position.set(0, 0.1, 0);

  // The light switch
  const box2 = group(g, narrow ? 1.25 : 2.75, 0, narrow ? 1.75 : 0.75);
  crate(kit, box2, 1.3, 0.35, 1.15);
  pencil(box2, 'light', 0.28).position.set(-0.5, 0.17, 0.58);
  const rocker = group(box2, 0, 0.35 + THICK, 0);
  add(box(0.5, 0.1, 0.78), kit.black, rocker, 0, 0.03, 0);
  const flip = group(rocker, 0, 0.1, 0);
  add(box(0.4, 0.13, 0.66), kit.orange, flip);
  const tip = new Spring(0.22, 420, 20);
  // And the tape, for next time
  const roll = group(g, narrow ? -1.2 : 2.6, 0, narrow ? 1.8 : -1.05);
  tapeRoll(kit, roll, 0.46);
  bead(kit, tray, [-W / 2, 0.02, D / 2], [W / 2, 0.02, D / 2], 0.04);
  add(
    rod(0.05, 1.3, 6),
    kit.red,
    g,
    narrow ? -0.05 : 2.75,
    0.06,
    narrow ? 1.95 : 1.85,
  ).rotation.set(Math.PI / 2, 0, 1.2);

  const anything = () => pieces.some((p) => p.broke());
  function buttons() {
    offer(
      lamp.on ? 'Turn off the light' : 'Turn it back on',
      ...(anything() ? ['Fix everything'] : []),
    );
  }
  function light() {
    lamp.on = !lamp.on;
    tip.to = lamp.on ? 0.22 : -0.22;
    sound.relay();
    say(lamp.on ? '' : 'Good night.');
    buttons();
  }
  function fix() {
    if (!anything()) return;
    Object.assign(damage, noDamage(), { mended: true });
    mend();
    sound.tape();
    saved();
    say('Good as new. Nobody has to know.');
    buttons();
  }
  buttons();
  let before = '';

  return {
    group: root,
    size: narrow ? [4.6, 5.4, 1] : [7, 4, 0.9],
    hits: [
      {
        mesh: hitBox(1.4, 0.9, 1.3, box2, 0, 0.4, 0),
        name: () => (lamp.on ? 'Turn off the light' : 'Turn it back on'),
        press: light,
      },
      {
        mesh: hitBox(1.1, 0.5, 1.1, roll, 0, 0.2, 0),
        name: () => (anything() ? 'Fix everything' : 'Nothing to fix'),
        press: fix,
      },
      ...pieces.map((p) => ({
        mesh: hitBox(0.9, 0.35, 0.7, p.thing, 0, 0.1, 0),
        name: () => (p.here ? 'Pick it up' : null),
        touch: 'any' as const,
        drag(at: THREE.Vector3) {
          if (p.here && !p.fall.flying) p.thing.position.set(...carried(tray, at, 0.6));
        },
        // Anywhere in the tray is fine. Next to it isn't, it belongs in there.
        drop() {
          const { x, z } = p.thing.position;
          if (Math.abs(x) < W / 2 - 0.4 && Math.abs(z) < D / 2 - 0.3) p.at.set(x, 0.09, z);
          p.fall.go(p.at, 0.3, 0.25, () => sound.tok(0.7));
        },
        press: () => {
          if (p.here && !p.fall.flying) p.fall.go(p.at, 0.5, 0.35, () => sound.tok(0.7));
        },
      })),
    ],
    step(dt) {
      flip.rotation.x = tip.step(dt);
      let late = 0;
      for (const p of pieces) {
        const broke = p.broke();
        if (broke && !p.here) {
          p.here = p.thing.visible = true;
          p.thing.position.copy(p.at).setY(3 + late++ * 0.9);
          p.fall.go(p.at, 0, calm ? 0.01 : 0.45 + late * 0.12, () => sound.tok(0.6));
        } else if (!broke && p.here) p.here = p.thing.visible = false;
        p.fall.step(dt);
      }
      const now = String(anything());
      if (now !== before) {
        before = now;
        nothing.visible = now === 'false';
        buttons();
      }
    },
    act(name) {
      if (name === 'Fix everything') fix();
      else light();
    },
  };
}
