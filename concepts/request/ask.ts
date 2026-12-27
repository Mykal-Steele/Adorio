// What you can send through each project, and what it does with it

export interface State {
  pick: string;
  n: number;
  // Only the heart needs these: requests that left, and when the last one is through
  sent: number;
  busy: number;
}
export interface Ask {
  // A choice stays chosen, a push can be done again and again, a slide goes from 0 to most
  kind: 'choice' | 'push' | 'slide';
  options: [id: string, label: string][];
  most?: number;
}

const PIECE = 75; // seconds of a lecture in one piece
export const PIECES = 100;
export const replies: [move: string, share: number][] = [
  ['f6', 28],
  ['Qxb4', 41],
  ['Qh4', 16],
  ['Nf6', 15],
];
export const seats = 8;
const [WAIT, ANSWER, REST] = [100, 100, 300]; // ms, the heart

export const asks: Record<string, Ask> = {
  'nfc-attendance': {
    kind: 'push',
    options: [
      ['again', 'Tap the same card'],
      ['new', 'Tap a new card'],
    ],
  },
  'smartcity-financial': {
    kind: 'choice',
    options: [
      ['add', 'Database adds'],
      ['read', 'Read, then write'],
    ],
  },
  adorio: {
    kind: 'choice',
    options: [
      ['off', 'Main server off'],
      ['on', 'Main server on'],
    ],
  },
  chronochunk: { kind: 'slide', options: [['at', 'Go through the lecture']], most: PIECES - 1 },
  'coding-challenges': {
    kind: 'choice',
    options: [
      ['open', 'Open a problem'],
      ['quiet', 'Nobody comes'],
    ],
  },
  cognimax: { kind: 'choice', options: replies.map(([move]) => [move, move]) },
  uniloom: { kind: 'push', options: [['go', 'Send an invite link']] },
  'create-adorex': {
    kind: 'choice',
    options: ['npm', 'pnpm', 'yarn', 'bun'].map((p) => [p, p]),
  },
  social: { kind: 'push', options: [['go', 'Tap the heart, fast']] },
  hosting: { kind: 'push', options: [['go', 'Open the link']] },
};

const begin: Record<string, Partial<State>> = {
  'nfc-attendance': { pick: 'again', n: 2 },
  chronochunk: { n: 79 },
  cognimax: { pick: 'Qxb4' },
  uniloom: { n: 4 },
  hosting: { n: 3 },
};
export const start = (id: string): State => ({
  pick: asks[id].kind === 'choice' ? asks[id].options[0][0] : '',
  n: 0,
  sent: 0,
  busy: -1,
  ...begin[id],
});

// what: the option pressed. with: where a slide is, or the time of a tap
export function press(id: string, s: State, what: string, value = 0): State {
  if (id === 'nfc-attendance') {
    if (what === 'new') return { ...s, pick: 'new', n: 1 };
    // The card that was new is known now
    return { ...s, pick: 'again', n: s.n + 1 };
  }
  if (id === 'social') {
    if (value < s.busy) return { ...s, n: s.n + 1 };
    return { ...s, n: s.n + 1, sent: s.sent + 1, busy: value + WAIT + ANSWER + REST };
  }
  if (id === 'uniloom') return { ...s, n: s.n < seats ? s.n + 1 : start(id).n };
  if (id === 'chronochunk') return { ...s, n: Math.min(PIECES - 1, Math.max(0, value)) };
  if (asks[id].kind === 'choice') return { ...s, pick: what };
  return { ...s, n: s.n + 1 };
}

const some = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export function clock(seconds: number) {
  const two = (v: number) => String(v).padStart(2, '0');
  return `${Math.floor(seconds / 3600)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
}

export const says = (id: string, s: State): string => tells[id](s);
const tells: Record<string, (s: State) => string> = {
  'nfc-attendance': ({ pick, n }) =>
    pick === 'new'
      ? 'It doesn’t know this card, so you get a QR code to sign up.'
      : `${some(n, 'tap')}, 1 check-in.`,
  'smartcity-financial': ({ pick }) =>
    pick === 'add'
      ? '274 + 100 + 50 is 424. Both count.'
      : 'Both read 274. The last one writes 324, and the 100 is gone.',
  adorio: ({ pick }) =>
    pick === 'off'
      ? 'No answer two times, so you got the spare.'
      : 'It answers, so the spare waits.',
  chronochunk: ({ n }) =>
    n === start('chronochunk').n
      ? 'The answer was here, at 1:39:19.'
      : `This piece starts at ${clock(n * PIECE)}.`,
  'coding-challenges': ({ pick }) =>
    pick === 'open'
      ? 'It wakes up, and sleeps again after 30 quiet minutes.'
      : 'It sleeps the whole time.',
  cognimax: ({ pick }) =>
    `It gave ${pick} ${replies.find(([move]) => move === pick)![1]}%${pick === 'Qxb4' ? ', and that’s what was played.' : '. Qxb4 was played.'}`,
  uniloom: ({ n }) => `${some(n, 'person', 'people')} on the same work.`,
  'create-adorex': () => 'Then install, set up the database, start.',
  social: ({ n, sent }) =>
    n ? `${some(n, 'tap')}, ${some(sent, 'request')}.` : '5 quick taps, 1 request.',
  hosting: ({ n }) => `Opened ${some(n, 'time')}.`,
};
