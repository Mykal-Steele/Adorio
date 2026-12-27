import { portfolioData } from '@/views/Portfolio/data/portfolio';

// A photo on the board. `at` is the point that has to stay in view when it's cut to a square.
export interface Photo {
  src: string;
  alt: string;
  at?: [x: number, y: number];
  // Only this part of it, from the left, from the top, and how wide, all in parts of its width
  cut?: [x: number, y: number, side: number];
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
};

export const works: Work[] = [
  {
    id: 'check-in-box',
    tools: 'ESP32, Express, Prisma, PostgreSQL, React',
    word: 'Check-in box',
    caption: 'Tap your card, you’re in. 2nd place at a KMUTT hackathon.',
    board: 'box',
    story: [
      {
        text: 'You tap your student card, it beeps twice, and you’re checked in to the class. Three of us built it in one hackathon week.',
        board: 'box-photo',
      },
      {
        text: 'I wrote all the code on the little board inside, and most of the backend and frontend. Managing the wires for the touch screen was the hard part. That, and the box. Gluing it together took the whole night.',
        board: 'box-inside',
      },
      {
        text: 'If it’s never seen your card, it shows a QR code. You sign up on your phone, and the box turns green by itself. It has four sounds, and in my code the one for no network is just called sad.',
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
    caption: 'Two people pay at once. Neither payment gets lost.',
    board: 'wallet',
    story: [
      {
        text: 'Our class of more than 50 built a smart city, and I led the three people who did its money. Two people pay from one wallet at the same moment. Both see 100, both take off 10, both write down 90. One payment is gone.',
        board: 'wallet-lost',
      },
      {
        text: 'So the code stopped doing the maths. It asks the database to take 10 off whatever is there, and the database does them one after the other.',
        board: 'wallet',
      },
      {
        text: 'You could top it up with real money, through a PromptPay QR code from SCB, a Thai bank. I read their developer docs from 0 to 100 and wrote a lot of tests just to understand the flow.',
        board: 'wallet-photo',
      },
    ],
    links: [{ label: 'See the code', href: `${github}CSC290-2025/backend` }],
  },
  {
    id: 'lazy-server',
    tools: 'Express, Azure, Piston, Next.js',
    word: 'Lazy server',
    caption: 'Ran my students’ code, slept in between. $60 a month became $6.',
    board: 'server',
    story: [
      {
        text: 'I mentored 18 first-years in Java, and I wanted their code checked right away instead of waiting for me. So I set up a machine that ran it. It cost about $60 a month and mostly sat there.',
        board: 'server-idle',
      },
      {
        text: 'Then I made it lazy. It woke up when someone opened a problem, and turned itself off after 30 minutes without a run. About $6 a month. If you were the first one, you waited 24 seconds.',
        board: 'server',
      },
      {
        text: 'There are 16 problems, made from what the class had just learned. The JavaScript ones run in your own browser, so they cost nobody anything.',
        board: 'server-odd',
      },
    ],
    links: [{ label: 'Try a problem', href: '/coding' }],
  },
  {
    id: 'class-bot',
    tools: 'Python, SQLite, Docker, Gemini',
    word: 'Class bot',
    caption: 'A Discord bot that knew our lectures. One night it banned “lol”.',
    board: 'bot',
    story: [
      {
        text: 'ChronoChunk answered questions about our classes. I built it on about 183 hours of lectures, and every answer said which minute or page it came from, so you could check it.',
        board: 'bot-source',
      },
      {
        text: 'It was also meant to learn from the day’s chats how to behave. One night it made up its own rules instead, and “lol”, “bro” and “lmao” were banned in our server. After that it answered my friends like a formal letter.',
        board: 'bot',
      },
      {
        text: 'So I made it need a real message from a real person before it writes a rule. If I built it again, I’d design the data handling first. At first I just kept patching.',
        board: 'bot-rule',
      },
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/ChronoChunk` }],
  },
  {
    id: 'chess-engine',
    tools: 'Python, PyTorch, pandas',
    word: 'Chess engine',
    caption: 'It guesses what you’ll play next. The knight on this page does it too.',
    board: 'chess',
    story: [
      {
        text: 'CogniMax doesn’t look for the best move. It guesses how a player like you will answer, and plays what works against that. That’s where the knight on this page got the idea.',
        board: 'chess-guess',
      },
      {
        text: 'After 4,120 games it looked like it beat Stockfish, the engine everyone measures theirs against. Then I looked at the clocks. Mine took about 4.4 seconds a move, and Stockfish took 0.03. Give both the same time, and mine doesn’t win any sooner.',
        board: 'chess',
      },
      {
        text: 'I built it as a research intern at KMUTT, in the IC2 Lab. What I took from it: write down the question and the goal before you run anything, and make sure someone else can run it again.',
        board: 'chess-notes',
      },
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/CogniMax` }],
  },
  {
    id: 'this-site',
    tools: 'Next.js, Express, MongoDB, Docker, Google Cloud',
    word: 'This site',
    caption: 'Five hosts in under two years. The free spare saved it.',
    board: 'site',
    story: [
      {
        text: 'In November 2026 my Azure access ended, and that’s where this site lived. I’d set up a free spare somewhere else, just in case. The spare ran the whole site. It ended up mattering more than I planned.',
        board: 'site-spare',
      },
      {
        text: 'A small program at Cloudflare checks every server every 5 minutes. Miss two checks and you’re out, pass two and you’re back. Then it emails me.',
        board: 'site-checks',
      },
      {
        text: 'It’s lived on Render, DigitalOcean, Azure and Northflank, and now it’s on Google Cloud in Singapore. Everything ships in one container, so moving means starting that one thing somewhere else.',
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

export const smalls: Small[] = [
  {
    id: 'uniloom',
    word: 'Uniloom',
    caption:
      'My friends and I made it. People plan, coding agents build. The invite links are mine.',
    tools: 'TypeScript, Hono, Prisma, PostgreSQL',
    goes: 'Code on GitHub',
    href: `${github}unishare-oss/uniloom`,
  },
  {
    id: 'create-adorex',
    word: 'create-adorex',
    caption: 'One command sets up a backend. It ends with “Good luck! XD”.',
    tools: 'TypeScript, Express, Prisma, SQLite',
    goes: 'Package on npm',
    href: 'https://www.npmjs.com/package/create-adorex',
  },
  {
    id: 'social',
    word: 'Social',
    caption: 'A feed for my class. A new photo doesn’t push the others around.',
    tools: 'Next.js, Express, MongoDB',
    goes: 'Opens the feed',
    href: '/social',
  },
  {
    id: 'hosting',
    word: 'Hosting',
    caption: 'Drop a file in, get a link out.',
    tools: 'Next.js, Express, MongoDB',
    goes: 'You need an account',
    href: '/hosting',
  },
  {
    id: 'rhythm-dots',
    word: 'Rhythm Dots',
    caption: 'A rhythm game. Miss once and it’s over. Try a small one on the board.',
    tools: 'React',
    goes: 'You need an account for the real one',
    href: '/rygame',
  },
  {
    id: 'cozytalk',
    word: 'CozyTalk',
    caption: 'You get matched with a stranger, and you talk. Our first mobile app.',
    tools: 'Flutter, Firebase',
    goes: 'Code on GitHub',
    href: `${github}CozyTalk/CozyTalk`,
  },
  {
    id: 'vexta',
    word: 'Vexta',
    caption: 'Your phone, as a camera for your computer.',
    tools: 'Flutter',
    goes: 'Code on GitHub',
    href: `${github}Mykal-Steele/Vexta`,
  },
  {
    id: 'mistbound',
    word: 'Mistbound',
    caption: 'A 2D game from 2024. It’s just movement and stuff.',
    tools: 'Unity',
    goes: 'Code on GitHub',
    href: `${github}Mykal-Steele/MistboundMain`,
  },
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
  hono: 'City wallet and Uniloom’s API run on it. The frontend gets its calls from the backend, with types, so the two never drift apart.',
  prisma:
    'My usual way to a database. Its “take 10 off” is what fixed the lost payments in City wallet.',
  postgresql:
    'City wallet, the check-in box and Uniloom run on it. One transaction makes sure nobody gets an account without a wallet.',
  sqlite: 'The class bot does its whole search inside it. create-adorex starts new projects on it.',
  mongodb:
    'This site’s database. Without a schema the data got messy, so I added Mongoose schemas and Zod checks.',
  docker: 'This site ships as one image, with Nginx, Express and Next.js in it.',
  nginx: 'The front door of this site. It sends /api to Express and the pages to Next.js.',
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

// `board` is what the board shows next to it
export const jobs = [
  {
    when: 'Since December 2026',
    what: 'Software engineer intern, Issa Compass',
    did: 'A visa services platform. I ship features and fixes to the web app, the iOS app and the dashboards, build backend APIs, and fix concurrency bugs in production.',
    board: 'passport',
  },
  {
    when: 'August to December 2026',
    what: 'Java mentor, KMUTT',
    did: '18 first-years. The ones who were stuck at the start wrote their own classes and objects by the end.',
    board: 'mentor',
  },
  {
    when: 'June and July 2026',
    what: 'Research intern, IC2 Lab at KMUTT',
    did: 'My own project, the chess engine that guesses. I planned every run and wrote it down so someone else can repeat it.',
    board: 'chess-guess',
  },
  {
    when: 'January to June 2026',
    what: 'Web development mentor, KMUTT',
    did: 'I taught Express, Prisma and SQLite in class, and graded about 60 students at their final hackathon.',
    board: 'create-adorex',
  },
  {
    when: 'Until 2028',
    what: 'Computer Science, KMUTT',
    did: 'I’m in my third year, in Bangkok. I also study business online.',
    board: 'box-stage',
  },
];

// What the line above the board says about each picture
export const labels: Record<string, [name: string, tools: string]> = {};
for (const { word, tools, board, story } of works)
  for (const name of [board, ...story.map((part) => part.board)]) labels[name] = [word, tools];
for (const { id, word, tools } of smalls) labels[id] = [word, tools];

export const profiles = [
  { id: 'github', label: 'GitHub, as Mykal-Steele', href: `${github}Mykal-Steele` },
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/oakaroo' },
];
