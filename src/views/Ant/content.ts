import { portfolioData } from '@/views/Portfolio/data/portfolio';
import { certificates, community, jobs, projects, smaller } from '../facts/facts';

const github = 'https://github.com/';

export interface Home {
  host: string;
  when: string;
  // What you read when the plug goes there
  said: string;
}

export const homes: Home[] = [
  {
    host: 'Render',
    when: 'February 2025',
    said: 'Render, February 2025. The first host. It only had one app then, a feed for my class.',
  },
  {
    host: 'DigitalOcean',
    when: 'May 2026',
    said: 'DigitalOcean, May 2026. A whole server to look after.',
  },
  {
    host: 'Azure',
    when: 'August 2026',
    said: 'Azure, August 2026. My access ended in November, so everything had to move.',
  },
  {
    host: 'Northflank',
    when: 'November 2026',
    said: 'Northflank, November 2026. It was my free backup. Then it had to run the whole site.',
  },
  {
    host: 'Google Cloud',
    when: 'December 2026',
    said: 'Google Cloud, Singapore, December 2026. It’s running here right now.',
  },
];

// Names for the tape on the cable, in the same order as the jobs
export const tapes = [
  'Issa Compass',
  'Java mentor',
  'IC2 Lab',
  'Web mentor',
  'Hackathon',
  'Smart City',
];

export interface Room {
  id: string;
  name: string;
  lead: string;
  notes: [string, string];
  // The real thing, to look at up close
  photo: { label: string; src: string; wide: number; high: number; alt: string; note: string };
  // The one thing you can do there
  act: string;
  links: { label: string; href: string }[];
}

export const rooms: Room[] = [
  {
    id: 'check-in-box',
    name: 'Check-in box',
    lead: 'You tap your card on it to check in to class. It came 2nd at the KMUTT IoT hackathon in January 2026.',
    notes: [
      'Three of us built it in one week. I wrote all the code on the chip in the box, and most of the backend and frontend.',
      'When a card is new, the box shows a QR code. You sign up on your phone, and the box checks you in.',
    ],
    act: 'Tap a card',
    photo: {
      label: 'See the real box',
      src: '/projects/nfc-attendance/finished-box.webp',
      wide: 800,
      high: 1067,
      alt: 'A white plastic box from above, with a dark screen, a black buzzer and glue on every edge.',
      note: 'We cut it from plastic sheets and glued it together overnight.',
    },
    links: [
      { label: 'Backend code', href: `${github}kmutt-iot-hackathon-group-8/backend` },
      { label: 'Frontend code', href: `${github}kmutt-iot-hackathon-group-8/frontend` },
    ],
  },
  {
    id: 'city-wallet',
    name: 'City wallet',
    lead: 'I led the team of three that built the wallet for my class’s smart city app. You top up with PromptPay, send money, and pay for things like the metro.',
    notes: [
      'More than 50 of us made the app together. I wrote most of the wallet and the part that talks to the bank, SCB.',
      'When two payments come in at the same moment, the database takes them one after the other, so both count.',
    ],
    act: 'Send two payments at once',
    photo: {
      label: 'See the real wallet',
      src: '/projects/smartcity-financial/dashboard.webp',
      wide: 1600,
      high: 874,
      alt: 'The wallet page, with a balance, buttons to transfer and top up, and the last payments.',
      note: 'The wallet page. The money in it is made up.',
    },
    links: [{ label: 'See the code', href: `${github}CSC290-2025/backend` }],
  },
  {
    id: 'class-bot',
    name: 'Class bot',
    lead: 'ChronoChunk is a Discord bot for my classes, built on about 183 hours of our lectures. I built it to answer with the exact minute or page, so you can check it.',
    notes: [
      'My friends mostly use it to sum up a busy channel. The hard part was how much there is to read, and old topics kept coming back into answers.',
      'Now everything’s in one SQLite database, and a question reads only the parts it needs.',
    ],
    act: 'Ask it',
    photo: {
      label: 'See a real answer',
      src: '/projects/chronochunk/simulation.webp',
      wide: 2000,
      high: 934,
      alt: 'A Discord chat where the bot explains how a file is split into blocks and lists its sources.',
      note: 'The blue lines at the bottom are its sources: two textbook pages, and the lecture at 1:40:40 and 1:39:19.',
    },
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/ChronoChunk` }],
  },
  {
    id: 'coding-challenges',
    name: 'Coding Challenges',
    lead: 'Practice problems for the 18 first-years I mentored in Java. The server that ran their code cost about $60 a month. I made it turn itself off, and that took it down to about $6.',
    notes: [
      'It started when someone opened a problem, and stopped after 30 minutes without a run.',
      'The first student had to wait 24 seconds for it to start. After that, a run was checked right away.',
    ],
    act: 'Open a problem',
    photo: {
      label: 'See the real page',
      src: '/projects/coding-challenges/cover.webp',
      wide: 1440,
      high: 900,
      alt: 'A list of coding problems next to one that’s open, called Generate Odd Numbers.',
      note: 'You pick a problem, write the code and run it right there.',
    },
    links: [{ label: 'Try a problem', href: '/coding' }],
  },
  {
    id: 'chess-engine',
    name: 'Chess engine',
    lead: 'CogniMax is an engine that guesses what a player at a given rating will do next. It wins almost every game, but it takes far longer to think than Stockfish.',
    notes: [
      'Mine took about 4.4 seconds a move, and Stockfish took 0.03. Give both the same time, and Stockfish needs as many moves to win, or fewer.',
      'I ran 4,120 games for it as a research intern at the IC2 Lab at KMUTT.',
    ],
    act: 'Start the clocks',
    photo: {
      label: 'See a real chart',
      src: '/projects/cognimax/win-rate.webp',
      wide: 1600,
      high: 876,
      alt: 'A bar chart. Both engines win between 95 and 100 percent of their games at every level.',
      note: 'Both win almost every game, so I counted the moves. CogniMax had far more time here.',
    },
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/CogniMax` }],
  },
];

const short: Record<string, string> = {
  Uniloom: 'A work tracker for people and coding agents. I built the invite links and the setup.',
  'create-adorex': 'One command sets up a backend project. About 30 to 40 students used it.',
  Social: 'A feed for my class, and the first app on this site.',
  Hosting: 'Upload a file and get a link. You need an account.',
  CozyTalk: 'Our first mobile app. You get matched with a stranger and you talk.',
  Vexta: 'Use your phone as a camera for your computer.',
  'Rhythm Dots': 'A rhythm game in the browser. You need an account.',
  Mistbound: 'A 2D Unity game from 2024. Not complete.',
  ArchMaster: 'Exam prep for my computer architecture class.',
  Runway: 'My finance tracker, with a daily budget. You need an account.',
  'SCB API guides': 'How to use the bank’s DeepLink and Direct Debit APIs.',
};

// Everything that has no stop of its own. The site itself has the one with the hosts.
export const others = [...projects.filter(({ name }) => name in short), ...smaller].map(
  ({ name, href }) => ({ name, caption: short[name], href: href! }),
);

// The first thing worth knowing. The rest of the story is on the skills page.
export function start(story: string) {
  // A sentence ends where a space follows, so the dot in Next.js isn't an end
  const [first, ...rest] = story.split('\n\n')[0].split(/(?<=[.!?])\s+/);
  let text = first;
  for (const line of rest) {
    if (text.length + line.length > 190) break;
    text += ` ${line}`;
  }
  return text;
}

// The stops go by shorter names than the projects do on the other pages
const here = (story: string) =>
  story
    .replace('Smart City, NFC Attendance, and', 'City wallet, the check-in box and')
    .replace('KMUTT started', 'my uni started');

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
    .map(({ id, name, story }) => ({ id, name, story: here(start(story)) })),
}));

export const work = [
  ...jobs,
  {
    name: community.map(({ name }) => name).join(' and '),
    when: 'Since October 2025',
    text: 'I go to events by GDG on Campus KMUTT and GDG Cloud Bangkok. I became a Microsoft Student Ambassador in April 2026.',
  },
];

// The papers on the wall, with the picture of each one
export const papers = portfolioData.certificates.map(({ image, issuer, issued }, i) => ({
  ...certificates[i],
  from: [issuer, issued].filter(Boolean).join(', '),
  photo: {
    label: certificates[i].name,
    src: image.src,
    wide: image.width,
    high: image.height,
    alt: image.alt,
    note: certificates[i].text,
  },
}));

export const profiles = [
  { label: 'GitHub', href: `${github}Mykal-Steele` },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/oakaroo' },
  { label: 'Resume', href: '/resume' },
  { label: 'Other versions (v2.0)', href: 'https://concepts.oakar.dev' },
];

export const mail = 'me@oakar.dev';

// The pieces on the class bot's sheet, and the one that answers the question
export const asked = {
  pieces: ['Lecture 3', 'Slide 12', '41:20'],
  answer: 1,
  says: 'It found that on slide 12.',
};
