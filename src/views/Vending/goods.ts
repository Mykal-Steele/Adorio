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
    net: 'My own platform',
    what: 'This site and the apps on it. I build it, host it and deploy it myself. I also keep a free spare server, and in November 2026 that spare ran the whole site.',
    stack: stackOf('adorio'),
    facts: [
      ['Running since', 'Feb 2025'],
      ['Hosts so far', '5'],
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
        text: 'It has moved four times. Northflank was the spare. When my Azure access ended in November 2026, it ran the whole site until I moved to Google Cloud.',
      },
      photo(
        'adorio/cover',
        1440 / 900,
        'The old home page, dressed up as a code editor',
        'The old home page. The apps behind it are a feed for my classmates, coding practice, and file hosting. About 5 people use it regularly, and about 20 did when my class was on it.',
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
    net: 'Answers from our lectures',
    what: 'A Discord bot for my classes, built on about 183 hours of our lectures. I built it to say which minute or page each answer came from.',
    stack: stackOf('chronochunk'),
    facts: [
      ['Built on', 'about 183 hours of lectures'],
      ['Making two courses searchable', 'about $0.015'],
      ['Longest quiz', '100 questions'],
    ],
    note: {
      head: 'What I changed',
      text: 'Every slide is described once, and a question reads only the parts it needs. Looking through 50,000 pieces takes about 0.05 s.',
    },
    inside: [
      photo(
        'chronochunk/simulation',
        2000 / 934,
        'The bot explaining how a file is split into blocks, with lecture timestamps as sources',
        'The times under the answer are the exact minutes in the lecture where it was said. A normal chatbot answers from memory and can make things up. I wanted one you can check.',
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
    what: 'A box you tap your card on to check in to class. Three of us built it in one hackathon week in January 2026, and it came 2nd.',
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
        'The finished box. You can still see pencil notes on the lid.',
      ),
      photo(
        'nfc-attendance/inside-case',
        800 / 1062,
        'Inside the box: a tangle of coloured jumper wires between the lid and two breadboards',
        'Under the lid. I wrote all the code on the ESP32 board, and most of the backend and frontend.',
      ),
      photo(
        'nfc-attendance/runner-up',
        1080 / 720,
        'Four people on stage holding the first runner-up board',
        'On stage with the 2nd place board. When a card is new, the box shows a QR code so you can sign up on the spot.',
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
    net: 'My research internship',
    what: 'A chess engine that guesses what a player at a given rating will do next, then picks the move that works best against that. It was my research internship at KMUTT.',
    stack: stackOf('cognimax'),
    facts: [
      ['Games played', '4,120'],
      ['Time for a move', 'about 4.4 seconds'],
      ["Stockfish's time", '30 ms'],
    ],
    note: {
      head: 'Against Stockfish',
      text: 'Given the same time, Stockfish wins at least as fast.',
    },
    inside: [
      {
        drawn: 'game',
        ratio: 1,
        alt: 'A chess board replaying one of its real games, which ends in checkmate on move 11',
        text: 'One of its real games, against a program that plays like a 1200. On move 3 it took a pawn and gave an 89% chance that the queen would take back. It did, and the game ended in mate on move 11.',
      },
      {
        drawn: 'honest',
        ratio: 1.25,
        alt: 'Bars of games won at eight ratings, 95% or more for both engines, and under them the time for one move: 4.4 seconds for CogniMax, 0.03 for Stockfish',
        text: 'Stockfish, the dark bars, wins nearly every game too. Mine took about 4.4 seconds a move and Stockfish took 30 ms. Give them the same time and Stockfish wins at least as fast.',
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
    net: 'Wallet and payments',
    what: 'My class of more than 50 built one smart city app together. I led the team of three that made its wallet: PromptPay top-ups, transfers and payments.',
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
      {
        drawn: 'payments',
        ratio: 1.25,
        alt: 'A wallet with ฿100. A PromptPay QR code tops it up with 50, 20 goes to a friend, and 30 pays for the metro',
        text: 'You top up by scanning a real PromptPay QR code from the bank, send money to a friend, and pay for things like the metro. The metro and the insurance cards in the app are paid from this wallet.',
      },
      photo(
        'smartcity-financial/top-up',
        1425 / 1600,
        'The top-up screen, with a choice of amounts',
        'I wrote most of the wallet and the bank code. When two payments arrive at the same moment, the database adds them up, so both count. The class site is offline now, but the code is up.',
      ),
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
    net: '16 problems',
    what: 'Practice problems I wrote for the first-year Java class I mentored. Press run and it checks your code right away.',
    stack: stackOf('coding-challenges'),
    facts: [
      ['Problems', '16'],
      ['Always on', 'about $60 a month'],
      ['Off when nobody uses it', 'about $6 a month'],
    ],
    note: {
      head: 'What it runs on',
      text: 'A server that turns itself off after 30 minutes without a run.',
    },
    inside: [
      {
        drawn: 'problem',
        ratio: 1.25,
        alt: 'Six lines of JavaScript that should list the odd numbers up to n, with three tests under them',
        text: 'This one should list every odd number up to n, but it has a bug. Run it to see which test fails.',
        steps: ['Run it', 'Fix line 3', 'Break it again'],
        told: [
          'With n = 5 it leaves out the 5. Line 3 stops one step too early.',
          'All three tests pass. The 16 problems on the site check your code the same way.',
        ],
      },
      photo(
        'coding-challenges/cover',
        1440 / 900,
        'A problem called Generate Odd Numbers, open in the editor',
        'The class liked that the problems matched what they had just learned and what was on their quizzes. The server was off until someone opened a problem. That took it from about $60 a month to about $6.',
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
    net: 'Sets up a backend project',
    what: 'One command that sets up a backend project. About 30 to 40 students started their class projects with it.',
    stack: stackOf('create-adorex'),
    facts: [
      ['By hand', '10 to 20 minutes'],
      ['With this', 'one command'],
      ['Students on it', 'about 30 to 40'],
    ],
    note: { head: 'The command', text: 'npm create adorex' },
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
    net: 'A work tracker for teams',
    what: "What I'm building now, with friends. People plan small pieces of work and sign them off, and coding agents write the code.",
    stack: stackOf('uniloom'),
    facts: [
      ['Main contributors', '3, one is me'],
      ['Setup', 'two commands'],
      ['Status', 'in progress'],
    ],
    note: {
      head: 'The hard part',
      text: 'It moves fast. Managing it is really hard, and new developers suffer the most.',
    },
    inside: [
      {
        drawn: 'join',
        ratio: 1.25,
        alt: 'Four steps for someone new: open the invite link, ask to join and get a yes, run bun run setup, then bun run dev:local',
        text: 'I built the invite links and the setup, which is two commands on Windows, macOS or Linux. UniCorp is a group my friends made to try out what working at a company is like, with a proper PM and tickets.',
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
        text: 'Infinite scroll was a pain. Every new page shuffled the posts into different columns. I fixed it by giving each post a fixed column.',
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
    net: 'File hosting',
    what: 'Upload a file and get a link to it. Each file counts its views. You need an account for this one.',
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
    facts: [['Started', 'March 2024']],
    inside: [],
    empty: 'I never finished this one, so there are no pictures.',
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
