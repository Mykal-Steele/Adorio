import * as THREE from 'three';
import { type } from './fonts';
import {
  add,
  bead,
  box,
  crate,
  group,
  paint,
  panel,
  pencil,
  rect,
  rod,
  screen,
  Spring,
  Spring3,
  THICK,
} from './kit';
import type { Bench, Machine } from './machine';
import { button, hitBox } from './parts';

// The Discord bot. Every word it doesn't like gets a rule and a stamp, until somebody asks
// it whose message the rule came from.

interface Said {
  you: boolean;
  text: string;
  from?: string;
}
const words = ['lol', 'bro', 'lmao'] as const;
type Word = (typeof words)[number];

const letters: Record<Word, string> = {
  lol: 'Dear friend, I have received your message and I am pleased that it amused you.',
  bro: 'Dear Sir or Madam, I must inform you that we are not related.',
  lmao: 'To whom it may concern: kindly use complete words. Yours faithfully, ChronoChunk.',
};
const casual: Record<Word, string> = { lol: 'lol', bro: 'yo', lmao: 'lmao gg' };

export function createBot(bench: Bench): Machine {
  const { kit, sound, calm, narrow, damage, say, offer, saved, wait, shake } = bench;
  const root = new THREE.Group();
  const g = group(root, narrow ? 0 : 0.1, 0, narrow ? -0.15 : 0);

  let strict = true;
  let busy = false;
  let said: Said[] = [
    { you: false, text: 'Good evening. I have been thinking about my behaviour.' },
  ];

  // The chat
  const w = narrow ? 4.1 : 3.7;
  const h = narrow ? 2.05 : 2.35;
  const chat = group(g, narrow ? 0 : -1.65, 0, narrow ? -1.6 : -1.3);
  const lean = group(chat);
  lean.rotation.x = -0.55;
  panel(kit, lean, rect(w + 0.36, h + 0.36, 0, h / 2 + 0.18));
  for (const side of [-1, 1])
    bead(
      kit,
      lean,
      [(side * (w + 0.36)) / 2, 0, 0.03],
      [(side * (w + 0.36)) / 2, h + 0.36, 0.03],
      0.04,
    );
  bead(kit, lean, [-(w + 0.36) / 2, 0.03, 0.06], [(w + 0.36) / 2, 0.03, 0.06], 0.05);
  for (const side of [-1, 1]) {
    const leg = panel(kit, chat, [
      [0, 0],
      [1.4, 0],
      [1.15, 1.7],
    ]);
    leg.rotation.y = Math.PI / 2;
    leg.position.set(side * w * 0.36, 0, -0.02);
  }
  const face = screen(
    lean,
    w,
    h,
    (c, W, H) => {
      const size = narrow ? 47 : 50;
      const pad = 34;
      c.fillStyle = '#17120f';
      c.fillRect(0, 0, W, H);
      const wrap = (text: string, wide: number) => {
        const lines: string[] = [];
        let line = '';
        for (const word of text.split(' ')) {
          const next = line ? `${line} ${word}` : word;
          if (c.measureText(next).width > wide && line) {
            lines.push(line);
            line = word;
          } else line = next;
        }
        return [...lines, line];
      };
      let y = H - 30;
      for (const one of [...said].reverse()) {
        c.font = `500 ${size}px ${type.text}`;
        const lines = wrap(one.text, W * 0.74);
        const wide = Math.max(...lines.map((l) => c.measureText(l).width)) + pad * 1.5;
        const note = one.from ? size * 0.95 : 0;
        const tall = lines.length * size * 1.18 + pad * 0.9 + note;
        y -= tall;
        if (y < -tall) break;
        const x = one.you ? W - wide - 30 : 30;
        c.fillStyle = one.you ? '#7a2e19' : '#33271f';
        c.fillRect(x, y, wide, tall);
        c.fillStyle = '#fff4e6';
        lines.forEach((l, i) => c.fillText(l, x + pad * 0.75, y + size * 1.12 + i * size * 1.18));
        if (one.from) {
          c.fillStyle = '#ffc38f';
          c.font = `600 ${size * 0.72}px ${type.text}`;
          c.fillText(one.from, x + pad * 0.75, y + tall - pad * 0.7);
        }
        y -= 18;
      }
    },
    1024,
  );
  face.mesh.position.set(0, h / 2 + 0.18, THICK + 0.01);
  const tell = (one: Said) => {
    said = [...said.slice(-4), one];
    face.redraw();
  };

  // The stamp
  const post = group(g, narrow ? 1.0 : 2.35, 0, narrow ? 0.75 : -0.9);
  crate(kit, post, 1.9, 0.3, 1.25);
  const tower = group(post, 0, 0.3, -0.5);
  for (const side of [-1, 1]) {
    const cheek = panel(kit, tower, rect(0.42, 1.0, 0, 0.5));
    cheek.rotation.y = Math.PI / 2;
    cheek.position.x = side * 0.24 - THICK / 2;
  }
  const arm = group(tower, 0, 0.82, 0);
  add(rod(0.06, 0.7, 14), kit.black, arm).rotation.z = Math.PI / 2;
  add(box(0.2, 0.12, 1.05), kit.plain, arm, 0, 0, 0.5);
  const head = group(arm, 0, 0, 0.92);
  add(rod(0.09, 0.55, 14), kit.black, head, 0, 0.1, 0);
  add(new THREE.SphereGeometry(0.16, 18, 14), kit.black, head, 0, 0.4, 0);
  add(box(1.0, 0.26, 0.42), kit.red, head, 0, -0.24, 0);
  const swing = new Spring(-0.62, 300, 20);

  // The rules it wrote
  const rules = words.map((word, i) => {
    const at = group(g);
    let stamped = false;
    let asked = false;
    const { map, redraw } = paint(560, 300, (c, W, H) => {
      c.fillStyle = '#fbfaf6';
      c.fillRect(0, 0, W, H);
      c.textAlign = 'center';
      c.fillStyle = '#35353a';
      c.font = `${asked ? 82 : 86}px ${type.pencil}`;
      c.fillText(asked ? 'who said so?' : `never say “${word}”`, W / 2, 108);
      if (asked) {
        c.fillStyle = '#c4151c';
        c.fillText('me', W / 2, 224);
      } else if (stamped) {
        c.save();
        c.translate(W / 2, 212);
        c.rotate(-0.07 + i * 0.05);
        c.strokeStyle = c.fillStyle = '#c4151c';
        c.lineWidth = 9;
        c.strokeRect(-150, -56, 300, 100);
        c.font = `400 86px ${type.cut}`;
        c.fillText('Banned', 0, 28);
        c.restore();
      }
    });
    add(box(1.55, 0.045, 0.83), kit.plain, at);
    const top = add(
      new THREE.PlaneGeometry(1.55, 0.83),
      new THREE.MeshStandardMaterial({ map, roughness: 0.7 }),
      at,
      0,
      0.025,
      0,
    );
    top.rotation.x = -Math.PI / 2;
    top.castShadow = false;
    at.visible = false;
    const size = new Spring(0, 200, 18);
    const spring = new Spring3(new THREE.Vector3(), 130, 16);
    const turn = new Spring(0, 90, 12);
    const flip = new Spring(0, 110, 13);
    const lie: [number, number, number] = narrow
      ? [-1.15 + i * 0.12, 0.05 + i * 0.05, 0.55 + i * 0.32]
      : [2.45 + (i % 2) * 0.2, 0.05 + i * 0.05, 0.75 + i * 0.5];
    return {
      word,
      at,
      size,
      spring,
      turn,
      flip,
      lie,
      get stamped() {
        return stamped;
      },
      mark(kind: 'new' | 'stamp' | 'ask') {
        stamped = kind === 'stamp' || (kind === 'ask' && stamped);
        asked = kind === 'ask';
        redraw();
      },
    };
  });

  // Keys
  const keyX = narrow ? 1.45 : 1.33;
  const keys = words.map((word, i) => {
    const key = button(kit, g, { w: narrow ? 1.0 : 0.95, d: 0.75, label: word, size: 0.4 });
    key.group.position.set((i - 1) * keyX - (narrow ? 0 : 1.65), 0, narrow ? 2.55 : 1.45);
    return key;
  });

  const written = () => rules.filter((r) => r.stamped);
  function buttons() {
    if (strict && written().length)
      offer(...words.map((x) => `Say ${x}`), 'Ask who made these rules');
    else if (strict) offer(...words.map((x) => `Say ${x}`));
    else offer(...words.map((x) => `Say ${x}`), 'Ask it about class', 'Let it make rules again');
  }

  function speak(word: Word) {
    if (busy) return;
    const i = words.indexOf(word);
    keys[i].tap();
    sound.click();
    tell({ you: true, text: word });
    if (!strict) {
      busy = true;
      wait(() => {
        busy = false;
        tell({ you: false, text: casual[word] });
        sound.tok(0.8);
        say('No rules, so it talks normally again.');
      }, 600);
      return;
    }
    const rule = rules[i];
    damage.lol++;
    saved();
    if (rule.stamped) {
      busy = true;
      wait(() => {
        busy = false;
        tell({ you: false, text: `I refer you to rule ${written().indexOf(rule) + 1}.` });
        rule.spring.go(rule.lie[0], 0.5, rule.lie[2]);
        wait(() => rule.spring.go(...rule.lie), 180);
        sound.tok(0.8);
        say('It has a rule against that word now.');
      }, 600);
      return;
    }
    busy = true;
    say('It’s writing itself a rule.');
    rule.mark('new');
    const { x, z } = post.position;
    rule.spring.set(x, 0.42, z + 0.3);
    rule.turn.set(0);
    rule.flip.set(0);
    rule.size.set(0);
    rule.size.to = 1;
    sound.slide();
    wait(() => (swing.to = 0.2), 750);
    wait(() => {
      sound.stamp();
      shake(0.35);
      rule.mark('stamp');
    }, 860);
    wait(() => (swing.to = -0.62), 1080);
    wait(() => {
      rule.spring.go(...rule.lie);
      rule.turn.to = [0.12, -0.1, 0.05][i];
      sound.slide();
      tell({ you: false, text: letters[word] });
      say(
        written().length < 2
          ? `Now “${word}” is banned, and its answers got formal.`
          : 'Another rule it wrote for itself.',
      );
      busy = false;
      buttons();
    }, 1420);
  }

  function ask() {
    if (busy) return;
    busy = true;
    tell({ you: true, text: 'who made these rules?' });
    sound.click();
    const made = written();
    made.forEach((rule, n) => {
      wait(
        () => {
          rule.flip.to += Math.PI * 2;
          rule.spring.go(rule.lie[0], 0.9, rule.lie[2]);
          sound.slide();
          wait(() => rule.mark('ask'), 170);
          wait(() => rule.spring.go(...rule.lie), 260);
        },
        500 + n * 260,
      );
    });
    const end = 900 + made.length * 260;
    wait(() => {
      tell({ you: false, text: 'It was me. I got them from my own messages.' });
      say('The fix: a rule needs a message from a real person. These came from its own messages.');
      sound.tok(0.8);
    }, end);
    wait(() => {
      strict = false;
      made.forEach((rule) => {
        rule.spring.go(rule.lie[0] + 0.3, 0.05, rule.lie[2] + 0.5);
        rule.size.to = 0;
        rule.mark('new');
      });
      sound.slide();
      busy = false;
      say('So all of them are gone.');
      buttons();
    }, end + 2300);
  }

  function lesson() {
    if (busy) return;
    busy = true;
    tell({ you: true, text: 'how is {1…9} stored?' });
    sound.click();
    wait(() => {
      busy = false;
      tell({
        you: false,
        text: 'In blocks of 3: {1,2,3} {4,5,6} {7,8,9}',
        from: 'Lecture, 27 Aug 2026, at 1:40:40',
      });
      sound.tok(0.8);
      say('A real answer it gave, with the minute of the lecture it came from.');
    }, 800);
  }

  function again() {
    if (busy) return;
    strict = true;
    tell({ you: false, text: 'I have resumed thinking about my behaviour.' });
    say('This is the old version, from before the fix.');
    buttons();
  }

  buttons();

  return {
    group: root,
    size: narrow ? [4.9, 6.9, 1.9] : [7.7, 4.8, 2.3],
    hits: [
      ...keys.map((key, i) => ({
        mesh: key.mesh,
        name: () => `Say ${words[i]}`,
        press: () => speak(words[i]),
      })),
      {
        mesh: hitBox(1.2, 0.9, 0.7, head),
        name: () => 'Bang the stamp',
        press: () => {
          if (busy) return;
          swing.to = 0.2;
          wait(() => {
            sound.stamp();
            shake(0.35);
            swing.to = -0.62;
          }, 110);
        },
      },
      ...rules.map((rule) => ({
        mesh: hitBox(1.6, 0.3, 0.9, rule.at),
        name: () => (rule.stamped && strict && !busy ? 'Whose rule is this?' : null),
        press: () => {
          if (rule.stamped && strict) ask();
        },
      })),
    ],
    step(dt) {
      arm.rotation.x = Math.min(0.24, swing.step(dt));
      keys.forEach((key) => key.step(dt));
      for (const rule of rules) {
        const k = rule.size.step(dt);
        rule.at.visible = k > 0.02;
        rule.at.scale.setScalar(Math.max(0.01, k));
        rule.at.position.copy(rule.spring.step(dt));
        rule.at.rotation.set(calm ? 0 : rule.flip.step(dt), rule.turn.step(dt), 0);
      }
    },
    act(name) {
      if (name === 'Ask who made these rules') ask();
      else if (name === 'Ask it about class') lesson();
      else if (name === 'Let it make rules again') again();
      else speak(name.replace('Say ', '') as Word);
    },
    tell(part) {
      if (part === 0 && strict && !written().length) speak('lol');
      if (part === 1 && strict && written().length) ask();
      if (part === 2 && !strict) lesson();
    },
  };
}
