import { pileUp } from '../shared/deck';
import { layers, risen, verdicts, type Ends } from './edge';
import { tests } from './tests';

const all = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];
const pin = document.querySelector<HTMLElement>('.pin')!;
const tag = pin.querySelector<HTMLButtonElement>('.edge')!;
const pile = layers(tests);
const sides = all<HTMLElement>('.pin .side');
const parts = all<HTMLElement>('.read > section');
const marks = all<HTMLAnchorElement>('.marks a');
const links = all<HTMLAnchorElement>('header a[href^="#"]');
const said: Record<Ends, string> = { passes: 'Passes', fails: 'Fails', waits: 'Not run yet' };
const up = sides.map(() => -1);
let shown = '';

function mark(id: string, menu: string, now: Record<string, Ends>) {
  const key = id + menu + JSON.stringify(now);
  if (key === shown) return;
  shown = key;
  for (const m of marks) {
    const t = m.hash.slice(1);
    m.toggleAttribute('aria-current', t === id);
    if (!now[t] || m.dataset.now === now[t]) continue;
    m.dataset.now = now[t];
    m.ariaLabel = m.ariaLabel!.replace(/(Passes|Fails)\.$/, `${said[now[t]]}.`);
  }
  for (const a of links)
    if (a.hash === `#${menu}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
}

function move(q: number, deep: number) {
  sides.forEach((el, k) => {
    const now = k ? risen(q, k) : 1;
    if (now === up[k]) return;
    up[k] = now;
    el.style.setProperty('--up', now.toFixed(4));
  });
  // The tag hangs on the edge between red and green. On a red side it waits at the bottom
  const k = Math.ceil(q - 0.0005);
  const green = pile[k].side === 'passes';
  tag.style.setProperty('--red', green ? (1 - risen(q, k)).toFixed(4) : '1');
  tag.toggleAttribute('data-off', !green && risen(q, k) < 0.97);
  tag.disabled = !green && pile[k + 1]?.side !== 'passes';

  const now = verdicts(pile, q);
  if (q === 0 && pin.getBoundingClientRect().top > innerHeight / 2) mark('', 'projects', now);
  else if (deep < innerHeight / 2) mark(pile[Math.round(q)].id, 'projects', now);
  else {
    const here =
      parts.findLast((s) => s.getBoundingClientRect().top < innerHeight * 0.5) ?? parts[0];
    mark(here.id, { smaller: 'projects', certificates: 'skills' }[here.id] ?? here.id, now);
  }
}

const deck = pileUp({
  ids: pile.map((l) => l.id),
  ms: 640,
  cards: sides,
  fits: () => sides.every((s) => s.scrollHeight <= s.clientHeight + 1),
  measure: () => up.fill(-1),
  move,
});

// Press the tag to turn the test over, or pull it up and down
let held: { red: number; moved: boolean } | null = null;
let pulled = -Infinity;
const redOf = (stop: number) => (pile[stop].side === 'passes' ? stop - 1 : stop);
tag.addEventListener('pointerdown', (e) => {
  held = { red: redOf(Math.round(deck.q)), moved: false };
  tag.setPointerCapture(e.pointerId);
});
tag.addEventListener('pointermove', (e) => {
  if (!held || (!held.moved && Math.abs(e.movementY) < 2)) return;
  held.moved = true;
  deck.pull(held.red + Math.min(Math.max(1 - e.clientY / innerHeight, 0), 1));
});
const drop = () => {
  if (held?.moved) {
    pulled = performance.now();
    deck.rest(deck.q - held.red > 0.5 ? held.red + 1 : held.red);
  }
  held = null;
};
tag.addEventListener('pointerup', drop);
tag.addEventListener('pointercancel', drop);
tag.addEventListener('click', () => {
  if (performance.now() - pulled < 60) return;
  const at = Math.round(deck.q);
  deck.go(redOf(at) === at ? at + 1 : at - 1);
});
