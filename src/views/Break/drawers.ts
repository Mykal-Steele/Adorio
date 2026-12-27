import * as THREE from 'three';
import { add, bead, box, crate, group, paint, panel, pencil, rect, Spring, THICK } from './kit';
import type { Bench, Machine } from './machine';
import { drawers, skillNames } from './stops';

// A cabinet with a drawer for everything he works with. A few are still empty.

export function createDrawers(bench: Bench): Machine {
  const { kit, sound, narrow, say } = bench;
  const g = new THREE.Group();
  const cols = narrow ? 4 : 5;
  const rows = Math.ceil((skillNames.length + 1) / cols);
  const w = narrow ? 1.12 : 1.1;
  const h = narrow ? 0.5 : 0.56;
  const W = cols * w + 0.16;
  const H = rows * h + 0.16;
  const D = 1.5;
  const at = group(g, 0, 0, -0.5);
  crate(kit, at, W, H, D, { open: true });
  // The shelves in between, seen from the front as thin edges
  for (let r = 1; r < rows; r++)
    add(box(W - 0.14, 0.035, 0.06), kit.plain, at, 0, 0.08 + r * h, D / 2 - 0.05);
  for (let c = 1; c < cols; c++)
    add(box(0.035, H - 0.14, 0.06), kit.plain, at, -W / 2 + 0.08 + c * w, H / 2, D / 2 - 0.05);
  const dark = add(
    new THREE.PlaneGeometry(W - 0.14, H - 0.14),
    new THREE.MeshStandardMaterial({ color: '#4c423c', roughness: 1 }),
    at,
    0,
    H / 2,
    D / 2 - 0.12,
  );
  dark.castShadow = false;
  bead(kit, at, [-W / 2, 0.02, D / 2], [W / 2, 0.02, D / 2], 0.045);

  const scribble = paint(256, 150, (c, W2) => {
    c.strokeStyle = '#4c4c55';
    c.lineWidth = 5;
    for (let row = 0; row < 5; row++) {
      c.beginPath();
      for (let x = 8; x < W2 - (row === 4 ? 110 : 12); x += 5)
        c.lineTo(x, 18 + row * 28 + Math.sin(x * 0.45 + row) * 5 * Math.sin(x * 0.09 + row * 2));
      c.stroke();
    }
  });
  const writing = new THREE.MeshStandardMaterial({
    map: scribble.map,
    transparent: true,
    depthWrite: false,
  });
  const groups = drawers.flatMap((d, i) => d.skills.map(() => i));
  const inks = ['#2456b8', '#2f7d45', '#8a3b52', '#55555c'];
  const slots = Array.from({ length: cols * rows }, (_, i) => {
    const name = skillNames[i] ?? null;
    const x = -W / 2 + 0.08 + (i % cols) * w + w / 2;
    const y = 0.08 + (rows - 1 - Math.floor(i / cols)) * h;
    const hold = group(at, x, y, D / 2 - 0.02);
    // A tray, open at the top
    panel(kit, hold, rect(w - 0.07, h - 0.07, 0, h / 2)).position.z = -THICK / 2;
    const floor = add(box(w - 0.16, 0.03, 1.1), kit.plain, hold, 0, 0.06, -0.58);
    floor.castShadow = false;
    for (const s of [-1, 1])
      add(box(0.03, h - 0.16, 1.1), kit.plain, hold, s * (w / 2 - 0.08), h / 2 - 0.02, -0.58);
    const tab = add(box(0.24, 0.07, 0.13), kit.orange, hold, 0, h * 0.26, 0.09);
    if (name) {
      const words = pencil(
        hold,
        name,
        name.length > 15 ? 0.135 : name.length > 13 ? 0.165 : name.length > 9 ? 0.2 : 0.24,
        {
          align: 'center',
          colour: inks[groups[i]] ?? inks[3],
          tilt: 0,
        },
      );
      words.position.set(0, h * 0.62, THICK / 2 + 0.006);
    }
    // What's in it: his note, standing up when the drawer's open
    const note = group(hold, 0, 0.08, -0.42);
    if (name) {
      const paper = panel(kit, note, rect(w - 0.24, 0.62, 0, 0.31));
      paper.material = kit.plain;
      const lines = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.34, 0.5), writing);
      lines.position.set(0, 0.33, THICK + 0.008);
      note.add(lines);
    }
    note.rotation.x = -0.35;
    return { name, hold, tab, out: new Spring(0, 120, 13), note, z: D / 2 - 0.02 };
  });

  let open = -1;
  function pull(i: number) {
    const slot = slots[i];
    if (open >= 0 && open !== i) slots[open].out.to = 0;
    if (!slot.name) {
      slot.out.speed = 4;
      sound.tok(0.7);
      say('empty');
      open = -1;
      return;
    }
    open = i;
    slot.out.to = 1;
    sound.slide();
    say(slot.name);
  }

  // Pulled by hand: how far it was out, and where the hand took it
  let grip: { out: number; z: number } | null = null;

  return {
    group: g,
    size: narrow ? [W + 0.2, D + 1.2, H] : [W + 0.3, D + 1.3, H],
    hits: slots.map((slot, i) => {
      const mesh = new THREE.Mesh(box(w, h, 0.3));
      mesh.visible = false;
      mesh.position.set(0, h / 2, 0.02);
      slot.hold.add(mesh);
      return {
        mesh,
        name: () => (slot.name ? `Open ${slot.name}` : 'Nothing in it yet'),
        quiet: true,
        press: () => pull(i),
        drag(at) {
          const { z } = g.worldToLocal(at);
          grip ??= { out: slot.out.value, z };
          const most = slot.name ? 1 : 0.25;
          slot.out.to = Math.min(most, Math.max(0, grip.out + (z - grip.z) / 0.86));
        },
        drop() {
          const far = slot.out.to;
          grip = null;
          if (far > (i === open ? 0.7 : 0.25)) pull(i);
          else {
            slot.out.to = 0;
            if (i === open) open = -1;
          }
        },
        hover: (on: boolean) => {
          if (i !== open) slot.out.to = on ? 0.09 : 0;
        },
      };
    }),
    step(dt) {
      for (const slot of slots) {
        const out = Math.max(-0.02, slot.out.step(dt));
        slot.hold.position.z = slot.z + out * 0.86;
        slot.note.visible = out > 0.25;
        slot.note.scale.y = Math.min(1, Math.max(0.01, (out - 0.25) * 1.5));
      }
    },
    act(name) {
      const i = skillNames.indexOf(name);
      if (i >= 0) pull(i);
    },
  };
}
