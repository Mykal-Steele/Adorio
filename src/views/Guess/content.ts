import { certificates, community, jobs as roles, smaller } from '@/views/facts/facts';
import { portfolioData } from '@/views/Portfolio/data/portfolio';

// A photo on the board. `at` is the point that has to stay in view when it's cut to a square.
export interface Photo {
  src: string;
  alt: string;
  at?: [x: number, y: number];
  // Only this part of it, from the left, from the top, and how wide, all in parts of its width
  cut?: [x: number, y: number, side: number];
  // All of it, on the dark board
  whole?: boolean;
}

export interface Part {
  text: string;
  // What the board shows while this part is read
  board: string;
}

export interface Work {
  id: string;
  word: string;
  caption: string;
  board: string;
  story: Part[];
  links: { label: string; href: string }[];
  // The main things it's made with
  tools: string;
}

const github = 'https://github.com/';

export const photos: Record<string, Photo> = {
  'box-photo': {
    src: '/projects/nfc-attendance/finished-box.webp',
    alt: 'The finished white plastic box from above, with a touch screen and a buzzer in its slanted lid and pencil notes beside them',
  },
  'box-inside': {
    src: '/projects/nfc-attendance/inside-case.webp',
    alt: 'Inside the box: a tangle of coloured jumper wires between the lid and two breadboards',
  },
  'box-stage': {
    src: '/projects/nfc-attendance/runner-up.webp',
    alt: 'The team on stage holding the first runner-up board',
  },
  'wallet-photo': {
    src: '/projects/smartcity-financial/top-up.webp',
    alt: 'The top-up page of the smart city wallet, with a balance, three places to send it and an amount',
    cut: [0.13, 0.225, 0.74],
  },
  ...Object.fromEntries(
    portfolioData.certificates.map(({ id, image }) => [
      `cert-${id}`,
      { src: image.src, alt: image.alt, whole: true },
    ]),
  ),
};

export const works: Work[] = [
  {
    id: 'check-in-box',
    tools: 'ESP32, Express, Prisma, PostgreSQL, React',
    word: 'Check-in box',
    caption: 'You tap your card on it to check in to class. It came 2nd at a KMUTT hackathon.',
    board: 'box',
    story: [
      {
        text: 'You tap your card, it beeps twice, and you’re checked in to the class. Three of us built it in one hackathon week.',
        board: 'box-photo',
      },
      {
        text: 'I wrote all the code on the board inside, and most of the backend and frontend. The hard part was managing the wires for the touch screen. Gluing the box together took the whole night.',
        board: 'box-inside',
      },
      {
        text: 'If it’s never seen your card, it shows a QR code. You sign up on your phone, and the box turns green by itself. It also has four sounds. The one for no network is called sad in my code.',
        board: 'box-new',
      },
      {
        text: 'It came 2nd at the KMUTT IoT hackathon in January 2026.',
        board: 'box-stage',
      },
    ],
    links: [
      { label: 'Backend code', href: `${github}kmutt-iot-hackathon-group-8/backend` },
      { label: 'Frontend code', href: `${github}kmutt-iot-hackathon-group-8/frontend` },
    ],
  },
  {
    id: 'city-wallet',
    tools: 'Hono, Prisma, PostgreSQL, React',
    word: 'City wallet',
    caption: 'The wallet in a smart city app. I led the team of three.',
    board: 'wallet',
    story: [
      {
        text: 'My class of more than 50 built a smart city app together, and I led the team of three that built the wallet. Everyone gets a wallet. You top it up, send money to other people, and pay for things like the metro.',
        board: 'wallet',
      },
      {
        text: 'You top up with a real PromptPay QR code from SCB, a Thai bank. That was the hard part. I read their developer docs and wrote a lot of tests just to understand the flow from 0 to 100.',
        board: 'wallet-photo',
      },
      {
        text: 'When two payments reach one wallet at the same moment, the database takes them one after the other, so both of them count.',
        board: 'wallet-queue',
      },
    ],
    links: [{ label: 'See the code', href: `${github}CSC290-2025/backend` }],
  },
  {
    id: 'code-runner',
    tools: 'Express, Azure, Piston, Next.js',
    word: 'Code runner',
    caption:
      'It checked my students’ Java code. I got the server from about $60 a month down to about $6.',
    board: 'server',
    story: [
      {
        text: 'I mentored 18 first-years in Java, and I wanted their code checked right away instead of waiting for me. So I made Coding Challenges. It has 16 problems, and five of them follow the Java course.',
        board: 'server-odd',
      },
      {
        text: 'Their code ran on a server at Azure. It cost about $60 a month, and most of the time nobody was using it.',
        board: 'server-idle',
      },
      {
        text: 'So I made it turn on when someone opens a problem, and off after 30 minutes without a run. That took it down to about $6 a month. The first person to open a problem had to wait 24 seconds.',
        board: 'server',
      },
    ],
    links: [{ label: 'Try a problem', href: '/coding' }],
  },
  {
    id: 'class-bot',
    tools: 'Python, SQLite, Docker, Gemini',
    word: 'Class bot',
    caption: 'ChronoChunk, a Discord bot that answers questions from our own lectures.',
    board: 'bot',
    story: [
      {
        text: 'ChronoChunk answers questions about our classes. I gave it about 183 hours of lectures, and built it to say which minute or page each answer came from, so you can check it.',
        board: 'bot-source',
      },
      {
        text: 'Every night it also learned from the day’s chats how to behave. One night it made up its own rules, and two of them banned “lol”, “bro” and “lmao”. After that it answered my friends like a formal letter.',
        board: 'bot',
      },
      {
        text: 'Now it needs a real message from a real person before it can write a rule. If I built it again, I’d plan the data handling first, because at the start I just kept patching.',
        board: 'bot-rule',
      },
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/ChronoChunk` }],
  },
  {
    id: 'chess-engine',
    tools: 'Python, PyTorch, pandas',
    word: 'Chess engine',
    caption: 'CogniMax guesses the other player’s next move, and plays against that.',
    board: 'chess',
    story: [
      {
        text: 'CogniMax guesses how a player at a given rating will answer, and plays what works against that. The knight on this page tries the same with what you’ll open next.',
        board: 'chess-guess',
      },
      {
        text: 'Over 4,120 games it looked better than Stockfish. But mine had used about 4.4 seconds a move and Stockfish 0.03. When both get the same time, mine doesn’t win any sooner.',
        board: 'chess',
      },
      {
        text: 'I built it as a research intern in the IC2 Lab at KMUTT. It taught me to write down the question and the goal before I run anything, and to make sure someone else can run it again.',
        board: 'chess-notes',
      },
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/CogniMax` }],
  },
  {
    id: 'this-site',
    tools: 'Next.js, Express, MongoDB, Docker, Google Cloud',
    word: 'This site',
    caption: 'Adorio, and the apps on it. I build it, host it and deploy it myself.',
    board: 'site',
    story: [
      {
        text: 'In November 2026 my Azure access ended, and that’s where this site lived. I’d already set up a free copy on another host, just in case, and that copy ran the whole site until I moved.',
        board: 'site-spare',
      },
      {
        text: 'A small program at Cloudflare checks every server every 5 minutes. A server that misses two checks gets no visitors until it passes two again. I get an email both times.',
        board: 'site-checks',
      },
      {
        text: 'It has been on Render, DigitalOcean, Azure and Northflank, and now it’s on Google Cloud in Singapore. Everything ships in one container, so moving means starting that one container somewhere else.',
        board: 'site',
      },
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/Adorio` }],
  },
];

export interface Small {
  id: string;
  word: string;
  caption: string;
  tools: string;
  // Where a press takes you
  goes: string;
  href: string;
}

// The words on the board, and what each is made with
const extra: Record<string, { id: string; tools: string; caption?: string }> = {
  CozyTalk: { id: 'cozytalk', tools: 'Flutter, Firebase' },
  Vexta: { id: 'vexta', tools: 'Flutter' },
  'Rhythm Dots': {
    id: 'rhythm-dots',
    tools: 'React',
    caption: 'A rhythm game in the browser. There’s a small one on the board.',
  },
  Mistbound: { id: 'mistbound', tools: 'Unity' },
  ArchMaster: { id: 'archmaster', tools: 'React' },
  Runway: { id: 'runway', tools: 'Next.js, Express, MongoDB' },
  'SCB API guides': { id: 'scb-guides', tools: 'Next.js' },
};

export const more: Small[] = [
  {
    id: 'uniloom',
    word: 'Uniloom',
    caption: 'A work tracker for teams that build with coding agents. I made the invite links.',
    tools: 'TypeScript, Hono, Prisma, PostgreSQL',
    goes: 'Code on GitHub',
    href: `${github}unishare-oss/uniloom`,
  },
  {
    id: 'create-adorex',
    word: 'create-adorex',
    caption: 'One command sets up a backend. About 30 to 40 students started with it.',
    tools: 'TypeScript, Express, Prisma, SQLite',
    goes: 'Package on npm',
    href: 'https://www.npmjs.com/package/create-adorex',
  },
  {
    id: 'social',
    word: 'Social',
    caption: 'A feed for me and my classmates, with photos, likes and replies.',
    tools: 'Next.js, Express, MongoDB',
    goes: 'Opens the feed',
    href: '/social',
  },
  {
    id: 'hosting',
    word: 'Hosting',
    caption: 'Upload a file and get a link to it.',
    tools: 'Next.js, Express, MongoDB',
    goes: 'You need an account',
    href: '/hosting',
  },
  ...smaller.map(({ name, text, href = '', goes = '' }) => ({
    word: name,
    caption: text,
    goes,
    href,
    ...extra[name],
  })),
];

// What he did with each of them. The longer stories are on the skills pages.
const notes: Record<string, string> = {
  typescript:
    'My main language. City wallet, the check-in box, Uniloom and this site are written in it.',
  javascript: 'It clicked when I got async and await. Now I use it for quick scripts.',
  java: 'My first language at uni. Two years later I taught it to 18 first-years.',
  python:
    'My first language ever, from before uni. The chess engine and the class bot are written in it.',
  sql: 'I write it by hand when I have to look deep into a server, to see if something really worked.',
  react:
    'My screens are built with it. It clicked when I started seeing components instead of just code.',
  nextjs:
    'This site runs on it. The feed gets its first page from the server, and the rest as you scroll.',
  tailwindcss: 'I used it for most of my sites, and moved them from version 3 to 4.',
  nodejs: 'It runs my Express backends. Publishing create-adorex taught me how npm packages work.',
  bun: 'What I reach for first now. Uniloom’s one-command setup and this site’s tests run on it.',
  express:
    'This site’s backend, the check-in box and create-adorex run on it. I taught it as a mentor too.',
  nestjs: 'The newest one for me. I’m building a small practice API with it.',
  hono: 'City wallet and Uniloom’s API run on it. The frontend gets its calls from the backend, with types, so both sides always agree.',
  prisma: 'My usual way to a database. City wallet, the check-in box and create-adorex use it.',
  postgresql:
    'City wallet, the check-in box and Uniloom run on it. One transaction makes sure nobody gets an account without a wallet.',
  sqlite: 'The class bot does its whole search inside it. create-adorex starts new projects on it.',
  mongodb:
    'This site’s database. Without a schema the data got messy, so I added Mongoose schemas and Zod checks.',
  docker: 'This site ships as one image, with Nginx, Express and Next.js in it.',
  nginx: 'It stands in front of this site and sends /api to Express and the pages to Next.js.',
  githubactions: 'Format, lint, build and tests all have to pass before this site deploys.',
  googlecloud:
    'This site runs on Cloud Run in Singapore. GitHub deploys to it with no key stored anywhere.',
  azure:
    'Most of my projects ran here until November 2026. A machine that did nothing cost $60 a month, so I made one that turns itself off.',
  cloudflare:
    'Every visit to this site comes through it. If the main server goes down, a small program there switches to the spare.',
  git: 'In every project. I once saved commits that weren’t on any branch, with a rebase.',
  linux: 'My laptop runs Arch, every day. Fixing broken boots taught me how the system starts.',
  swagger:
    'In the smart city, the other teams tried our wallet’s endpoints in it without having to ask us.',
  figma: 'I draw my sites in it before I build them.',
};

const groups: [group: string, title: string][] = [
  ['Languages', 'Languages'],
  ['Web & Backend', 'Web and backend'],
  ['Databases', 'Databases'],
  ['Tools & Infra', 'Tools and infra'],
];

export const skills = groups.map(([group, title]) => ({
  title,
  list: portfolioData.skills
    .filter((skill) => skill.group === group)
    .map(({ id, name, story }) => ({
      id: `skill-${id}`,
      name,
      story: notes[id] ?? story.split('\n\n')[0],
    })),
}));

// What the board shows next to each
const beside = [
  'passport',
  'mentor',
  'chess-guess',
  'create-adorex',
  'box-stage',
  'wallet',
  'degree',
];
export const jobs = roles.map((job, i) => ({ ...job, board: beside[i] }));

export const papers = [
  ...certificates.map((x, i) => ({ ...x, board: `cert-${portfolioData.certificates[i].id}` })),
  ...community.map((x) => ({ ...x, board: 'meetup' })),
];

// What the line above the board says about each picture
export const labels: Record<string, [name: string, tools: string]> = {};
for (const { word, tools, board, story } of works)
  for (const name of [board, ...story.map((part) => part.board)]) labels[name] = [word, tools];
for (const { id, word, tools } of more) labels[id] = [word, tools];
for (const { name, board } of jobs) labels[board] ??= [name.split(',')[0], ''];
for (const { name, board } of papers) labels[board] = [board === 'meetup' ? 'Community' : name, ''];

export const profiles = [
  { id: 'github', label: 'GitHub', href: `${github}Mykal-Steele` },
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/oakaroo' },
  { id: 'versions', label: 'Other versions (v1.1)', href: 'https://concepts.oakar.dev' },
];
