export interface Band {
  id: string;
  seconds: number;
  time: string;
  // What takes that long, read right after the time
  what: string;
  name: string;
  lines: string[];
  projects?: string[];
  links?: { label: string; href: string }[];
  photo?: { src: string; alt: string; wide: number; high: number; note?: string };
  demo: string;
  again?: string;
  paper: string;
  ink?: string;
}

const github = 'https://github.com/';
const month = 2_628_000;

export const bands: Band[] = [
  {
    id: 'wallet',
    seconds: 0,
    time: '0 s',
    what: 'between two payments to the same wallet',
    name: 'Smart City wallet',
    lines: [
      'The money part of a smart city app that my class of more than 50 built together. I led the team of three. You could top up with a real PromptPay code, send money and pay for things like the metro.',
      'Two payments can arrive at the same moment. If the code reads the balance, adds to it and writes it back, one of them can get lost. So I let the database do the adding.',
    ],
    projects: ['smartcity-financial'],
    links: [{ label: 'Code', href: `${github}CSC290-2025/backend` }],
    demo: 'pay',
    again: 'Pay twice at once',
    paper: '#ffffff',
  },
  {
    id: 'class-bot',
    seconds: 0.051,
    time: '0.05 s',
    what: 'to look through 50,000 pieces of our lectures',
    name: 'ChronoChunk',
    lines: [
      'A Discord bot for my classes. It read about 183 hours of lectures, and it answered with the slide, the page or the minute the answer came from, so anyone could check.',
      'My friends mostly use it to TL;DR a busy channel. The hard part was how much there was to read. I should have designed the data handling first.',
    ],
    projects: ['chronochunk'],
    links: [{ label: 'Code', href: `${github}Mykal-Steele/ChronoChunk` }],
    photo: {
      src: '/projects/chronochunk/simulation.webp',
      alt: 'The bot explains in Discord how a file is split into blocks and names two minutes of a lecture',
      wide: 2000,
      high: 934,
    },
    demo: 'search',
    again: 'Search again',
    paper: '#ffee4d',
  },
  {
    id: 'social',
    seconds: 0.1,
    time: '0.1 s',
    what: 'is how long a like waits for the next one',
    name: 'Social',
    lines: [
      'A feed for me and my classmates, with photos, likes and reply threads. It was the first app on oakar.dev.',
      'People tap a heart many times for fun. The page waits a tenth of a second, then sends all of it as one request.',
    ],
    projects: ['social'],
    links: [{ label: 'Open the feed', href: '/social' }],
    demo: 'like',
    paper: '#ffc02e',
  },
  {
    id: 'check-in-box',
    seconds: 1,
    time: 'Under 1 s',
    what: 'from tapping your card to being checked in',
    name: 'NFC Attendance',
    lines: [
      'A box you tap your card on to check in to class. It came 2nd at the KMUTT IoT hackathon in January 2026. Three of us built it in a week, and I wrote all the code inside the box.',
      'It has four sounds, so you know what happened without looking.',
    ],
    projects: ['nfc-attendance'],
    links: [
      { label: 'Backend code', href: `${github}kmutt-iot-hackathon-group-8/backend` },
      { label: 'Frontend code', href: `${github}kmutt-iot-hackathon-group-8/frontend` },
    ],
    demo: 'tap',
    again: 'Tap the card',
    paper: '#ff9330',
  },
  {
    id: 'chess-engine',
    seconds: 4.4,
    time: '4.4 s',
    what: 'for my chess engine to pick one move',
    name: 'CogniMax',
    lines: [
      'It guesses what a player at a given rating is likely to do, and plays the move that works best against that. It was my research internship at the IC2 Lab.',
      'Stockfish needs 0.03 seconds a move. Given the same time, Stockfish wins at least as fast. What I took from it: document everything, and write down a clear hypothesis before running anything.',
    ],
    projects: ['cognimax'],
    links: [{ label: 'Code', href: `${github}Mykal-Steele/CogniMax` }],
    demo: 'think',
    again: 'Think again',
    paper: '#ff6a45',
  },
  {
    id: 'coding-challenges',
    seconds: 24,
    time: '24 s',
    what: 'for a sleeping computer to wake up',
    name: 'Coding Challenges',
    lines: [
      'Practice problems for the 18 first-years I mentored in Java. Your code is checked right away. Running their code needed a computer that cost about $60 a month while it mostly did nothing.',
      'So I made it start when somebody opened a problem and turn itself off after 30 quiet minutes. That brought it down to about $6.',
    ],
    projects: ['coding-challenges'],
    links: [{ label: 'Try the problems', href: '/coding' }],
    demo: 'wake',
    paper: '#ff7fa8',
  },
  {
    id: 'spare',
    seconds: 300,
    time: '5 min',
    what: 'between two checks that my server is alive',
    name: 'The spare for oakar.dev',
    lines: [
      'A small program at Cloudflare asks my server if it’s there. When it misses two checks, visitors go to a free copy, and I get an email.',
      'In November 2026 my Azure access ended, and the free copy ran the whole site. That backup ended up mattering more than I planned.',
    ],
    links: [{ label: 'Code', href: `${github}Mykal-Steele/Adorio` }],
    demo: 'check',
    paper: '#cf8bff',
  },
  {
    id: 'create-adorex',
    seconds: 1200,
    time: '20 min',
    what: 'of setup that became one command',
    name: 'create-adorex',
    lines: [
      'It sets up a backend with Express, TypeScript, Prisma and SQLite. About 30 to 40 students started their class project with it.',
      'Students already knew npm create vite, so npm create adorex feels easy for them, and kind of premium.',
    ],
    projects: ['create-adorex'],
    links: [{ label: 'npm', href: 'https://www.npmjs.com/package/create-adorex' }],
    demo: 'setup',
    again: 'Run it again',
    paper: '#7f9bff',
  },
  {
    id: 'one-night',
    seconds: 36_000,
    time: 'One night',
    what: 'to glue the check-in box together',
    name: 'The same box, from the inside',
    lines: [
      'Managing all the wires for the touch screen was the hard part. And the box XD Gluing it all together took the whole night.',
      'You can still see the pencil notes on the lid.',
    ],
    photo: {
      src: '/projects/nfc-attendance/inside-case.webp',
      alt: 'Inside the box: a tangle of coloured wires, two breadboards and a cable',
      wide: 800,
      high: 1062,
    },
    demo: 'night',
    paper: '#0b1033',
    ink: '#fff3cf',
  },
  {
    id: 'uniloom',
    seconds: 259_200,
    time: '3 days',
    what: 'from the invite links to the two-command setup',
    name: 'Uniloom',
    lines: [
      'A work tracker for teams that build with coding agents, by UniCorp, a group my friends started. I made the invite links on 13 October 2026, and on the 16th the setup: two commands and the whole app runs, on Windows, macOS or Linux.',
    ],
    projects: ['uniloom'],
    links: [
      { label: 'Open Uniloom', href: 'https://loom.psstee.me/' },
      { label: 'Code', href: `${github}unishare-oss/uniloom` },
    ],
    photo: {
      src: '/projects/uniloom/cover.webp',
      alt: 'The first page of Uniloom',
      wide: 1440,
      high: 900,
    },
    demo: 'none',
    paper: '#12454a',
    ink: '#eafff4',
  },
  {
    id: 'hosting',
    seconds: 6 * month,
    time: '6 months',
    what: 'of keeping other people’s files online',
    name: 'Hosting',
    lines: [
      'You upload a file and get a link to it, and each file counts its views. It’s been up since June 2026.',
    ],
    projects: ['hosting'],
    links: [{ label: 'Open Hosting', href: '/hosting' }],
    demo: 'views',
    paper: '#2fb37c',
  },
  {
    id: 'five-homes',
    seconds: 22 * month,
    time: '22 months',
    what: 'online, on five different hosts',
    name: 'Adorio',
    lines: [
      'That’s oakar.dev: this portfolio and all my small apps under one domain. I build it, host it and deploy it myself. About 5 people use it regularly, and about 20 did when my class was on it.',
      'Format, lint, build and tests all have to pass before it deploys.',
    ],
    projects: ['adorio'],
    links: [
      { label: 'Open oakar.dev', href: 'https://oakar.dev' },
      { label: 'Code', href: `${github}Mykal-Steele/Adorio` },
    ],
    demo: 'homes',
    paper: '#c9ef8a',
  },
];

export const homes = [
  { name: 'Render', from: 0, when: 'February 2025' },
  { name: 'DigitalOcean', from: 15, when: 'May 2026' },
  { name: 'Azure', from: 18, when: 'August 2026' },
  { name: 'Northflank', from: 21, when: 'November 2026' },
  { name: 'Google Cloud', from: 22, when: 'December 2026' },
];

// The order they were in, for the picture beside the work list: months since August 2025
export const spans: Record<string, [number, number]> = {
  'Financial team lead, Smart City': [0, 5],
  'Hardware and backend, KMUTT IoT hackathon': [5, 5.4],
  'Web development mentor, KMUTT': [5, 11],
  'Research intern, IC2 Lab at KMUTT': [10, 12],
  'Java mentor, KMUTT': [12, 17],
  'Software engineer intern, Issa Compass': [16, 17],
};
