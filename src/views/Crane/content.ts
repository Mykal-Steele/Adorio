import { portfolioData } from '@/views/Portfolio/data/portfolio';

const github = 'https://github.com/';

export interface Home {
  host: string;
  when: string;
  // What you read when you set it down there
  said: string;
}

export const homes: Home[] = [
  {
    host: 'Render',
    when: 'February 2025',
    said: 'Render, February 2025. The first home. It only had one app in it, a feed for my class.',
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
  {
    host: 'Next',
    when: 'June 2027',
    said: 'You’re early, but I like it. I’m free from June 2027.',
  },
];

export interface Room {
  id: string;
  name: string;
  lead: string;
  notes: [string, string];
  // The real thing, to look at up close
  photo: { label: string; src: string; wide: number; high: number; alt: string; note: string };
  // The one thing you can do in there
  act: string;
  links: { label: string; href: string }[];
}

export const rooms: Room[] = [
  {
    id: 'check-in-box',
    name: 'Check-in box',
    lead: 'Tap your student card, it beeps twice, and you’re in class. It came 2nd at the KMUTT IoT hackathon in January 2026.',
    notes: [
      'Three of us had one week. I wrote all the code on the chip in the box, and most of the backend and frontend.',
      'If it’s never seen your card, it shows a QR code. You sign up on your phone, and the box turns green by itself.',
    ],
    act: 'Tap a card',
    photo: {
      label: 'See the real box',
      src: '/projects/nfc-attendance/finished-box.webp',
      wide: 800,
      high: 1067,
      alt: 'A white plastic box from above, with a dark screen, a black buzzer and glue on every edge.',
      note: 'Plastic sheets, a lot of glue, and the word “slanted” still on it in pencil.',
    },
    links: [
      { label: 'Backend code', href: `${github}kmutt-iot-hackathon-group-8/backend` },
      { label: 'Frontend code', href: `${github}kmutt-iot-hackathon-group-8/frontend` },
    ],
  },
  {
    id: 'city-wallet',
    name: 'City wallet',
    lead: 'Two people pay 10 from one wallet at the same moment. Both see 100, both write down 90, and one payment is gone.',
    notes: [
      'So the code stopped doing the maths. The database takes 10 off whatever is there, one payment after the other.',
      'More than 50 of us built a smart city in class. I led the three people who did its money.',
    ],
    act: 'Pay twice at once',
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
    id: 'lazy-server',
    name: 'Lazy server',
    lead: 'It ran my students’ Java code. It cost about $60 a month and mostly sat there, so I let it sleep. That made it $6.',
    notes: [
      'It woke up when someone opened a problem, and lay down again after 30 minutes without a run.',
      'So the first student in had to wait 24 seconds for it. There were 18 of them, first-years I mentored in Java.',
    ],
    act: 'Wake it up',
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
    id: 'class-bot',
    name: 'Class bot',
    lead: 'ChronoChunk is a Discord bot I built on about 183 hours of our lectures. It answered with the exact minute or page, so you could check it.',
    notes: [
      'It also wrote its own rules from our chats. One night it banned “lol”, “bro” and “lmao” in our server.',
      'Now it can’t make a rule unless it points to a message somebody really sent.',
    ],
    act: 'Say lol',
    photo: {
      label: 'See a real answer',
      src: '/projects/chronochunk/simulation.webp',
      wide: 2000,
      high: 934,
      alt: 'A Discord chat where the bot explains how a file is split into blocks and lists its sources.',
      note: 'Look at the blue lines at the bottom. They’re two textbook pages, and the lecture at 1:40:40 and 1:39:19.',
    },
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/ChronoChunk` }],
  },
  {
    id: 'chess-engine',
    name: 'Chess engine',
    lead: 'CogniMax is an engine that guesses what a player at your level will do next. At first it looked like it beat Stockfish. Then I looked at the clocks.',
    notes: [
      'Mine took about 4.4 seconds a move, and Stockfish took 0.03. Give both the same time, and Stockfish needs as many moves to win, or fewer.',
      'That’s the result, after 4,120 games. I did it as a research intern at the IC2 Lab at KMUTT.',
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

export const crates = [
  {
    word: 'Uniloom',
    caption: 'We plan the work, coding agents write it. I built the invite links.',
    href: `${github}unishare-oss/uniloom`,
  },
  {
    word: 'create-adorex',
    caption: 'One command sets up a backend. Ends with “Good luck! XD”.',
    href: 'https://www.npmjs.com/package/create-adorex',
  },
  {
    word: 'Social',
    caption: 'A feed for my class. It’s the first app I put on this site.',
    href: '/social',
  },
  {
    word: 'Hosting',
    caption: 'Drop a file in, get a link out. You need an account.',
    href: '/hosting',
  },
  {
    word: 'Rhythm Dots',
    caption: 'A rhythm game. Miss once and it’s over. You need an account.',
    href: '/rygame',
  },
  {
    word: 'CozyTalk',
    caption: 'You get matched with a stranger, and you talk.',
    href: `${github}CozyTalk/CozyTalk`,
  },
  {
    word: 'Vexta',
    caption: 'Your phone, as a camera for your computer.',
    href: `${github}Mykal-Steele/Vexta`,
  },
  {
    word: 'Mistbound',
    caption: 'A 2D game from 2024. It’s just movement and stuff.',
    href: `${github}Mykal-Steele/MistboundMain`,
  },
];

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

// The rooms go by shorter names than the projects do on the other pages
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

export const jobs = [
  {
    when: 'Since December 2026',
    what: 'Software engineer intern, Issa Compass',
    did: 'A visa services platform. I ship features and fixes, build backend APIs and fix concurrency bugs in production.',
  },
  {
    when: 'August to December 2026',
    what: 'Java mentor, KMUTT',
    did: '18 first-years. The ones who were stuck at the start wrote their own classes and objects by the end.',
  },
  {
    when: 'June and July 2026',
    what: 'Research intern, IC2 Lab',
    did: 'I ran CogniMax, the chess engine, mostly on my own.',
  },
  {
    when: 'Until 2028',
    what: 'Computer Science, KMUTT',
    did: 'I’m in my third year, in Bangkok. I also study business online.',
  },
];

export const profiles = [
  { label: 'GitHub', href: `${github}Mykal-Steele` },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/oakaroo' },
  { label: 'Resume', href: '/resume' },
];

export const mail = 'me@oakar.dev';
