import { certificates, projects, smaller } from '@/views/facts/facts';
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
    lead: 'You tap your card on it and you’re checked in for class. The big circle is the box, the small one is the card.',
    notes: [
      'Three of us built it in one week for the KMUTT IoT hackathon in January 2026, and it came 2nd. I wrote everything that runs inside the box.',
      'The hard part was the wires, and then the box itself. Gluing it together took us the whole night.',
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
        said: 'The wires inside.',
      },
    ],
  },
  {
    id: 'smart-city-wallet',
    name: 'Smart City wallet',
    lead: 'I led the team of three that built the wallet for a smart city app: PromptPay top-ups, transfers and payments.',
    notes: [
      'My class of more than 50 made the whole app together.',
      'If two payments arrive at the same moment, the database takes them one after the other, so both of them count.',
    ],
    act: 'Top up 50 baht',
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
    id: 'coding-challenges',
    name: 'Coding Challenges',
    lead: 'Java practice for the 18 first-years I mentored. The server that ran their code went from about $60 a month to about $6.',
    notes: [
      'At first it was on all the time. Then I made it start when somebody opened a problem, and turn off after 30 minutes without a run.',
      'The first person had to wait about 24 seconds until it was on.',
    ],
    act: 'Start the server',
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
    lead: 'ChronoChunk is a Discord bot that knew about 183 hours of my lectures. Every answer came with the exact minute or page, so you could check it.',
    notes: [
      'A recording is cut into pieces of about 75 seconds. One search looks for what you mean, another for the exact words you used. A piece that both of them find comes first.',
      'At first I kept patching problems. I should have designed the data handling first.',
    ],
    act: 'Ask it something',
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/ChronoChunk` }],
  },
  {
    id: 'chess-engine',
    name: 'Chess engine',
    lead: 'CogniMax is my research project, an engine that guesses what a player at a given rating will do next, and picks the move that works best against that.',
    notes: [
      'It won in fewer moves than Stockfish, but it also had much more time for each move. With the same time, mine isn’t stronger.',
      'I ran 4,120 games for it as a research intern at the IC2 Lab at KMUTT.',
    ],
    act: 'Start the clocks',
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/CogniMax` }],
  },
];

export const homes = [
  { host: 'Render', when: 'Feb 2025', said: 'It only had one app then, a feed for my class.' },
  { host: 'DigitalOcean', when: 'May 2026', said: 'My own server, which I set up myself.' },
  {
    host: 'Azure',
    when: 'Aug 2026',
    said: 'My access ended in November, so everything had to move.',
  },
  {
    host: 'Northflank',
    when: 'Nov 2026',
    said: 'My free backup, which ran the whole site for a while.',
  },
  { host: 'Google Cloud', when: 'Dec 2026', said: 'In Singapore. It runs here now.' },
];

// Everything without a stop of its own, a hole in the dial for each
const told = ['nfc-attendance', 'smartcity-financial', 'coding-challenges', 'chronochunk'];
const short: Record<string, string> = {
  Uniloom: 'A work tracker for teams that build with coding agents. I made the invite links.',
  'create-adorex': 'One command sets up a backend. About 30 to 40 students started with it.',
  Social: 'A feed for me and my classmates. The first app on this site.',
  Hosting: 'Upload a file and get a link to it. You need an account.',
  CozyTalk: 'A mobile app. You get matched with a stranger and you talk.',
  Vexta: 'Lets you use your phone as a camera for your computer.',
  'Rhythm Dots': 'A rhythm game in the browser. You need an account.',
  Mistbound: 'A 2D Unity game from 2024. It’s just movement and stuff.',
  ArchMaster: 'Exam prep for my computer architecture class.',
  Runway: 'My finance tracker, with a daily budget. You need an account.',
  'SCB API guides': 'How to use the bank’s payment APIs, written for the Smart City class.',
};
export const small = [
  ...projects.filter(({ id }) => ![...told, 'cognimax', 'adorio'].includes(id)),
  ...smaller,
].map(({ name, text, href }) => ({ name, said: short[name] ?? text, href: href! }));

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
    .replace('Smart City, NFC Attendance, and', 'the wallet, the check-in box and')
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

// Where the name stands on each certificate, from its left and its top
const names: Record<string, [number, number]> = {
  'isc2-cc': [0.5, 0.38],
  'google-it-support': [0.37, 0.39],
  'java-programming-i': [0.48, 0.26],
  'python-crash-course': [0.21, 0.41],
  'meta-coding-interview': [0.23, 0.41],
  msa: [0.2, 0.35],
  'ef-set-english': [0.5, 0.29],
};
export const papers = certificates.map((fact, i) => {
  const { id, image } = portfolioData.certificates[i];
  const { src, width, height } = image;
  return { ...fact, photo: { src, wide: width, high: height }, read: names[id] };
});

export const profiles: Link[] = [
  { label: 'GitHub', href: `${github}Mykal-Steele` },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/oakaroo' },
  { label: 'Resume', href: '/resume' },
  { label: 'Other versions (v2.0)', href: 'https://concepts.oakar.dev' },
];

export const mail = 'me@oakar.dev';
