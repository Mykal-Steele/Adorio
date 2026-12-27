import { Vector3 } from 'three';
import { crates } from './names';
import { R, type Layout } from './layout';
import type { Piece } from './track';

export { R };

// Everything that moves. A marble is one distance along one piece, its speed comes from the
// slope, and it can only push the one in front of it. So none can fall out or get stuck.

const G = 700;
// A solid ball that rolls gets 5/7 of the pull of one that falls
const ROLL = 5 / 7;
const GAP = R * 2;
const SLOW = 6;

export interface Marble {
  piece: Piece;
  s: number;
  speed: number;
  at: Vector3;
  // How far it has turned, for the look of it
  turned: number;
  rest: boolean;
  colour: number;
  // The check-in gate knows a marble by its card
  card: number;
  cup: number;
  // Somebody asked the bot with it, so where it lands is an answer
  asks: boolean;
  // The answer slot it's about to land in, or -1
  slot: number;
  // Seconds it still stays in its cup
  hold: number;
  held: boolean;
}

export class Run {
  marbles: Marble[] = [];
  arrived = 0;
  // The machine that's only on when somebody needs it
  lift = { on: false, warm: 0, idle: 0 };
  host = 4;
  // The skill you're reading about
  picked = 0;
  // Called when a marble comes onto a piece
  onto: (piece: Piece, marble: Marble) => void = () => {};

  private seen = new Set<number>();
  private cards = 0;
  private seed = 7;
  private races = 0;

  constructor(readonly plan: Layout) {}

  setHost(i: number) {
    this.host = i;
  }

  drop(piece = 'name 0 rail 0', s = 0, card = ++this.cards) {
    const { plan } = this;
    // Behind the last one that's still near the start
    const near = this.on(piece).filter((m) => Math.abs(m.s - s) < GAP * 30);
    let at = s;
    for (const m of near.sort((a, b) => b.s - a.s))
      if (Math.abs(m.s - at) < GAP * 1.1) at = m.s - GAP * 1.1;
    const marble: Marble = {
      piece: plan.pieces[piece],
      s: at,
      speed: 20,
      at: plan.pieces[piece].at(at).at,
      turned: 0,
      rest: false,
      colour: this.cards % 5,
      card,
      cup: Math.floor(this.random() * crates.length),
      asks: false,
      slot: -1,
      hold: 0,
      held: false,
    };
    this.marbles.push(marble);
    return marble;
  }
  ask() {
    const marble = this.drop('bot in');
    marble.asks = true;
    return marble;
  }
  // The same card twice, one right after the other
  sendTwice(): [Marble, Marble] {
    const card = ++this.cards;
    const first = this.drop('checkin ramp', 0, card);
    const { long } = this.plan.pieces['tube 1'];
    return [first, this.drop('tube 1', long - GAP * 2.5, card)];
  }
  // Two payments for one wallet at the same moment
  payTwice(): [Marble, Marble] {
    return [this.drop('wallet left'), this.drop('wallet right')];
  }

  step(dt: number) {
    const parts = Math.max(1, Math.ceil(dt / 0.005));
    for (let i = 0; i < parts; i++) this.tick(dt / parts);
    for (const m of this.marbles) if (!m.rest) m.at.copy(m.piece.at(m.s).at);
    this.settle(dt);
  }

  private random() {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  }
  private on(...names: string[]) {
    return this.marbles.filter((m) => !m.rest && names.includes(m.piece.name));
  }

  private tick(dt: number) {
    this.power(dt);
    for (const m of this.marbles) {
      if (m.rest) continue;
      if (m.hold > 0) {
        m.hold -= dt;
        continue;
      }
      const { piece } = m;
      if (piece.kind === 'carry')
        m.speed = piece.name !== 'runner lift' || this.lift.on ? piece.speed : 0;
      else {
        const { way } = piece.at(m.s);
        const pull = -G * way.y * (piece.kind === 'fall' ? 1 : ROLL);
        m.speed += (pull - piece.drag * m.speed) * dt;
        if (piece.kind !== 'swing') m.speed = Math.max(SLOW, m.speed);
      }
      m.s += m.speed * dt;
      m.turned += (m.speed * dt) / R;
      if (piece.kind === 'swing') this.rock(m);
      else if (m.s >= (piece.off ?? piece.long)) this.leave(m);
    }
    this.push();
  }

  // Back and forth in the bottom of a letter until it's nearly still, then out below
  private rock(m: Marble) {
    const { long, off = 0, leads } = m.piece;
    if (m.s < 0 || m.s > long) {
      m.s = Math.min(long, Math.max(0, m.s));
      m.speed *= -0.4;
    }
    if (Math.abs(m.s - off) < 0.5 && Math.abs(m.speed) < 16) this.enter(m, leads[0], 0);
  }

  private leave(m: Marble) {
    const { piece } = m;
    const end = piece.off ?? piece.long;
    if (!piece.leads.length) {
      m.rest = true;
      this.arrived++;
      return;
    }
    const next = this.pick(m);
    if (!next) {
      m.s = end;
      m.speed = 0;
      return;
    }
    const to = this.plan.pieces[next];
    // What goes sideways into a rail or a wall is lost
    const kept = piece.at(end).way.dot(to.at(to.from + 0.01).way);
    this.enter(m, next, to.kind === 'swing' ? m.speed * 0.8 : m.speed * Math.max(0.15, kept));
  }
  private enter(m: Marble, name: string, speed: number) {
    const { piece } = m;
    m.piece = this.plan.pieces[name];
    m.s = m.piece.from;
    m.speed = speed;
    if (piece.name === 'checkin ramp') this.seen.add(m.card);
    if (piece.name === 'chess start') this.races++;
    m.held = false;
    const peg = /^peg 2 (\d) (\d)$/.exec(name);
    if (peg && m.asks) m.slot = Number(peg[1]) + Number(peg[2]);
    this.onto(m.piece, m);
  }

  private clear(name: string) {
    const to = this.plan.pieces[name];
    return !this.on(name).some((m) => Math.abs(m.s - to.from) < GAP);
  }

  // Which way it goes from here, or nothing while it has to wait
  private pick(m: Marble): string | undefined {
    const { name, leads } = m.piece;
    const free = (to: string) => (this.clear(to) ? to : undefined);

    // Into a letter, if that one is empty
    const letter = /^name (\d) rail (\d)$/.exec(name);
    if (letter) {
      const [, r, i] = letter;
      const empty = !this.on(`name ${r} in ${i}`, `name ${r} bowl ${i}`).length;
      if (empty && (leads.length === 1 || this.random() < 0.6)) return leads[0];
      return leads[1] && free(leads[1]);
    }
    if (name === 'checkin ramp') return free(this.seen.has(m.card) ? 'checkin out' : 'checkin in');
    // One cup on the wheel, so the second one waits
    if (leads[0].startsWith('wallet hop'))
      return this.on('wallet hop left', 'wallet hop right', 'wallet wheel').length
        ? undefined
        : leads[0];
    if (name === 'runner wait') return this.lift.on ? free('runner lift') : undefined;
    if (name === 'chess start') return free(leads[this.races % 2]);
    if (name === 'site in') return free(leads[this.host]);
    if (/^(bot hop|peg)/.test(name)) return free(leads[Math.floor(this.random() * leads.length)]);

    const cup = /^cup (\d+)$/.exec(leads[0]);
    if (cup) {
      if (Number(cup[1]) !== m.cup) return free(leads[1]);
      if (!this.on(leads[0]).length) return leads[0];
      // Somebody's in there, so it looks further along
      m.cup = (m.cup + 1) % crates.length;
      return free(leads[1]);
    }
    if (/^cup \d/.test(name)) {
      // It lies in the cup for a moment, and only drops when nobody rolls by below
      const below = this.plan.pieces[leads[0]].leads[0];
      if (!m.held) {
        m.held = true;
        m.hold = 0.9;
        return undefined;
      }
      const way = this.plan.pieces[below];
      return this.marbles.some(
        (o) => !o.rest && o !== m && o.piece.at(o.s).at.distanceTo(way.at(0).at) < 5,
      )
        ? undefined
        : leads[0];
    }
    return free(leads[0]);
  }

  // It takes a moment to start, and stops when nobody has come for a while
  private power(dt: number) {
    const { lift } = this;
    if (this.on('runner wait', 'runner lift').length) {
      lift.idle = 0;
      lift.warm += dt;
      if (lift.warm > 1.6) lift.on = true;
      return;
    }
    lift.idle += dt;
    if (lift.idle < 5) return;
    lift.on = false;
    lift.warm = 0;
  }

  private push() {
    const lines = new Map<Piece, Marble[]>();
    for (const m of this.marbles)
      if (!m.rest) lines.set(m.piece, [...(lines.get(m.piece) ?? []), m]);
    for (const line of lines.values()) {
      if (line.length < 2) continue;
      line.sort((a, b) => b.s - a.s);
      for (let i = 1; i < line.length; i++) {
        const [front, back] = [line[i - 1], line[i]];
        if (front.s - back.s >= GAP) continue;
        back.s = front.s - GAP;
        if (back.speed > front.speed) back.speed = front.speed;
      }
    }
  }

  // They pile up in the tray. The oldest ones go when it's full.
  private settle(dt: number) {
    const { tray } = this.plan;
    const across = Math.floor((tray.wide - 1) / (GAP * 1.02));
    const still = this.marbles.filter((m) => m.rest);
    if (still.length > across * 2) {
      const old = new Set(still.splice(0, still.length - across * 2));
      this.marbles = this.marbles.filter((m) => !old.has(m));
    }
    still.forEach((m, i) => {
      const row = Math.floor(i / across);
      const k = i % across;
      // From the middle outwards
      const side = (k % 2 ? 1 : -1) * Math.ceil(k / 2);
      const x = tray.x + tray.wide / 2 + (side + row / 2) * GAP * 1.02;
      const y = tray.y + R + row * GAP * 0.88;
      const dx = x - m.at.x;
      m.turned += (dx * dt * 5) / R;
      m.at.x += dx * Math.min(1, dt * 5);
      m.at.y += (y - m.at.y) * Math.min(1, dt * 7);
    });
  }
}
