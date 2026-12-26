import { makers, type Role } from './roles';
import { clamp, dot, ease, mix, part, Spring, TURN, type Pen } from './pen';
import { fit } from './rules';
import { looks, SKILLS } from './stops';
import type { Sound } from './sound';

export interface Hooks {
  onFirstFrame(): void;
  // How much room the words of every stop need
  heights(): number[];
  // Where the words of a stop start. Null when they stand beside the picture.
  onPlace(stop: number, top: number | null): void;
  onLook(shown: number[], text: string): void;
  onSay(stop: number, text: string): void;
  onOffer(stop: number, name: string): void;
  onPick(stop: number, i: number): void;
  onBusy(stop: number, busy: boolean): void;
  // Where the words inside the two circles go
  measure(size: number): { behind: number[]; both: number[]; front: number[]; line: number };
  onSpots(spots: { x: number; y: number }[] | null): void;
}

export interface Hand {
  x: number;
  y: number;
  seen: boolean;
}

const HEAD = 62;

export function startStage(
  canvas: HTMLCanvasElement,
  where: () => number,
  hooks: Hooks,
  { calm, sound }: { calm: boolean; sound: Sound },
) {
  const g = canvas.getContext('2d', { alpha: false }) as Pen;
  let wide = 0;
  let high = 0;
  let dpr = 1;
  let stack = false;
  // Where a drawing has to stop, because words stand beside it
  let ends: number[] = [];
  let time = 0;
  let p = where();
  if (calm) p = Math.round(p);
  const hand: Hand = { x: 0, y: 0, seen: false };

  const jobs: { stop: number; at: number; run: () => void }[] = [];
  const roles: Role[] = makers.map((make, stop) =>
    make({
      calm,
      say: (text) => hooks.onSay(stop, text),
      offer: (name) => hooks.onOffer(stop, name),
      pick: (i) => hooks.onPick(stop, i),
      beep: (kind) => sound.play(kind),
      after: (seconds, run) => void jobs.push({ stop, at: time + seconds, run }),
    }),
  );

  // Where each drawing sits on the screen
  let places = roles.map(() => ({ s: 1, x: 0, y: 0 }));

  function measure() {
    wide = canvas.clientWidth;
    high = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(wide * dpr);
    canvas.height = Math.round(high * dpr);
    stack = wide / high < 0.85;
    // A phone on its side: everything stands beside its picture
    const flat = !stack && high < 480;
    const edge = stack ? 18 : clamp(wide * 0.045, 20, 76);
    const inner = Math.max(edge, (wide - 1760) / 2);
    const heights = hooks.heights();
    ends = looks.map((look, i) =>
      flat && i && look.side === 'top' ? inner + (wide - inner * 2) * 0.375 : Infinity,
    );
    places = roles.map((role, i) => {
      const own = looks[i].side;
      const side = flat && i && own !== 'right' ? 'left' : own;
      const need = heights[i];
      const box = role.shape(stack);
      const over = stack || side === 'top' || side === 'small';
      const top = HEAD + (stack ? 8 : 22);
      let to = { x: inner, y: top, w: wide - inner * 2, h: high - need - top - (stack ? 16 : 34) };
      if (side === 'small') {
        const h = Math.min(to.h, stack ? 110 : 210);
        const w = (box.w / box.h) * h;
        to = { x: inner, y: to.y + (to.h - h) * (stack ? 0.5 : 0.8), w, h };
      } else if (!over) {
        const w = (wide - inner * 2) * (flat && i !== SKILLS ? 0.36 : 0.55);
        to = {
          x: side === 'left' ? inner : wide - inner - w,
          y: top,
          w,
          h: high - top - (flat ? 16 : 40),
        };
      }
      hooks.onPlace(i, over ? high - need : null);
      return fit(box, { ...to, w: Math.max(60, to.w), h: Math.max(60, to.h) });
    });
    roles.forEach((role, i) => role.words?.(places[i], hooks));
  }

  // The two circles as they are on the screen, in pixels
  const bodies = [0, 1].map(() => ({
    x: 0,
    y: 0,
    r: 1,
    // Pulled away by a hand
    dx: new Spring(0, 190, 13),
    dy: new Spring(0, 190, 13),
    long: new Spring(0, 260, 14),
    poke: new Spring(0, 320, 11),
    way: 0,
    fresh: true,
  }));

  function place(dt: number) {
    const i = Math.min(roles.length - 2, Math.floor(p));
    const t = p - i;
    bodies.forEach((body, which) => {
      const [a, b] = [i, i + 1].map((k) => {
        const d = roles[k].discs[which];
        const at = places[k];
        return { x: at.x + d.x * at.s, y: at.y + d.y * at.s, r: d.r * at.s };
      });
      // The small one leaves a little later, so it seems to follow the big one
      const e = ease(part(t, which ? 0.24 : 0.16, which ? 0.86 : 0.78));
      const far = Math.hypot(b.x - a.x, b.y - a.y);
      const bow = Math.sin(e * Math.PI) * Math.min(far * 0.22, high * 0.2) * (which ? 1 : -1);
      const x = mix(a.x, b.x, e) + (far ? ((a.y - b.y) / far) * bow : 0);
      const y = mix(a.y, b.y, e) + (far ? ((b.x - a.x) / far) * bow : 0);
      const r = Math.exp(mix(Math.log(a.r), Math.log(b.r), e));
      const px = x + body.dx.step(dt);
      const py = y + body.dy.step(dt);
      if (body.fresh || calm) body.long.set(0);
      else {
        const [vx, vy] = [(px - body.x) / dt, (py - body.y) / dt];
        const v = Math.hypot(vx, vy);
        if (v > 40) body.way = Math.atan2(vy, vx);
        body.long.to = Math.min(0.24, v / (r * 26 + 900));
      }
      body.fresh = false;
      body.long.step(dt);
      body.poke.step(dt);
      Object.assign(body, { x: px, y: py, r });
    });
  }

  function paint(k: number, grown: number) {
    const role = roles[k];
    const look = looks[k];
    const at = places[k];
    g.fillStyle = look.ground;
    g.fillRect(0, 0, wide, high);
    const scene = (draw?: (g: Pen, k: number) => void) => {
      if (!draw || grown < 0.01) return;
      g.save();
      if (ends[k] < wide) {
        g.beginPath();
        g.rect(0, 0, ends[k], high);
        g.clip();
      }
      g.translate(at.x, at.y);
      g.scale(at.s, at.s);
      g.globalAlpha = grown;
      draw(g, grown);
      g.restore();
    };
    scene(role.under);
    for (const which of role.order ?? [0, 1]) {
      const body = bodies[which];
      const disc = role.discs[which];
      const s = body.long.value;
      g.save();
      g.translate(body.x, body.y);
      g.rotate(body.way);
      g.scale(1 + s, 1 - s * 0.8);
      g.rotate(-body.way);
      g.scale(1 + body.poke.value, 1 - body.poke.value);
      g.scale(body.r / disc.r, body.r / disc.r);
      dot(g, 0, 0, disc.r, which ? look.little : look.big);
      if (grown > 0.01) role.face(g, which as 0 | 1, disc.r, grown);
      g.restore();
    }
    scene(role.over);
  }

  function draw() {
    const i = Math.min(roles.length - 2, Math.floor(p));
    const t = p - i;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const flood = ease(part(t, 0.2, 0.72));
    if (flood < 1) paint(i, 1 - ease(part(t, 0, 0.2)));
    if (flood > 0) {
      const body = bodies[looks[i].from];
      const far = Math.hypot(Math.max(body.x, wide - body.x), Math.max(body.y, high - body.y));
      g.save();
      if (flood < 1) {
        g.beginPath();
        g.arc(body.x, body.y, flood * flood * (far + 4), 0, TURN);
        g.clip();
      }
      paint(i + 1, ease(part(t, 0.72, 0.98)));
      g.restore();
    }
    hooks.onLook(
      roles.map((_, k) => 1 - part(Math.abs(p - k), 0.08, 0.26)),
      looks[flood > 0.62 ? i + 1 : i].text,
    );
  }

  const here = () => Math.round(p);
  const resting = () => Math.abs(p - here()) < 0.12;

  // Hands
  let held: {
    stop: number;
    which: 0 | 1;
    x: number;
    y: number;
    own: boolean;
    far: number;
  } | null = null;
  const inBox = (e: PointerEvent) => {
    const at = places[held?.stop ?? here()];
    return { x: (e.clientX - at.x) / at.s, y: (e.clientY - at.y) / at.s };
  };
  const find = (x: number, y: number): 0 | 1 | null => {
    if (!resting()) return null;
    const at = places[here()];
    if (roles[here()].solid?.((x - at.x) / at.s, (y - at.y) / at.s)) return 0;
    for (const which of [...(roles[here()].order ?? [0, 1])].reverse())
      if (Math.hypot(x - bodies[which].x, y - bodies[which].y) < bodies[which].r + 6)
        return which as 0 | 1;
    return null;
  };
  function point(e: PointerEvent) {
    Object.assign(hand, { x: e.clientX, y: e.clientY, seen: true });
    if (!held) {
      if (e.pointerType === 'mouse')
        canvas.style.cursor = find(e.clientX, e.clientY) === null ? '' : 'grab';
      return;
    }
    const dx = e.clientX - held.x;
    const dy = e.clientY - held.y;
    held.far = Math.max(held.far, Math.hypot(dx, dy));
    if (held.own) {
      const at = inBox(e);
      roles[held.stop].drag!(held.which, at.x, at.y);
      return;
    }
    // Pulls like rubber: the further, the harder
    const body = bodies[held.which];
    const far = Math.hypot(dx, dy) || 1;
    const give = (body.r * 0.9 * far) / (far + body.r * 1.4);
    body.dx.set((dx / far) * give);
    body.dy.set((dy / far) * give);
  }
  function press(e: PointerEvent) {
    sound.wake();
    if (e.button) return;
    Object.assign(hand, { x: e.clientX, y: e.clientY, seen: true });
    const which = find(e.clientX, e.clientY);
    if (which === null) return;
    const role = roles[here()];
    const at = inBox(e);
    const own = !!role.drag && role.grab?.(which, at.x, at.y) !== false;
    held = { stop: here(), which, x: e.clientX, y: e.clientY, own, far: 0 };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
    sound.play(which ? 'small' : 'big');
    if (!calm) bodies[which].poke.speed += 1.6;
  }
  function lift(e: PointerEvent) {
    if (!held) return;
    const { stop, which, own, far } = held;
    const at = inBox(e);
    held = null;
    canvas.style.cursor = '';
    const role = roles[stop];
    if (own) role.drop?.();
    else {
      const body = bodies[which];
      if (calm) {
        body.dx.set(0);
        body.dy.set(0);
      } else body.dx.to = body.dy.to = 0;
    }
    if (far < 8 && e.type === 'pointerup') role.poke?.(which, at.x, at.y);
  }
  const gone = () => (hand.seen = false);
  canvas.addEventListener('pointerdown', press);
  addEventListener('pointermove', point);
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  document.documentElement.addEventListener('pointerleave', gone);

  const acting = roles.map(() => false);
  let frame = 0;
  let last = 0;
  function tick(stamp: number) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, last ? (stamp - last) / 1000 : 0.016) || 0.001;
    last = stamp;
    time += dt;
    if (canvas.clientWidth !== wide || canvas.clientHeight !== high) measure();
    const to = where();
    p = calm ? Math.round(to) : mix(to, p, Math.exp(-dt * 11));
    if (Math.abs(p - to) < 0.0004) p = to;
    for (let k = 0; k < jobs.length; k++)
      if (jobs[k].at <= time) {
        const [{ run }] = jobs.splice(k--, 1);
        run();
      }
    roles.forEach((role, k) => {
      if (Math.abs(p - k) > 1) return;
      const at = places[k];
      role.step(dt, {
        x: (hand.x - at.x) / at.s,
        y: (hand.y - at.y) / at.s,
        seen: hand.seen && Math.abs(p - k) < 0.4,
      });
      const now = role.busy?.() ?? false;
      if (now !== acting[k]) hooks.onBusy(k, (acting[k] = now));
    });
    place(dt);
    draw();
  }
  measure();
  place(0.016);
  draw();
  hooks.onFirstFrame();
  frame = requestAnimationFrame(tick);

  return {
    act: (stop: number) => roles[stop].act?.(),
    pick: (stop: number, i: number) => roles[stop].pick?.(i),
    measure,
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', press);
      removeEventListener('pointermove', point);
      canvas.removeEventListener('pointerup', lift);
      canvas.removeEventListener('pointercancel', lift);
      document.documentElement.removeEventListener('pointerleave', gone);
    },
  };
}
export type Stage = ReturnType<typeof startStage>;
