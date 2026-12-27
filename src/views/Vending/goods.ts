import { portfolioData } from '@/views/Portfolio/data/portfolio';

export type Kind = 'bag' | 'small' | 'box' | 'can';

// Cards that are drawn or move, for things no photo exists of
export type Drawn =
  | 'game'
  | 'terminal'
  | 'homes'
  | 'link'
  | 'chat'
  | 'feed'
  | 'payments'
  | 'problem'
  | 'honest'
  | 'join';

export interface Card {
  src?: string;
  drawn?: Drawn;
  // Width divided by height
  ratio: number;
  alt: string;
  text: string;
  // What the button says at each step, for a card you can work yourself
  steps?: string[];
  // And what the words say after each press
  told?: string[];
}

export interface Good {
  code: string;
  id: string;
  name: string;
  kind: Exclude<Kind, 'can'>;
  bg: string;
  ink: string;
  // The small line on the front of the packet
  net: string;
  what: string;
  stack: string[];
  facts: [string, string][];
  // Printed at the bottom of the back
  note?: { head: string; text: string };
  inside: Card[];
  empty?: string;
  links: { label: string; href: string }[];
  stuck?: boolean;
}

export interface Can {
  code: string;
  id: string;
  name: string;
  kind: 'can';
  bg: string;
  ink: string;
  skills: { id: string; name: string; story: string; usedIn: { id: string; name: string }[] }[];
}

const github = 'https://github.com/';
const stackOf = (id: string) => portfolioData.projects.find((p) => p.id === id)?.stack ?? [];
const photo = (path: string, ratio: number, alt: string, text: string): Card => ({
  src: `/projects/${path}.webp`,
  ratio,
  alt,
  text,
});

export const goods: Good[] = [
  {
    code: 'A1',
    id: 'adorio',
    name: 'Adorio',
    kind: 'bag',
    bg: '#f2b500',
    ink: '#1b1405',
    net: 'It sounds round',
    what: 'The place all my small apps live, this machine too. I kept a free spare copy of it, just in case. Then my host ended, and the spare ran the whole site.',
    stack: stackOf('adorio'),
    facts: [
      ['Running since', 'Feb 2025'],
      ['Homes so far', '5'],
      ['Unit tests', 'over 850'],
    ],
    note: {
      head: 'Why the name?',
      text: "I wanted something easy to find on search. It's inspired by Arduino, and it sounds round. I like it.",
    },
    inside: [
      {
        drawn: 'homes',
        ratio: 1.25,
        alt: 'Five hosts in order: Render in February 2025, DigitalOcean in May 2026, Azure in August 2026, Northflank in November 2026 and Google Cloud in December 2026',
        text: 'It has moved four times. The best part is Northflank, that was the spare. In November 2026 my Azure access ended and it ran the whole site. It ended up mattering more than I planned.',
      },
      photo(
        'adorio/cover',
        1440 / 900,
        'The old home page, dressed up as a code editor',
        "This used to be the front door. Behind it there's a feed for my classmates, coding practice, and a place to drop a file and get a link. About 5 people use it regularly, and about 20 did when my class was on it.",
      ),
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/Adorio` }],
  },
  {
    code: 'A2',
    id: 'chronochunk',
    name: 'ChronoChunk',
    kind: 'bag',
    bg: '#5a2a17',
    ink: '#ffe6c4',
    net: 'Chunks of about 75 seconds',
    what: 'A Discord bot built on about 183 hours of our lectures. You asked it something, and it showed you where the answer came from.',
    stack: stackOf('chronochunk'),
    facts: [
      ['Lectures inside', 'about 183 hours'],
      ['Embedding two courses', 'about $0.015'],
      ['Longest quiz', '100 questions'],
    ],
    note: {
      head: 'May contain',
      text: "One day it decided the word 'lol' was banned and answered everyone like a formal letter.",
    },
    inside: [
      photo(
        'chronochunk/simulation',
        2000 / 934,
        'The bot explaining how a file is split into blocks, with lecture timestamps as sources',
        'See the times under the answer? Those are the exact minutes in the lecture where it was said. A normal chatbot answers from memory and can make things up. I wanted one you can check.',
      ),
      photo(
        'chronochunk/study-guide',
        2000 / 1310,
        'A request for a study guide and the PDF the bot made',
        'My friends use it to TL;DR a busy channel, and to make study guides like this one.',
      ),
      photo(
        'chronochunk/write-explanation',
        2000 / 795,
        'An answer that names the textbook pages it used',
        "The hard part was how much there is to read. At first I kept patching, and old topics kept coming back. I should've designed the data handling first.",
      ),
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/ChronoChunk` }],
  },
  {
    code: 'A3',
    id: 'nfc-attendance',
    name: 'NFC Attendance',
    kind: 'box',
    bg: '#f4f3ee',
    ink: '#14161a',
    net: '2nd place, KMUTT SIT IoT Hackathon',
    what: "Tap your student card, hear two happy beeps, you're checked in. We built it at a hackathon in January 2026 and it came 2nd.",
    stack: stackOf('nfc-attendance'),
    facts: [
      ['Tap to checked in', 'under a second'],
      ['Sounds it can make', '4'],
      ['Built by', '3 people'],
    ],
    note: {
      head: 'The hard part',
      text: 'Managing all the wires for the touch screen. And the box XD Gluing it all together took the whole night.',
    },
    inside: [
      photo(
        'nfc-attendance/finished-box',
        800 / 1067,
        'The finished white plastic box from above, with a touch screen and a buzzer in its slanted lid and pencil notes beside them',
        "The real one. You can still see the pencil on the lid: some maths, and one word that just says 'slanted'.",
      ),
      photo(
        'nfc-attendance/inside-case',
        800 / 1062,
        'Inside the box: a tangle of coloured jumper wires between the lid and two breadboards',
        "And this is what's under the lid. I wrote all the code on that little board, and most of the backend and frontend.",
      ),
      photo(
        'nfc-attendance/runner-up',
        1080 / 720,
        'Four people on stage holding the first runner-up board',
        "That's us with the 2nd place board. If your card is new to it, the box doesn't send you away. It shows a QR code and you sign up at the door.",
      ),
    ],
    links: [
      { label: 'Backend code', href: `${github}kmutt-iot-hackathon-group-8/backend` },
      { label: 'Frontend code', href: `${github}kmutt-iot-hackathon-group-8/frontend` },
    ],
  },
  {
    code: 'A4',
    id: 'cognimax',
    name: 'CogniMax',
    kind: 'bag',
    bg: '#1e6b4a',
    ink: '#f7f1dc',
    net: 'Chess biscuits',
    what: 'A chess engine that guesses what someone at your rating will do next, then picks the move that works on them.',
    stack: stackOf('cognimax'),
    facts: [
      ['Games played', '4,120'],
      ['Time for a move', 'about 4.4 seconds'],
      ["Stockfish's time", '30 ms'],
    ],
    note: {
      head: 'The honest part',
      text: 'Given the same time, Stockfish wins at least as fast.',
    },
    inside: [
      {
        drawn: 'game',
        ratio: 1,
        alt: 'A chess board replaying one of its real games, which ends in checkmate on move 11',
        text: "One of its real games, against a program that plays like a 1200. On move 3 it took a pawn and wrote down '89% chance you take back with the queen'. The queen took back. Mate on move 11.",
      },
      {
        drawn: 'honest',
        ratio: 1.25,
        alt: 'Bars of games won at eight ratings, 95% or more for both engines, and under them the time for one move: 4.4 seconds for CogniMax, 0.03 for Stockfish',
        text: 'Now the honest part. Stockfish, the dark bars, wins nearly every game too. Mine took about 4.4 seconds a move and Stockfish took 30 ms. Give them the same time and Stockfish wins at least as fast.',
      },
    ],
    links: [{ label: 'Code and report', href: `${github}Mykal-Steele/CogniMax` }],
  },
  {
    code: 'B1',
    id: 'smartcity-financial',
    name: 'Smart City wallet',
    kind: 'bag',
    bg: '#0d3f8f',
    ink: '#fff3cf',
    net: 'Real PromptPay inside',
    what: 'More than 50 of us built a city as one class project. My team of three built its money.',
    stack: stackOf('smartcity-financial'),
    facts: [
      ['API endpoints', '32'],
      ['Team I led', '3 people'],
      ['Fee on donations', '3%'],
    ],
    note: {
      head: 'The hard part',
      text: "The bank's API. I read all their docs and wrote a lot of tests just to understand the flow from 0 to 100.",
    },
    inside: [
      photo(
        'smartcity-financial/top-up',
        1425 / 1600,
        'The top-up screen, with a choice of amounts',
        'You could scan a real QR code from the bank, top up, and pay for the metro with it. I wrote most of the wallet and the bank code.',
      ),
      {
        drawn: 'payments',
        ratio: 1.25,
        alt: 'Two top-ups of 50 and 30 land on a balance of 100 at the same moment. Added up in code it ends at 130 and the 50 is lost. Added up by the database it ends at 180',
        text: 'If two top-ups land at the same moment, one can get lost. My first version did that, so I let the database do the adding and subtracting. The class site is offline now, but the code is up.',
      },
    ],
    links: [{ label: 'See the code', href: `${github}CSC290-2025/backend` }],
  },
  {
    code: 'B2',
    id: 'coding-challenges',
    name: 'Coding Challenges',
    kind: 'bag',
    bg: '#ef4e2b',
    ink: '#fff7ea',
    net: '16 pieces',
    what: 'Practice problems I wrote for the first-year Java class I mentored. Press run and it checks your code right away.',
    stack: stackOf('coding-challenges'),
    facts: [
      ['Problems', '16'],
      ['Always on', 'about $60 a month'],
      ['Asleep when nobody codes', 'about $6'],
    ],
    note: {
      head: 'Storage',
      text: 'Goes to sleep after 30 minutes without a run.',
    },
    inside: [
      {
        drawn: 'problem',
        ratio: 1.25,
        alt: 'Six lines of JavaScript that should list the odd numbers up to n, with three tests under them',
        text: 'This one should list every odd number up to n. It looks right. Run it.',
        steps: ['Run it', 'Fix line 3', 'Break it again'],
        told: [
          'With n = 5 it forgets the 5. Line 3 stops one step too early.',
          'There you go. All 16 on the site check you like this, the moment you press run.',
        ],
      },
      photo(
        'coding-challenges/cover',
        1440 / 900,
        'A problem called Generate Odd Numbers, open in the editor',
        'The class liked that the problems matched what they had just learned and what was on their quizzes. The machine behind it slept until someone opened a problem, so it cost about $6 a month and not $60.',
      ),
    ],
    links: [{ label: 'Try a problem', href: '/coding' }],
  },
  {
    code: 'B3',
    id: 'create-adorex',
    name: 'create-adorex',
    kind: 'bag',
    bg: '#ffd9c7',
    ink: '#a3140f',
    net: 'Makes 1 backend',
    what: 'Type one line and your backend project exists. About 30 to 40 students started their class projects with it.',
    stack: stackOf('create-adorex'),
    facts: [
      ['By hand', '10 to 20 minutes'],
      ['With this', 'one command'],
      ['Students on it', 'about 30 to 40'],
    ],
    note: { head: 'How to cook', text: 'npm create adorex' },
    inside: [
      {
        drawn: 'terminal',
        ratio: 1.5,
        alt: 'A terminal with the command npm create adorex',
        text: 'Setting it all up by hand takes 10 to 20 minutes, more if you are new, and I was mentoring the class. They already knew npm create vite, so this one feels easy for them, and kind of premium.',
      },
      photo(
        'create-adorex/cover',
        1440 / 1091,
        'The create-adorex page on npm',
        'You can get it on npm. Every change is tested by making a real project on Windows, macOS and Linux and starting it.',
      ),
    ],
    links: [
      { label: 'Get it on npm', href: 'https://www.npmjs.com/package/create-adorex' },
      { label: 'See the code', href: `${github}Mykal-Steele/adorex-cli` },
    ],
  },
  {
    code: 'B4',
    id: 'uniloom',
    name: 'Uniloom',
    kind: 'bag',
    bg: '#dfe6df',
    ink: '#17352c',
    net: 'Best shared with friends',
    what: "What I'm building now, with friends. People plan small pieces of work and sign them off, and coding agents do the typing.",
    stack: stackOf('uniloom'),
    facts: [
      ['Main contributors', '3, one is me'],
      ['Setup', 'two commands'],
      ['Status', 'in progress'],
    ],
    note: {
      head: 'Handle with care',
      text: 'It moves fast. Managing it is really hard, and new developers suffer the most.',
    },
    inside: [
      {
        drawn: 'join',
        ratio: 1.25,
        alt: 'Four steps for someone new: open the invite link, ask to join and get a yes, run bun run setup, then bun run dev:local',
        text: 'My part is how you get in: the invite links, and a setup of two commands on any computer. UniCorp is a group my friends made to try out what working at a company is like, with a proper PM and tickets.',
      },
    ],
    links: [
      { label: 'Visit Uniloom', href: 'https://loom.psstee.me/' },
      { label: 'See the code', href: `${github}unishare-oss/uniloom` },
    ],
  },
  {
    code: 'C1',
    id: 'social',
    name: 'Social',
    kind: 'small',
    bg: '#ff8fa8',
    ink: '#4a0719',
    net: 'For me and my classmates',
    what: 'A feed for me and my classmates. It was the first app on Adorio.',
    stack: stackOf('social'),
    facts: [
      ['Running since', 'Feb 2025'],
      ['Posts on first load', '12'],
    ],
    inside: [
      {
        drawn: 'feed',
        ratio: 1.25,
        alt: 'The feed loading three pages. Before, posts jump to the other column with every page. Now they stay where they are',
        text: 'Endless scrolling was a pain. Every new page shuffled the posts into other columns, so the one you were reading jumped away. Now each post gets a column and stays there.',
      },
    ],
    links: [{ label: 'Visit Social', href: '/social' }],
  },
  {
    code: 'C2',
    id: 'hosting',
    name: 'Hosting',
    kind: 'small',
    bg: '#b9d3c4',
    ink: '#5b150c',
    net: 'One file, one link',
    what: 'Drop a file in, get a link out. It counts who looked. You need an account for this one.',
    stack: stackOf('hosting'),
    facts: [
      ['Live since', 'June 2026'],
      ['Status', 'beta'],
    ],
    inside: [
      {
        drawn: 'link',
        ratio: 1.28,
        alt: 'A file goes in, the link oakar.dev/h/my-page comes out, and a counter goes up as people look',
        text: 'Putting one page online usually means setting up a whole site for it. With this you drop the file in and send the link. I built the upload page, the list with the view counts, and the links.',
      },
    ],
    links: [{ label: 'Visit Hosting', href: '/hosting' }],
  },
  {
    code: 'C3',
    id: 'cozytalk',
    name: 'CozyTalk',
    kind: 'small',
    bg: '#7a4b2b',
    ink: '#fff0d8',
    net: 'Our first mobile app',
    what: 'You get matched with a stranger and you talk, one to one.',
    stack: ['Flutter', 'Firebase'],
    facts: [
      ['Year', '2026'],
      ['Made for', '2 classes at once'],
    ],
    inside: [
      {
        drawn: 'chat',
        ratio: 1.25,
        alt: 'Two marshmallows talking in a mug',
        text: 'One project for two classes, agile and mobile, so we had to do it the agile way. I made more commits than anyone on the team.',
      },
    ],
    links: [{ label: 'See the code', href: `${github}CozyTalk/CozyTalk` }],
  },
  {
    code: 'C4',
    id: 'mistbound',
    name: 'Mistbound',
    kind: 'small',
    bg: '#aeb6bb',
    ink: '#23292e',
    net: 'Not complete',
    what: "A 2D game in Unity, from the year I started uni. Not complete, it's just movement and stuff.",
    stack: ['Unity'],
    facts: [
      ['Started', 'March 2024'],
      ['Finished', 'no'],
    ],
    inside: [],
    empty: "Yeah, it's empty. I never finished this one.",
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/MistboundMain` }],
    stuck: true,
  },
];

const cansOf: Omit<Can, 'kind' | 'skills'>[] = [
  { code: 'D1', id: 'languages', name: 'Languages', bg: '#e8412c', ink: '#fff4e2' },
  { code: 'D2', id: 'web-and-backend', name: 'Web & Backend', bg: '#1f8a5b', ink: '#f4fbe9' },
  { code: 'D3', id: 'databases', name: 'Databases', bg: '#f0ede4', ink: '#1d2a55' },
  { code: 'D4', id: 'tools-and-infra', name: 'Tools & Infra', bg: '#20242b', ink: '#ffc24a' },
];

export const cans: Can[] = cansOf.map((can) => ({
  ...can,
  kind: 'can',
  skills: portfolioData.skills
    .filter((skill) => skill.group === can.name)
    .map(({ id, name, story }) => ({
      id,
      name,
      story,
      usedIn: goods
        .filter((good) => good.stack.includes(name))
        .map((good) => ({ id: good.id, name: good.name })),
    })),
}));

export const stock: (Good | Can)[] = [...goods, ...cans];

export const goodByCode = (code: string) => stock.find((thing) => thing.code === code);
export const goodById = (id: string) => stock.find((thing) => thing.id === id);

// Too small for a packet of their own
export const small = portfolioData.otherProjects.filter(
  (other) => !goods.some((good) => good.name === other.name),
);
