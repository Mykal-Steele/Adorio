import { makers, type Role } from './roles';
import { clamp, dot, ease, mix, part, Spring, TURN, type Pen } from './pen';
import { fit, journey, strain, way, whole } from './rules';
import { looks, SKILLS, type Look } from './stops';
import type { Sound } from './sound';

export interface Hooks {
  onFirstFrame(): void;
  // How much room the words of every stop need
  heights(): number[];
  // Where the words of a stop start. Null when they stand beside the picture.
  onPlace(stop: number, top: number | null): void;
  onLook(shown: number[], look: Look): void;
  onSay(stop: number, text: string): void;
  onOffer(stop: number, name: string): void;
  onPick(stop: number, i: number): void;
  onBusy(stop: number, busy: boolean): void;
  // Where the words inside the two circles go
  measure(size: number): { behind: number[]; both: number[]; front: number[]; line: number };
  onSpots(spots: { x: number; y: number }[] | null): void;
  // The name in the middle of the dial was pressed
  onOpen(stop: number): void;
  // Which photo is open in the big circle, -1 for none
  onLens(stop: number, photo: number): void;
}

export interface Hand {
  x: number;
  y: number;
  seen: boolean;
}

// A real picture, and the round piece of it that's shown, in parts of its width
export interface Photo {
  src: string;
  x: number;
  y: number;
  r: number;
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
      open: () => hooks.onOpen(stop),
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
      if (flat && own === 'small') {
        // In the free place under the last job
        const w = (wide - inner * 2) * 0.24;
        to = { x: wide - inner - w, y: high * 0.8, w, h: high * 0.17 };
      } else if (side === 'small') {
        const h = Math.min(to.h, stack ? (high < 700 ? 58 : 104) : 400);
        const w = (box.w / box.h) * h;
        to = { x: wide - inner - w, y: to.y + (to.h - h) * 0.6, w, h };
      } else if (!over) {
        const full = i === SKILLS;
        const w = (wide - inner * 2) * (flat ? (full ? 0.63 : 0.36) : 0.55);
        // All the skills have to fit in the circles, so there they get every bit of room
        const y = flat && full ? HEAD - 16 : top;
        to = {
          x: side === 'left' ? inner : wide - inner - w,
          y,
          w,
          h: high - y - (flat ? (full ? 8 : 16) : 40),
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

  // A long jump goes straight from one stop to the other
  let jump: { a: number; b: number; t: number } | null = null;
  const pair = () => {
    if (jump) return jump;
    const a = Math.min(roles.length - 2, Math.floor(p));
    return { a, b: a + 1, t: p - a };
  };

  function place(dt: number) {
    const { a: i, b: j, t } = pair();
    bodies.forEach((body, which) => {
      const [a, b] = [i, j].map((k) => {
        const d = roles[k].discs[which];
        const at = places[k];
        return { x: at.x + d.x * at.s, y: at.y + d.y * at.s, r: d.r * at.s };
      });
      // The small one leaves a little later, so it seems to follow the big one
      const e = way(t, which ? 0.24 : 0.16, which ? 0.86 : 0.78);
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
        const pull = strain(t);
        if (pull > 0.05 && far) body.way = Math.atan2(b.y - a.y, b.x - a.x);
        else if (v > 40) body.way = Math.atan2(vy, vx);
        body.long.to = Math.max(0.1 * pull, Math.min(0.24, v / (r * 26 + 900)));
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
      // Two of the same colour keep a line between them
      const other = bodies[1 - which];
      const close = Math.hypot(body.x - other.x, body.y - other.y) < body.r + other.r + 8;
      if (look.big === look.little && close && which === (role.order ?? [0, 1])[1])
        dot(g, 0, 0, disc.r * (1 + 7 / body.r), look.ground);
      dot(g, 0, 0, disc.r, which ? look.little : look.big);
      if (grown > 0.01) role.face(g, which as 0 | 1, disc.r, grown);
      g.restore();
    }
    scene(role.over);
  }

  // The big circle opens, and there's the real thing
  const lens = {
    stop: -1,
    photo: -1,
    grow: new Spring(0, 130, 17),
    image: null as null | HTMLImageElement,
  };
  let photo: Photo | null = null;
  const lensAt = () => {
    const at = places[lens.stop];
    const box = roles[lens.stop].shape(stack);
    const { x, y, r } = roles[lens.stop].window ?? {
      x: box.w / 2,
      y: box.h / 2,
      r: Math.min(box.w, box.h) / 2,
    };
    const t = lens.grow.value;
    return {
      x: mix(bodies[0].x, at.x + x * at.s, t),
      y: mix(bodies[0].y, at.y + y * at.s, t),
      r: Math.max(0, mix(bodies[0].r, r * at.s, t)),
    };
  };
  function close() {
    if (lens.photo < 0) return;
    lens.photo = -1;
    lens.grow.to = 0;
    hooks.onLens(lens.stop, -1);
  }
  function open(stop: number, n: number, next: Photo) {
    const image = new Image();
    image.src = next.src;
    void image.decode().then(() => {
      if (here() !== stop) return;
      if (lens.stop !== stop) lens.grow.set(0);
      Object.assign(lens, { stop, photo: n, image });
      photo = next;
      lens.grow.to = 1;
      hooks.onLens(stop, n);
    });
  }
  function paintLens() {
    const t = lens.grow.value;
    if (t < 0.01 || !lens.image || !photo) return;
    const { x, y, r } = lensAt();
    const { width, height } = lens.image;
    g.save();
    if (!roles[lens.stop].window) {
      // Nothing else is left to look at
      g.globalAlpha = t;
      g.fillStyle = looks[lens.stop].ground;
      g.fillRect(0, 0, wide, high);
      g.globalAlpha = 1;
    }
    dot(g, x, y, r + 7, looks[lens.stop].ground);
    dot(g, x, y, r, looks[lens.stop].big);
    g.beginPath();
    g.arc(x, y, r * 0.95, 0, TURN);
    g.clip();
    g.globalAlpha = part(t, 0.1, 0.5);
    const scale = r / (photo.r * width);
    g.drawImage(
      lens.image,
      x - photo.x * width * scale,
      y - photo.y * height * scale,
      width * scale,
      height * scale,
    );
    g.restore();
  }

  function draw() {
    const { a: i, b: j, t } = pair();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const flood = ease(part(t, 0.14, 0.72));
    if (flood < 1) paint(i, ease(whole(t)));
    if (flood > 0) {
      const body = bodies[looks[i].from];
      const far = Math.hypot(Math.max(body.x, wide - body.x), Math.max(body.y, high - body.y));
      g.save();
      if (flood < 1) {
        g.beginPath();
        g.arc(body.x, body.y, flood ** 1.5 * (far + 4), 0, TURN);
        g.clip();
      }
      paint(j, ease(whole(1 - t)));
      g.restore();
    }
    hooks.onLook(
      roles.map((_, k) => (k === i || k === j ? whole(k === i ? t : 1 - t) : 0)),
      looks[flood > 0.62 ? j : i],
    );
    paintLens();
  }

  const here = () => Math.round(p);
  const resting = () => !jump && Math.abs(p - here()) < 0.12;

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
    if (!resting() || roles[here()].still) return null;
    const at = places[here()];
    if (roles[here()].solid?.((x - at.x) / at.s, (y - at.y) / at.s)) return 0;
    for (const which of [...(roles[here()].order ?? [0, 1])].reverse())
      if (Math.hypot(x - bodies[which].x, y - bodies[which].y) < bodies[which].r + 6)
        return which as 0 | 1;
    return null;
  };
  const onPhoto = (e: PointerEvent) => {
    if (lens.photo < 0) return false;
    const { x, y, r } = lensAt();
    return Math.hypot(e.clientX - x, e.clientY - y) < r;
  };
  // A finger on something that turns goes with it. Anywhere else it scrolls.
  const turning = (e: TouchEvent) => {
    const role = roles[here()];
    if (!role.turns || e.touches.length > 1 || lens.photo >= 0) return;
    const { clientX, clientY } = e.touches[0];
    const at = places[here()];
    if (find(clientX, clientY) === null) return;
    if (role.turns((clientX - at.x) / at.s, (clientY - at.y) / at.s)) e.preventDefault();
  };
  function point(e: PointerEvent) {
    Object.assign(hand, { x: e.clientX, y: e.clientY, seen: true });
    if (!held) {
      if (e.pointerType === 'mouse')
        canvas.style.cursor = onPhoto(e)
          ? 'pointer'
          : find(e.clientX, e.clientY) === null
            ? ''
            : 'grab';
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
    if (lens.photo >= 0) {
      if (onPhoto(e)) close();
      return;
    }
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
  canvas.addEventListener('touchstart', turning, { passive: false });
  addEventListener('pointermove', point);
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  document.documentElement.addEventListener('pointerleave', gone);

  const acting = roles.map(() => false);
  let entered = -1;
  let frame = 0;
  let last = 0;
  function tick(stamp: number) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, last ? (stamp - last) / 1000 : 0.016) || 0.001;
    last = stamp;
    time += dt;
    if (canvas.clientWidth !== wide || canvas.clientHeight !== high) measure();
    const to = where();
    const far = calm || jump ? null : journey(p, to);
    if (far) jump = { a: far[0], b: far[1], t: 0 };
    if (jump) {
      if (jump.t < 0.25) jump.b = Math.round(to);
      jump.t += dt / 0.8;
      if (jump.t >= 1 || jump.a === jump.b) {
        p = jump.b;
        jump = null;
      }
    } else p = calm ? Math.round(to) : mix(to, p, Math.exp(-dt * 11));
    if (Math.abs(p - to) < 0.0004) p = to;
    if (resting() && entered !== here()) {
      entered = here();
      roles[entered].enter?.();
    }
    if (lens.photo >= 0 && (jump || Math.abs(p - lens.stop) > 0.1)) close();
    if (calm) lens.grow.set(lens.grow.to);
    lens.grow.step(dt);
    for (let k = 0; k < jobs.length; k++)
      if (jobs[k].at <= time) {
        const [{ run }] = jobs.splice(k--, 1);
        run();
      }
    roles.forEach((role, k) => {
      if (jump ? k !== jump.a && k !== jump.b : Math.abs(p - k) > 1) return;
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
    act(stop: number) {
      close();
      roles[stop].act?.();
    },
    open,
    close,
    pick: (stop: number, i: number) => roles[stop].pick?.(i),
    measure,
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', press);
      canvas.removeEventListener('touchstart', turning);
      removeEventListener('pointermove', point);
      canvas.removeEventListener('pointerup', lift);
      canvas.removeEventListener('pointercancel', lift);
      document.documentElement.removeEventListener('pointerleave', gone);
    },
  };
}
export type Stage = ReturnType<typeof startStage>;
