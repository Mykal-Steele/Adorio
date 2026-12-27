import { portfolioData } from '@/views/Portfolio/data/portfolio';

const github = 'https://github.com/';

export interface Link {
  label: string;
  href: string;
}
// Shown in the big circle: the round piece of the picture, in parts of its width and height
export interface Photo {
  src: string;
  x: number;
  y: number;
  r: number;
  see: string;
  said: string;
}
export interface Story {
  id: string;
  name: string;
  lead: string;
  notes: string[];
  act: string;
  links: Link[];
  photos?: Photo[];
}

// Told in the order they're best understood, from something you can hold to something you can't
export const stories: Story[] = [
  {
    id: 'check-in-box',
    name: 'Check-in box',
    lead: 'The big one is the card reader. The small one is your student card.',
    notes: [
      'Three of us built it in one week for the KMUTT IoT hackathon in January 2026, and it came 2nd. I wrote everything that runs inside the box.',
      'The hard part was the wires, and then the box itself. Gluing it together took the whole night.',
    ],
    act: 'Tap the card',
    links: [
      { label: 'Backend code', href: `${github}kmutt-iot-hackathon-group-8/backend` },
      { label: 'Frontend code', href: `${github}kmutt-iot-hackathon-group-8/frontend` },
    ],
    photos: [
      {
        src: '/projects/nfc-attendance/finished-box.webp',
        x: 0.5,
        y: 0.37,
        r: 0.49,
        see: 'See the box',
        said: 'The finished box. Our note is still on the lid.',
      },
      {
        src: '/projects/nfc-attendance/inside-case.webp',
        x: 0.58,
        y: 0.33,
        r: 0.42,
        see: 'Look inside it',
        said: 'And these are the wires.',
      },
    ],
  },
  {
    id: 'city-wallet',
    name: 'City wallet',
    lead: 'Two payments of 10, sent at the same moment, from a wallet with 100 in it.',
    notes: [
      'My class of more than 50 built a smart city together. I led the three people who did its money.',
      'If the code reads the balance, takes 10 off and writes it back, two payments can land on top of each other. So the database does the maths now, one payment after the other.',
    ],
    act: 'Send both',
    links: [{ label: 'See the code', href: `${github}CSC290-2025/backend` }],
    photos: [
      {
        src: '/projects/smartcity-financial/top-up.webp',
        x: 0.507,
        y: 0.36,
        r: 0.385,
        see: 'See the real page',
        said: 'Here you top up your metro card from the wallet.',
      },
    ],
  },
  {
    id: 'lazy-server',
    name: 'Lazy server',
    lead: 'The same server, two bills. On all month it cost about $60. Asleep until somebody needs it, about $6.',
    notes: [
      'It ran the Java exercises of the 18 first-years I mentored. It woke up when one of them opened a problem and went back to sleep after 30 minutes without a run.',
      'The catch is the wait. Waking up takes about 24 seconds.',
    ],
    act: 'Wake it up',
    links: [{ label: 'Try a problem', href: '/coding' }],
    photos: [
      {
        src: '/projects/coding-challenges/cover.webp',
        x: 0.55,
        y: 0.5,
        r: 0.31,
        see: 'See the page',
        said: 'One of the problems. They’re still on this site.',
      },
    ],
  },
  {
    id: 'class-bot',
    name: 'Class bot',
    lead: 'About 183 hours of my lectures, in a Discord bot you can ask. It answered with the exact minute or page, so you could check it.',
    notes: [
      'A recording is cut into pieces of about 75 seconds. One search looks for what you mean, another for the exact words you used. A piece that both of them find comes first.',
      'I patched it for too long before I fixed how it stores things. Next time I’d start there.',
    ],
    act: 'Ask it something',
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/ChronoChunk` }],
  },
  {
    id: 'chess-engine',
    name: 'Chess engine',
    lead: 'CogniMax is an engine that guesses what a player at your level will do next. For a moment it looked stronger than Stockfish.',
    notes: [
      'Then I looked at the clocks, and it was never a fair fight. When both get the same time, mine isn’t the stronger one.',
      'That’s the result, after 4,120 games. I did it as a research intern at the IC2 Lab at KMUTT.',
    ],
    act: 'Start the clocks',
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/CogniMax` }],
  },
];

export const homes = [
  { host: 'Render', when: 'Feb 2025', said: 'It started with one app, a feed for my class.' },
  { host: 'DigitalOcean', when: 'May 2026', said: 'A whole server to look after myself.' },
  {
    host: 'Azure',
    when: 'Aug 2026',
    said: 'My access ended in November, so everything had to move.',
  },
  {
    host: 'Northflank',
    when: 'Nov 2026',
    said: 'It was my free backup. Then it had to run the whole site.',
  },
  { host: 'Google Cloud', when: 'Dec 2026', said: 'In Singapore. It’s running here right now.' },
];

export const small = [
  {
    name: 'Uniloom',
    said: 'We plan the work, coding agents write it. I built the invite links.',
    href: `${github}unishare-oss/uniloom`,
  },
  {
    name: 'create-adorex',
    said: 'One command sets up a backend. It ends with “Good luck! XD”.',
    href: 'https://www.npmjs.com/package/create-adorex',
  },
  {
    name: 'Social',
    said: 'A feed for my class. It’s the first app I put on this site.',
    href: '/social',
  },
  {
    name: 'Hosting',
    said: 'Drop a file in, get a link out. You need an account.',
    href: '/hosting',
  },
  {
    name: 'Rhythm Dots',
    said: 'A rhythm game. Miss once and it’s over. You need an account.',
    href: '/rygame',
  },
  {
    name: 'CozyTalk',
    said: 'You get matched with a stranger, and you talk.',
    href: `${github}CozyTalk/CozyTalk`,
  },
  {
    name: 'Vexta',
    said: 'Your phone, as a camera for your computer.',
    href: `${github}Mykal-Steele/Vexta`,
  },
  {
    name: 'Mistbound',
    said: 'A 2D game from 2024. It’s just movement and stuff.',
    href: `${github}Mykal-Steele/MistboundMain`,
  },
];

// The first thing worth knowing. The rest of the story is on the skills page.
export function start(story: string) {
  // A sentence ends where a space follows, so the dot in Next.js isn't an end
  const [first, ...rest] = story.split('\n\n')[0].split(/(?<=[.!?])\s+/);
  let text = first;
  for (const line of rest) {
    if (text.length + line.length > 170) break;
    text += ` ${line}`;
  }
  return text;
}

// The stops go by shorter names than the projects do on the other pages
const here = (story: string) =>
  story
    .replace('Smart City, NFC Attendance, and', 'City wallet, the check-in box and')
    .replace('KMUTT started', 'my uni started');

// Which side of a website each one works on. The three in the middle work on both.
const both = ['TypeScript', 'JavaScript', 'Next.js'];
const front = ['React', 'Tailwind CSS', 'Figma'];
const known = portfolioData.skills.map(({ id, name, story }) => ({
  id,
  name,
  story: here(start(story)),
}));
export const skills = {
  behind: known.filter((k) => !both.includes(k.name) && !front.includes(k.name)),
  both: known.filter((k) => both.includes(k.name)),
  front: known.filter((k) => front.includes(k.name)),
};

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
    when: 'January to June 2026',
    what: 'Web development mentor, KMUTT',
    did: 'I taught Express, Prisma and SQLite in class, and graded about 60 students at their final hackathon.',
  },
  {
    when: 'Until 2028',
    what: 'Computer Science, KMUTT',
    did: 'Third year, in Bangkok. A business degree online next to it.',
  },
];

export const profiles: Link[] = [
  { label: 'GitHub', href: `${github}Mykal-Steele` },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/oakaroo' },
  { label: 'Resume', href: '/resume' },
];

export const mail = 'me@oakar.dev';
