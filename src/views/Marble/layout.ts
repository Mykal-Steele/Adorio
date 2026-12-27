import { crates, hosts, skills } from './names';
import { arc, line, Piece, toss, turn, type Options } from './track';

// Where everything hangs on the wall, in centimetres. x goes to the right, y is up and starts
// at the top of the page.

export const R = 0.9;
type P = [number, number];

export interface Size {
  wide: number;
  phone: boolean;
  // The height of each stop's words. On a phone they go under the wood, on a laptop beside it.
  gaps: number[];
}
export interface Bowl {
  letter: string;
  x: number;
  y: number;
  // Outside and inside of the ring
  big: number;
  hole: number;
}
export interface Letter {
  letter: string;
  x: number;
  y: number;
  // Half the height of a small letter
  half: number;
  stroke: number;
}
export interface Stop {
  id: string;
  top: number;
  high: number;
  x: number;
  wide: number;
  // Turns a spot in the stop's own measure into centimetres on the wall
  spot(u: number, w: number): P;
  flip: boolean;
}

export const stopIds = [
  'top',
  'check-in-box',
  'city-wallet',
  'coding-challenges',
  'class-bot',
  'chess-engine',
  'homes',
  'skills',
  'more',
  'work',
  'certificates',
  'contact',
];

export function layout({ wide, phone, gaps }: Size) {
  const pieces: Record<string, Piece> = {};
  const stops: Stop[] = [];
  const letters: Letter[] = [];
  const bowls: Bowl[] = [];
  const put = (name: string, kind: Piece['kind'], points: Piece['points'], o: Options) =>
    (pieces[name] = new Piece(name, kind, points, o));
  const tall = phone ? 1.1 : 1.35;

  // His name. Each round letter is a bowl that a marble can rock in.
  const size = phone ? 0.655 : 1;
  const rows = phone ? ['Oakar', 'Oo'] : ['Oakar Oo'];
  const stroke = 2.3 * size;
  const small = 4.7 * size;
  const capital = 7 * size;
  let y = phone ? -7.5 : -8.4;
  let last: P = [0, 0];
  rows.forEach((row, r) => {
    const width = { O: capital * 2, a: small * 2 + 0.3, k: 7.6 * size, r: 5 * size, o: small * 2 };
    const space = 1.25 * size;
    const list = [...row];
    const total = list.reduce(
      (sum, c) => sum + (c === ' ' ? 4 * size : (width[c as 'O'] ?? 0) + space),
      -space,
    );
    let x = (wide - total) / 2;
    const slope = 0.045;
    const right = r % 2 === 0;
    const feedY = (at: number) => y - (right ? at + 2 : wide + 2 - at) * slope;
    const base = Math.min(feedY(0), feedY(wide)) - 2.2 - capital * 2;
    const mine: Bowl[] = [];
    for (const c of list) {
      if (c === ' ') {
        x += 4 * size;
        continue;
      }
      const w = width[c as 'O'];
      const big = c === 'O' ? capital : small;
      if ('Oao'.includes(c))
        mine.push({ letter: c, x: x + big, y: base + big, big, hole: big - stroke });
      letters.push({ letter: c, x, y: base, half: small, stroke });
      x += w + space;
    }
    if (!right) mine.reverse();
    bowls.push(...mine);
    // The rail above it, with a hole over each bowl
    const n = mine.length;
    const way = right ? 1 : -1;
    const inside = (b: Bowl) => b.hole - R;
    const holes = mine.map((b) => b.x - way * inside(b) * 0.8);
    const start: P = r ? last : [-2, feedY(-2)];
    const spots: P[] = [start, ...holes.map((h): P => [h, feedY(h)])];
    const floor = base - 2.4;
    const gather = (at: number) => floor - (right ? at : wide - at) * slope;
    mine.forEach((b, i) => {
      put(`name ${r} rail ${i}`, 'roll', line(spots[i], spots[i + 1]), {
        leads: [`name ${r} in ${i}`, ...(i < n - 1 ? [`name ${r} rail ${i + 1}`] : [])],
      });
      const rp = inside(b);
      const from = right ? Math.PI + 0.6435 : -0.6435;
      const land: P = [b.x + Math.cos(from) * rp, b.y + Math.sin(from) * rp];
      put(`name ${r} in ${i}`, 'fall', line(spots[i + 1], land), {
        leads: [`name ${r} bowl ${i}`],
      });
      // A little up the near side, all the way up the far side
      const a = right ? Math.PI - 0.5 : 0.5;
      const z = right ? Math.PI * 2 + 0.9 : -Math.PI - 0.9;
      const long = Math.abs(z - a) * rp;
      put(`name ${r} bowl ${i}`, 'swing', arc([b.x, b.y], rp, a, z), {
        leads: [`name ${r} out ${i}`],
        from: Math.abs(from - a) * rp,
        off: long * (Math.abs((right ? Math.PI * 1.5 : -Math.PI / 2) - a) / Math.abs(z - a)),
      });
      put(`name ${r} out ${i}`, 'fall', line([b.x, b.y - rp], [b.x, gather(b.x)]), {
        leads: [`name ${r} floor ${i}`],
      });
      const next: P =
        i < n - 1
          ? [mine[i + 1].x, gather(mine[i + 1].x)]
          : [right ? wide - (phone ? 3 : 6) : 3, gather(right ? wide - (phone ? 3 : 6) : 3)];
      put(`name ${r} floor ${i}`, 'roll', line([b.x, gather(b.x)], next), {
        leads: [
          i < n - 1 ? `name ${r} floor ${i + 1}` : r < rows.length - 1 ? `name turn` : 'tube 1',
        ],
      });
      last = next;
    });
    if (r < rows.length - 1) {
      y = last[1] - 3.4;
      const to: P = [last[0] - 1, feedYNext(y)];
      put('name turn', 'fall', turn(last, to, 1.6), { leads: [`name ${r + 1} rail 0`] });
      last = to;
    }
  });
  function feedYNext(from: number) {
    return from;
  }
  const nameEnd = last[1];
  const viewport = phone ? 0 : 53;
  let top = Math.min(-viewport, nameEnd - 3 - (phone ? (gaps[0] ?? 0) : 0));
  stops.push({
    id: 'top',
    top: 0,
    high: -top,
    x: 0,
    wide,
    spot: (u, w) => [u * wide, -w],
    flip: false,
  });

  // Everything after the name. A stop is drawn as if the marble comes in on the left, and
  // turned round when it doesn't.
  const x0 = phone ? 2 : wide * 0.425;
  const w0 = phone ? wide - 4 : wide * 0.52;
  let from = last;
  let k = 0;
  const stop = (
    high: number,
    entry: string,
    build: (S: Stop['spot'], lead: string, out: number) => P,
  ) => {
    k++;
    const flip = from[0] > x0 + w0 / 2;
    const here = top;
    const words = gaps[k] ?? 0;
    const tallest = phone ? high * tall + words : Math.max(high * tall, words);
    const spot = (u: number, w: number): P => [
      flip ? x0 + (1 - u) * w0 : x0 + u * w0,
      here - w * tall,
    ];
    // The tube that brings them here
    const to = spot(0.02, 0);
    const drop = from[1] - to[1];
    put(
      `tube ${k}`,
      'roll',
      Math.abs(from[0] - to[0]) < 0.4 || drop < 5
        ? line(from, to)
        : [
            ...turn(from, [to[0], from[1] - Math.min(9, drop * 0.7)], 0),
            ...line([to[0], from[1] - Math.min(9, drop * 0.7)], to).slice(1),
          ],
      { leads: [entry], drag: 9, tube: true },
    );
    from = build(spot, `tube ${k + 1}`, flip ? -1 : 1);
    stops.push({
      id: stopIds[k],
      top: -here,
      high: tallest,
      x: x0,
      wide: w0,
      spot,
      flip,
    });
    top = here - tallest;
  };
  const H = 38;

  stop(H, 'checkin ramp', (S, lead, out) => {
    put('checkin ramp', 'roll', line(S(0.02, 0), S(0.55, 4.4)), {
      leads: ['checkin in', 'checkin out'],
    });
    put('checkin in', 'roll', line(S(0.55, 4.4), S(0.95, 7.4)), { leads: ['checkin round'] });
    put('checkin round', 'fall', turn(S(0.95, 7.4), S(0.93, 14.5), 2 * out), {
      leads: ['checkin back'],
    });
    put('checkin back', 'roll', line(S(0.93, 14.5), S(0.36, 19)), { leads: ['checkin join'] });
    put('checkin out', 'fall', turn(S(0.55, 4.4), S(0.52, 11.2), 0.6 * out), {
      leads: ['checkin side'],
    });
    put('checkin side', 'roll', line(S(0.52, 11.2), S(0.06, 15)), { leads: ['checkin sink'] });
    put('checkin sink', 'fall', turn(S(0.06, 15), S(0.07, 23.6), -1.4 * out), {
      leads: ['checkin low'],
    });
    put('checkin low', 'roll', line(S(0.07, 23.6), S(0.33, 25.6)), { leads: ['checkin end'] });
    put('checkin join', 'fall', toss(S(0.36, 19), S(0.33, 25.6)), { leads: ['checkin end'] });
    put('checkin end', 'roll', line(S(0.33, 25.6), S(0.96, 30.4)), { leads: [lead] });
    return S(0.96, 30.4);
  });

  stop(H, 'wallet left', (S, lead, out) => {
    const mid = 0.46;
    const [cx, cy] = S(mid, 10.6);
    const r = 4.6;
    const cup = S(mid, 0)[0];
    const edge = (side: number): P => [cup + side * out * 1.9, cy + r + 0.3];
    put('wallet left', 'roll', line(S(0.02, 0), edge(-1)), { leads: ['wallet hop left'] });
    put('wallet right', 'roll', line(S(0.98, 0), edge(1)), { leads: ['wallet hop right'] });
    put('wallet hop left', 'fall', toss(edge(-1), [cx, cy + r - 0.6]), { leads: ['wallet wheel'] });
    put('wallet hop right', 'fall', toss(edge(1), [cx, cy + r - 0.6]), { leads: ['wallet wheel'] });
    put('wallet wheel', 'carry', arc([cx, cy], r - 0.6, Math.PI / 2, Math.PI / 2 - out * Math.PI), {
      leads: ['wallet drop'],
      speed: 11,
    });
    const low = cy - r + 0.6;
    const catcher: P = [cx - out * 0.8, low - 4];
    put('wallet drop', 'fall', toss([cx, low], catcher), { leads: ['wallet back'] });
    const far = S(0.07, 0)[0];
    const back: P = [far, catcher[1] - 2.8];
    put('wallet back', 'roll', line(catcher, back), { leads: ['wallet round'] });
    const next: P = [S(0.09, 0)[0], back[1] - 5.4];
    put('wallet round', 'fall', turn(back, next, -1.8 * out), { leads: ['wallet end'] });
    const end = S(0.96, 33);
    put('wallet end', 'roll', line(next, end), { leads: [lead] });
    return end;
  });

  stop(H, 'runner in', (S, lead, out) => {
    put('runner in', 'roll', line(S(0.02, 0), S(0.1, 1)), { leads: ['runner tube'] });
    put(
      'runner tube',
      'roll',
      [...turn(S(0.1, 1), S(0.13, 6), 0), ...line(S(0.13, 6), S(0.13, 27)).slice(1)],
      { leads: ['runner wait'], drag: 9, tube: true },
    );
    put('runner wait', 'roll', line(S(0.13, 27), S(0.27, 29)), { leads: ['runner lift'] });
    put('runner lift', 'carry', line(S(0.27, 29), S(0.27, 3)), {
      leads: ['runner top'],
      speed: 17,
    });
    put('runner top', 'roll', line(S(0.27, 3), S(0.93, 8)), { leads: ['runner round'] });
    put('runner round', 'fall', turn(S(0.93, 8), S(0.91, 14.6), 1.8 * out), {
      leads: ['runner back'],
    });
    put('runner back', 'roll', line(S(0.91, 14.6), S(0.44, 18.6)), { leads: ['runner turn'] });
    put('runner turn', 'fall', turn(S(0.44, 18.6), S(0.46, 25.6), -1.8 * out), {
      leads: ['runner end'],
    });
    put('runner end', 'roll', line(S(0.46, 25.6), S(0.96, 30)), { leads: [lead] });
    return S(0.96, 30);
  });

  stop(H, 'bot in', (S, lead) => {
    const at = (r: number, c: number) => S(0.5 + (c - r / 2) * 0.3, 7 + r * 6.4);
    // They bounce off the top of each peg
    const peg = (r: number, c: number): P => {
      const [x, h] = at(r, c);
      return [x, h + (r === 2 ? 2.6 : 1.1) + R];
    };
    put('bot in', 'roll', line(S(0.02, 0), S(0.4, 3)), { leads: ['bot hop'] });
    put('bot hop', 'fall', toss(S(0.4, 3), peg(0, 0)), { leads: ['peg 0 0 0', 'peg 0 0 1'] });
    const floor = (u: number) => S(u, 29 + u * 4);
    const us = [0.08, 0.35, 0.65, 0.92];
    for (let r = 0; r < 3; r++)
      for (let c = 0; c <= r; c++)
        for (const d of [0, 1]) {
          const name = `peg ${r} ${c} ${d}`;
          if (r < 2)
            put(name, 'fall', toss(peg(r, c), peg(r + 1, c + d)), {
              leads: [`peg ${r + 1} ${c + d} 0`, `peg ${r + 1} ${c + d} 1`],
              drag: 1,
            });
          else
            put(name, 'fall', toss(peg(r, c), floor(us[c + d])), {
              leads: [c + d < 3 ? `bot floor ${c + d}` : 'bot end'],
              drag: 1,
            });
        }
    for (let i = 0; i < 3; i++)
      put(`bot floor ${i}`, 'roll', line(floor(us[i]), floor(us[i + 1])), {
        leads: [i < 2 ? `bot floor ${i + 1}` : 'bot end'],
      });
    put('bot end', 'roll', line(floor(0.92), floor(0.98)), { leads: [lead] });
    return floor(0.98);
  });

  stop(H, 'chess start', (S, lead, out) => {
    put('chess start', 'roll', line(S(0.02, 0), S(0.1, 0.8)), {
      leads: ['chess fast', 'chess slow 0'],
    });
    put(
      'chess fast',
      'roll',
      [...turn(S(0.1, 0.8), S(0.14, 5), 0), ...line(S(0.14, 5), S(0.14, 30.6)).slice(1)],
      { leads: ['chess end'], drag: 7, tube: true },
    );
    const rows = 5;
    const step = 5.6;
    for (let i = 0; i < rows; i++) {
      const [a, b] = i % 2 ? [0.94, 0.27] : [0.27, 0.94];
      const h = 2 + i * step;
      if (!i)
        put('chess slow 0', 'roll', line(S(0.1, 0.8), S(b, h + 2.2)), { leads: ['chess turn 0'] });
      else
        put(`chess slow ${i}`, 'roll', line(S(a, h), S(b, h + 2.2)), {
          leads: [i < rows - 1 ? `chess turn ${i}` : 'chess last'],
        });
      if (i < rows - 1)
        put(
          `chess turn ${i}`,
          'fall',
          turn(S(b, h + 2.2), S(b, h + step), (i % 2 ? -1.7 : 1.7) * out),
          {
            leads: [`chess slow ${i + 1}`],
          },
        );
    }
    const b = 0.94;
    const h = 2 + (rows - 1) * step + 2.2;
    put('chess last', 'fall', turn(S(b, h), S(0.9, 33.4), 1.7 * out), { leads: ['chess out'] });
    put('chess end', 'roll', line(S(0.14, 30.6), S(0.9, 33.4)), { leads: ['chess out'] });
    put('chess out', 'roll', line(S(0.9, 33.4), S(0.97, 33.8)), { leads: [lead] });
    return S(0.97, 33.8);
  });

  stop(H, 'site in', (S, lead) => {
    const lane = (i: number) => 0.1 + i * 0.2;
    const floor = (u: number) => S(u, 28 + u * 4.4);
    put('site in', 'roll', line(S(0.02, 0), S(0.5, 3.8)), {
      leads: hosts.map((_, i) => `site arm ${i}`),
    });
    hosts.forEach((_, i) => {
      put(`site arm ${i}`, 'roll', line(S(0.5, 3.8), S(lane(i), 12)), {
        leads: [`site lane ${i}`],
      });
      put(`site lane ${i}`, 'roll', line(S(lane(i), 12), floor(lane(i))), {
        leads: [`site floor ${i}`],
        drag: 9,
        tube: true,
      });
      put(`site floor ${i}`, 'roll', line(floor(lane(i)), floor(i < 4 ? lane(i + 1) : 0.97)), {
        leads: [i < 4 ? `site floor ${i + 1}` : lead],
      });
    });
    return floor(0.97);
  });

  // One wooden key for each skill, and the marble steps from one to the next
  const keys: { name: string; at: P; group: number }[] = [];
  stop(H + 2, 'skill in', (S, lead, out) => {
    const lines = [
      skills.filter((s) => s.group === 0 || s.group === 2),
      skills.filter((s) => s.group === 1),
      skills.filter((s) => s.group === 3),
    ];
    lines.forEach((row, r) => {
      const n = row.length;
      row.forEach((skill, i) => {
        const t = 0.07 + (0.86 * i) / (n - 1);
        keys.push({
          name: skill.name,
          group: skill.group,
          at: S(r % 2 ? 1 - t : t, 2.2 + r * 12 + i * 0.42),
        });
      });
    });
    put('skill in', 'fall', toss(S(0.02, 0), keys[0].at), { leads: ['skill 0'] });
    let i = 0;
    lines.forEach((row, r) =>
      row.forEach((_, c) => {
        const next = keys[i + 1];
        const name = `skill ${i}`;
        const o = { leads: [next ? `skill ${i + 1}` : 'skill out'], drag: 2.4 };
        if (c < row.length - 1) put(name, 'fall', toss(keys[i].at, next.at, 10), o);
        else if (next) put(name, 'fall', turn(keys[i].at, next.at, (r % 2 ? -3 : 3) * out), o);
        else put(name, 'fall', toss(keys[i].at, S(0.97, 34)), o);
        i++;
      }),
    );
    put('skill out', 'roll', line(S(0.97, 34), S(0.98, 35)), { leads: [lead] });
    return S(0.98, 35);
  });

  // A rail with trapdoors over eleven cups. What falls out of a cup lands on the rail below it,
  // and every spot where one leaves or lands is a joint in the rail.
  const cups: P[] = [];
  stop(H + 2, 'more 0 rail 0', (S, lead, out) => {
    const split = [crates.slice(0, 6), crates.slice(6)];
    const place = split.map((row, r) =>
      row.map((_, c) => {
        const t = 0.06 + (0.86 * (c + 0.5)) / row.length;
        return r ? 0.98 - t : t;
      }),
    );
    // The last of the three rails catches them all
    const rail = (r: number, u: number) =>
      [S(u, u * 3), S(u, 16.6 + (1 - u) * 3), S(u, 32 + u * 3)][r];
    const starts = [0.02, 0.98, 0.04];
    const ends = [0.96, 0.04, 0.97];
    // Where on each rail something happens, in the order a marble gets there
    const joints = [0, 1, 2].map((r) =>
      [
        ...(place[r] ?? []).map((u, c) => ({ u, cup: r * 6 + c })),
        ...(place[r - 1] ?? []).map((u) => ({ u, cup: -1 })),
      ].sort((a, b) => (r === 1 ? b.u - a.u : a.u - b.u)),
    );
    const after = ['more turn 0', 'more turn 1', lead];
    joints.forEach((list, r) => {
      [...list, { u: ends[r], cup: -1 }].forEach(({ u, cup }, c) => {
        const on = c < list.length ? `more ${r} rail ${c + 1}` : after[r];
        put(
          `more ${r} rail ${c}`,
          'roll',
          line(rail(r, c ? list[c - 1].u : starts[r]), rail(r, u)),
          { leads: cup < 0 ? [on] : [`cup ${cup}`, on] },
        );
      });
      if (r < 2)
        put(
          `more turn ${r}`,
          'fall',
          turn(rail(r, ends[r]), rail(r + 1, starts[r + 1]), (r ? -1.6 : 1.6) * out),
          { leads: [`more ${r + 1} rail 0`] },
        );
    });
    place.forEach((row, r) =>
      row.forEach((u, c) => {
        const i = r * 6 + c;
        const [x, h] = rail(r, u);
        cups[i] = [x, h - 6.6 * tall];
        put(`cup ${i}`, 'fall', line([x, h], cups[i]), { leads: [`cup out ${i}`] });
        const joint = joints[r + 1].findIndex((j) => j.cup < 0 && j.u === u);
        put(`cup out ${i}`, 'fall', line(cups[i], rail(r + 1, u)), {
          leads: [`more ${r + 1} rail ${joint + 1}`],
        });
      }),
    );
    return rail(2, 0.97);
  });

  stop(H, 'work 0', (S, lead, out) => {
    const rows = 3;
    for (let i = 0; i < rows; i++) {
      const [a, b] = i % 2 ? [0.93, 0.07] : [i ? 0.07 : 0.02, 0.93];
      const h = i * 11.4;
      put(`work ${i}`, 'roll', line(S(a, h), S(b, h + 5)), {
        leads: [i < rows - 1 ? `work turn ${i}` : lead],
        drag: 1.6,
      });
      if (i < rows - 1)
        put(
          `work turn ${i}`,
          'fall',
          turn(S(b, h + 5), S(b, h + 11.4), (i % 2 ? -1.8 : 1.8) * out),
          {
            leads: [`work ${i + 1}`],
          },
        );
    }
    return S(0.93, 27.8);
  });

  stop(H, 'paper top', (S, lead, out) => {
    put('paper top', 'roll', line(S(0.02, 0), S(0.95, 3.6)), { leads: ['paper side'] });
    put('paper side', 'roll', turn(S(0.95, 3.6), S(0.96, 28), 1 * out, 40), {
      leads: ['paper end'],
      drag: 9,
      tube: true,
    });
    put('paper end', 'roll', line(S(0.96, 28), S(0.05, 33)), { leads: [lead] });
    return S(0.05, 33);
  });

  // The last rail tips them into a tray
  let tray = { x: 0, y: 0, wide: 0, high: 0 };
  stop(H - 6, 'tray in', (S) => {
    put('tray in', 'roll', line(S(0.02, 0), S(0.36, 3.4)), { leads: ['tray fall'] });
    const [cx, cy] = S(0.5, 21);
    const wideTray = w0 * 0.86;
    tray = { x: cx - wideTray / 2, y: cy, wide: wideTray, high: 7 };
    put('tray fall', 'fall', toss(S(0.36, 3.4), [cx, cy + 6.4]), { leads: [] });
    return S(0.5, 21);
  });

  return { size: { wide, phone }, pieces, stops, letters, bowls, keys, cups, tray, high: -top };
}
export type Layout = ReturnType<typeof layout>;
