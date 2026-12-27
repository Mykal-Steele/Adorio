import { pileUp } from '../shared/deck';
import { pose, type Pose } from './cat';
import { Game } from './demos';
import { known, together, words, type Pattern } from './letters';
import { lines, type Line, type Row } from './lines';
import { bands, pictures, sounds, views } from './pictures';
import { cards, rowShare, sewn, stage as part, stops, strip } from './pull';
import { calm, Cloth } from './sew';

const all = <T extends HTMLElement>(q: string, el: ParentNode = document) => [
  ...el.querySelectorAll<T>(q),
];
const one = <T extends HTMLElement>(q: string, el: ParentNode = document) =>
  el.querySelector<T>(q)!;

const root = document.documentElement;
const cloths = new Map<HTMLElement, Cloth>();

// Cloth is drawn a screen ahead, sewn when it comes up, and put away when it's far behind
const near = new IntersectionObserver(
  (seen) => {
    for (const { target, isIntersecting } of seen) {
      const cloth = cloths.get(target as HTMLElement)!;
      // In the pile the page's own place says what's needed
      if (root.matches('.live') && target.closest('.pin')) continue;
      if (!isIntersecting) cloth.drop();
      else if (cloth.empty) cloth.draw();
    }
  },
  { rootMargin: '120% 0px' },
);
const start = new Map<Element, () => void>();
const here = new IntersectionObserver(
  (seen) => {
    for (const { target, isIntersecting } of seen) {
      if (!isIntersecting) continue;
      if (root.matches('.live') && target.closest('.pin')) continue;
      here.unobserve(target);
      start.get(target)?.();
      start.delete(target);
    }
  },
  { rootMargin: '0px 0px -12% 0px', threshold: 0.3 },
);
const whenSeen = (el: Element, then: () => void) => {
  start.set(el, then);
  here.observe(el);
};

const lay = (el: HTMLElement, pattern: Pattern) => {
  const cloth = new Cloth(el, pattern);
  cloths.set(el, cloth);
  near.observe(el);
  return cloth;
};

const pace = (p: Pattern) => Math.min(1000, 260 + p.stitches.length * 1.1);

// Every line on its own. Rows of one line follow each other.
const rowsOf = new Map<HTMLElement, Cloth[]>();
for (const verse of all('.verse')) {
  const rows = all('.sew', verse).map((el) =>
    lay(el, el.textContent ? words(el.textContent, el.dataset.thread) : words('')),
  );
  rowsOf.set(verse, rows);
  if (one('[data-print]', verse)) continue;
  whenSeen(verse, () => rows.forEach((c, i) => setTimeout(() => c.sew(), calm ? 0 : i * 260)));
}
for (const el of all('.letters .sew')) {
  const cloth = lay(el, words(el.textContent!, el.dataset.thread));
  whenSeen(el, () => cloth.sew(300));
}

// The bands between the parts run from edge to edge
const edges = all('.edge').map((el) => {
  const tile = bands[el.dataset.band!];
  const fill = () => {
    const cell = parseFloat(getComputedStyle(el).getPropertyValue('--cell')) || 7;
    const n = Math.ceil(innerWidth / cell / tile.w) + 1;
    el.style.setProperty('--w', String(tile.w * n));
    el.style.setProperty('--h', String(tile.h));
    return together(
      ...Array.from({ length: n }, (_, i) => ({
        ...tile,
        stitches: tile.stitches.map(([x, y, t]): [number, number, string] => [
          x + i * tile.w,
          y,
          t,
        ]),
      })),
    );
  };
  const cloth = lay(el, fill());
  cloth.already();
  return { el, cloth, fill };
});

// A project: its line, what can be changed in it, and the drawing underneath
// How high the sewn rows are on a phone
const high = (rows: number, wide: number) =>
  `calc(${rows} * (12 * min((100vw - 48px) / ${wide}, 6.4px) + 6px))`;
const write = (rows: Cloth[], to: Row[], thread: string) => {
  const verse = one('.verse', rows[0].el.closest('section')!);
  const wide = Number((verse.dataset.wide ??= verse.style.getPropertyValue('--wide')));
  const most = Math.max(wide, ...to.map((r) => words(r.text).w));
  // What's under the line stays where it is, also when the new one is shorter
  if (!root.matches('.live')) verse.style.minHeight = `${verse.offsetHeight}px`;
  verse.style.setProperty('--wide', String(most));
  verse.style.setProperty('--rows', String(to.length));
  one('.front', verse.closest('section')!).style.setProperty('--high', high(to.length, most));
  rows.forEach((cloth, i) => {
    const li = cloth.el.closest('li')!;
    const row = to[i];
    li.classList.toggle('spare', !row);
    one('.means', li).textContent = row?.means ?? '';
    const pattern = words(row?.text ?? '', thread);
    if (row) cloth.el.style.setProperty('--w', String(pattern.w));
    say(cloth.el, row?.text ?? '');
    if (row) cloth.draw();
    cloth.turn(pattern, pace(pattern) * 0.8);
  });
};
// The real words stay in the page under the stitches
const say = (el: HTMLElement, words: string) => {
  const node = [...el.childNodes].find((n) => n.nodeType === 3);
  if (node) node.textContent = words;
  else el.prepend(words);
};

let ear: AudioContext | undefined;
const beep = (name: string) => {
  ear ??= new AudioContext();
  let at = ear.currentTime + 0.03;
  for (const { hz, ms, next } of sounds[name]) {
    const tone = ear.createOscillator();
    const loud = ear.createGain();
    tone.type = 'square';
    tone.frequency.value = hz;
    loud.gain.value = 0.05;
    tone.connect(loud).connect(ear.destination);
    tone.start(at);
    tone.stop(at + ms / 1000);
    at += next / 1000;
  }
};

const extra: Record<string, (section: HTMLElement, line: Line, rows: Cloth[]) => void> = {
  chronochunk(section, line, rows) {
    const says = one('.says', section);
    const input = one<HTMLInputElement>('input', section);
    const most = 100;
    const begin = () => new Game(most, 1 + Math.floor(Math.random() * most));
    let game = begin();
    const answer: Record<string, Row[]> = {
      'YOOO U GOT IT!!': line.rows,
      'nah that aint it': [
        { text: 'nah that', means: 'What it says when you’re wrong.' },
        { text: 'aint it', means: '' },
      ],
      'rip game over': [
        { text: 'rip', means: 'That was the tenth try.' },
        { text: 'game over', means: 'There’s a new number now.' },
      ],
    };
    one('form', section).addEventListener('submit', (e) => {
      e.preventDefault();
      const n = Number(input.value);
      const got = game.guess(n);
      if (!got) {
        says.textContent = 'It has to be a whole number from 1 to 100.';
        return input.select();
      }
      const to = answer[got.says].map((r) => ({ ...r }));
      if (got.hint) to[1].means = `Go ${got.hint} than ${n}.`;
      if (got.hint || !got.tries) write(rows, to, got.done ? 'black' : 'navy');
      else write(rows, to, line.thread);
      says.textContent = got.done
        ? got.tries
          ? `It was ${n}, with ${got.tries} of 10 tries left. The next number is ready.`
          : 'The next number is ready.'
        : `${got.tries} of 10 tries left.`;
      if (got.done) game = begin();
      input.select();
    });
  },

  'create-adorex'(section, line, rows) {
    const input = one<HTMLInputElement>('input', section);
    const says = one('.says', section);
    let last = line.field!.value;
    one('form', section).addEventListener('submit', (e) => {
      e.preventDefault();
      const name = [...input.value.trim()].filter(known).join('');
      if (!name) return input.focus();
      if (name === last) return;
      last = name;
      write(
        rows,
        [{ text: `"${name}"`, means: line.rows[0].means }, ...line.rows.slice(1)],
        line.thread,
      );
      says.textContent = `In a terminal that’s npm create adorex ${name}.`;
    });
  },

  hosting(section) {
    const cloth = cloths.get(one('.picture', section))!;
    let n = 0;
    one('.choices button', section).addEventListener('click', () => cloth.turn(views(++n), 500));
  },
};

for (const line of lines) {
  const section = one(`#${line.id}`);
  const rows = rowsOf.get(one('.verse', section))!;
  const stage = section.querySelector<HTMLElement>('.picture');
  const drawings = pictures[line.id];
  const cloth = stage && lay(stage, drawings[0]);
  if (cloth) whenSeen(stage, () => cloth.sew(pace(drawings[0])));
  extra[line.id]?.(section, line, rows);
  if (!line.choices || line.choices.length < 2) continue;

  const buttons = all('.choices button', section);
  let now = 0;
  buttons.forEach((button, i) =>
    button.addEventListener('click', () => {
      if (line.id === 'nfc-attendance') beep(line.choices![i].label);
      if (i === now) return;
      const before = line.choices![now].rows ?? line.rows;
      now = i;
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      const { rows: to = line.rows, says } = line.choices![i];
      if (to !== before) write(rows, to, line.thread);
      one('.says', section).textContent = says;
      // Longer words leave the drawing less room
      if (cloth && !cloth.empty) cloth.draw();
      cloth?.turn(drawings[i], 700);
    }),
  );
}

// The cat. It looks where the mouse is, and likes being petted.
const cat = one('.cat');
let mood: Pose = { look: 'right', tail: 0 };
const animal = lay(cat, pose(mood));
whenSeen(cat, () => animal.sew(900));
const be = (next: Partial<Pose>) => {
  mood = { ...mood, heart: false, paw: false, ...next };
  return animal.turn(pose(mood), 0);
};
let petted = 0;
const pet = () => {
  const mine = ++petted;
  const steps: Partial<Pose>[] = [
    { look: 'glad', tail: 1 },
    { look: 'glad', tail: 0, heart: true },
    { look: 'glad', tail: 1, heart: true },
    { look: 'glad', tail: 0, heart: true },
    { look: 'glad', tail: 1, heart: true },
    { look: 'right', tail: 2 },
    { look: 'right', tail: 0, paw: true },
    { look: 'right', tail: 2 },
    { look: 'right', tail: 0, paw: true },
    { look: 'ahead', tail: 0 },
  ];
  steps.forEach((step, i) => setTimeout(() => mine === petted && be(step), i * 260));
  setTimeout(() => mine === petted && (petted = 0), steps.length * 260);
};
cat.addEventListener('click', pet);
addEventListener(
  'pointermove',
  (e) => {
    if (petted || animal.empty || e.pointerType === 'touch') return;
    const { left, width, top, bottom } = cat.getBoundingClientRect();
    if (bottom < 0 || top > innerHeight) return;
    const x = (e.clientX - left) / width;
    const look = x < 0.05 ? 'left' : x < 0.4 ? 'ahead' : 'right';
    if (look !== mood.look) be({ look });
  },
  { passive: true },
);

// The thread down the edge is sewn as far as you are, and the menu marks the part you're in
const thread = one('.edgeline');
const menu = all<HTMLAnchorElement>('nav a[href^="#"]');
const parts = menu.map((a) => one(a.hash));
let asked = false;
const place = () => {
  asked = false;
  thread.style.setProperty(
    '--far',
    (scrollY / Math.max(1, root.scrollHeight - innerHeight)).toFixed(4),
  );
  let now = -1;
  parts.forEach((p, i) => p.getBoundingClientRect().top < innerHeight * 0.5 && (now = i));
  // In the pile every stop is a project
  if (root.matches('.live') && now < 1) now = scrollY > 2 ? 0 : -1;
  menu.forEach((a, i) =>
    i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'),
  );
};
addEventListener('scroll', () => (asked ||= !!requestAnimationFrame(place)), { passive: true });

// The pile. Where the page is says how far the strip has gone and how much of each line is sewn
const narrow = matchMedia('(max-width: 760px)');
const pin = one('.pin');
const pile = all('.pin > section').map((el, card) => ({
  el,
  card,
  front: el.querySelector<HTMLElement>('.front'),
  back: el.querySelector<HTMLElement>('.back'),
  cloths: [...cloths].filter(([at]) => el.contains(at)).map(([, c]) => c),
  rows: rowsOf.get(one('.verse', el))!,
  drawing: cloths.get(el.querySelector<HTMLElement>('.picture')!),
}));

// The same words from behind, mirrored
for (const { el, cloths: mine } of pile) {
  const behind = el.querySelector<HTMLElement>('.wrong');
  if (!behind) continue;
  const line = lines.find((l) => l.id === el.id)!;
  const seen = words(line.rows.map((r) => r.text).join(' '), line.thread);
  const pattern = {
    ...seen,
    stitches: seen.stitches.map(([x, y, t]): [number, number, string] => [seen.w - 1 - x, y, t]),
  };
  behind.style.cssText = `--w:${pattern.w};--h:${pattern.h}`;
  const cloth = new Cloth(behind, pattern, 1, true);
  cloth.already();
  cloths.set(behind, cloth);
  mine.push(cloth);
}

const over = (el: HTMLElement, on: boolean, held = false) => {
  el.classList.toggle('over', on);
  one('.front', el).inert = on && root.matches('.live');
  one('.back', el).inert = !on && root.matches('.live');
  if (held)
    one<HTMLElement>(`.${on ? 'back' : 'front'} [data-turn]`, el).focus({ preventScroll: true });
};
for (const { el } of pile) {
  for (const b of all('[data-turn]', el))
    b.addEventListener('click', () => over(el, !el.classList.contains('over'), true));
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && el.classList.contains('over')) over(el, false, true);
  });
}

// The letters of this font reach 3 px out of their line
const holds = (el: HTMLElement) =>
  el.scrollHeight <= el.clientHeight + 4 && el.scrollWidth <= el.clientWidth + 1;
let drawnAt = '';
// What the keyboard can reach on every card, and which half of it that is on a phone
const reach = pile.flatMap(({ el, card }) =>
  all(card ? '.try, .quick, .back' : '.hello, .list', el).map((part) => ({
    part,
    card,
    second: part.matches('.try, .list'),
  })),
);
const deck = pileUp({
  ids: () => stops(narrow.matches).map((s) => s.ids),
  ms: 1000,
  cards: reach.map(({ part }) => part),
  shows(k) {
    const { card, second } = reach[k];
    const list = stops(narrow.matches);
    const now = Math.round(deck.q);
    const first = list.findIndex((s) => s.card === card);
    if (narrow.matches && second) return first + 1;
    return list[now].card === card ? now : first;
  },
  fits() {
    for (const { el, front } of pile) {
      if (!front) continue;
      const verse = one('.verse', el).style;
      const [rows, wide] = ['--rows', '--wide'].map((k) => Number(verse.getPropertyValue(k)));
      front.style.setProperty('--high', high(rows, wide));
      front.style.setProperty('--what', `${one('.what', el).offsetHeight + 14}px`);
    }
    // The stitches may hang over their row, only the words count
    root.classList.add('fitting');
    const ok =
      all('.pin .face, .pin .first').every(holds) &&
      all('.pin .try, .pin .verse, .pin .tale').every(holds) &&
      all('.pin .hoop').every((el) => el.clientHeight > 60);
    root.classList.remove('fitting');
    if (!ok) {
      drawnAt = '';
      for (const { el, front } of pile) {
        el.classList.remove('gone');
        if (front) over(el, false);
        front && (front.inert = false);
        const back = el.querySelector<HTMLElement>('.back');
        if (back) back.inert = false;
      }
    }
    return ok;
  },
  measure() {
    const size = `${innerWidth} ${innerHeight}`;
    if (size === drawnAt) return;
    drawnAt = size;
    for (const { el, cloth, fill } of edges) if (el.closest('.pin')) cloth.already(fill());
    for (const { cloths: mine } of pile) for (const c of mine) if (!c.empty) c.draw();
  },
  move(q) {
    const phone = narrow.matches;
    const at = calm ? Math.round(q) : q;
    const gone = strip(phone, at);
    pin.style.setProperty('--s', gone.toFixed(5));
    for (const { el, card, cloths: mine, rows, drawing } of pile) {
      const off = Math.abs(card - gone);
      el.classList.toggle('gone', off >= 1);
      if (off >= 2) {
        for (const c of mine) c.drop();
        continue;
      }
      for (const c of mine) if (c.empty) c.draw();
      if (off >= 1 && el.classList.contains('over')) over(el, false);
      const share = sewn(phone, at, card);
      const used = rows.filter((c) => !c.el.closest('.spare'));
      used.forEach((c, i) => c.upto(rowShare(share, i, used.length)));
      drawing?.upto(share);
      const t = part(phone, at, card);
      el.style.setProperty('--t', t.toFixed(3));
      el.classList.toggle('second', t > 0.5);
    }
    place();
  },
});
for (const { el, front } of pile) if (front) over(el, false);
// The name sews itself when the page opens
if (root.matches('.live') && scrollY < 3 && !calm) {
  const { rows } = pile[0];
  rows.forEach((c) => c.upto(0));
  rows.forEach((c, i) => setTimeout(() => c.sew(700), 120 + i * 420));
}

place();

let width = innerWidth;
addEventListener('resize', () => {
  if (width === innerWidth) return;
  width = innerWidth;
  for (const verse of rowsOf.keys()) verse.style.minHeight = '';
  for (const { cloth, fill } of edges) cloth.already(fill());
  for (const cloth of cloths.values()) if (!cloth.empty) cloth.draw();
});
