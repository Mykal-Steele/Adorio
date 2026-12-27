// What each line does, worked out for real. The page only draws the answers.
type How = 'now' | 'before';

// Payments that reach one wallet at the same moment. "before" is a new balance worked out from the old
// one and written over it, so only the last payment is left.
export function wallet(how: How, start: number, payments: number[]) {
  const all = payments.reduce((a, b) => a + b, 0);
  const left = how === 'now' ? start - all : start - payments[payments.length - 1];
  return { left, lost: left - (start - all) };
}

// The site is asked every five minutes if it's fine. Same rule as nextHealth in the failover program:
// so many failures in a row move the visitors to the spare, two good answers bring them back.
export function checks(answers: (0 | 1)[], failures: number, good = 2) {
  let healthy = true;
  let bad = 0;
  let fine = 0;
  return answers.map((ok) => {
    if (ok) {
      fine = Math.min(fine + 1, good);
      bad = 0;
      healthy ||= fine >= good;
    } else {
      bad = Math.min(bad + 1, failures);
      fine = 0;
      healthy &&= bad < failures;
    }
    return { ok: !!ok, spare: !healthy };
  });
}

// The bot's number game, with its own words
export class Game {
  private over = false;
  constructor(
    private most: number,
    private secret: number,
    private tries = 10,
  ) {}
  guess(n: number) {
    if (this.over || !Number.isInteger(n) || n < 1 || n > this.most) return null;
    if (n === this.secret) {
      this.over = true;
      return { says: 'YOOO U GOT IT!!', tries: this.tries, done: true };
    }
    if (--this.tries) {
      const hint = this.secret > n ? 'higher' : 'lower';
      return { says: 'nah that aint it', hint, tries: this.tries };
    }
    this.over = true;
    return { says: 'rip game over', tries: 0, done: true };
  }
}

// CogniMax, run 5, game cognimax_e1000_g034, move 5: what it expected after Bb2, and what each reply
// was worth to it
export const bait = {
  replies: [
    { move: 'Queen takes the pawn', p: 0.4138, v: 1 },
    { move: 'Pawn to f6', p: 0.2755, v: 0.7705 },
    { move: 'Queen to h4', p: 0.1601, v: 1 },
    { move: 'Knight to f6', p: 0.1505, v: 0.5975 },
  ],
  boards: [
    'rnb.kbnr ppppqp.p ....p... ........ .PP..Pp. ........ PB.PP.PP RN.QKBNR',
    'rnb.kbnr pppp.p.p ....p... ........ .qP..Pp. ........ PB.PP.PP RN.QKBNR',
    'rnb.kbnB pppp.p.p ....p... ........ .qP..Pp. ........ P..PP.PP RN.QKBNR',
  ],
};

export const worth = (replies: { p: number; v: number }[]) =>
  replies.reduce((ev, { p, v }) => ev + p * v, 0);

// Posts 1 to n on a wall with two columns. "before" is what a browser does on its own: it fills both
// columns to the same height, so they're dealt out again each time.
export function wall(n: number, how: How) {
  const posts = Array.from({ length: n }, (_, i) => i + 1);
  return how === 'now'
    ? [posts.filter((p) => p % 2), posts.filter((p) => p % 2 === 0)]
    : [posts.slice(0, Math.ceil(n / 2)), posts.slice(Math.ceil(n / 2))];
}

// Posts that change column when more of them load
export const moved = (from: number, to: number, how: How) => {
  const later = wall(to, how);
  return wall(from, how).flatMap((column, i) => column.filter((p) => !later[i].includes(p)));
};

export const hours = (bill: number, anHour: number) => Math.round(bill / anHour);
