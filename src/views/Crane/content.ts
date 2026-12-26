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
    said: 'Azure, August 2026. My access ended in November, and the site had to get out.',
  },
  {
    host: 'Northflank',
    when: 'November 2026',
    said: 'Northflank, November 2026. This was only the free spare. Then it ran the whole site.',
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
      'Three of us had one week. I wrote all the code on the board inside, and most of the backend and frontend.',
      'If it’s never seen your card, it shows a QR code. You sign up on your phone, and the box turns green by itself.',
    ],
    act: 'Tap a card',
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
    links: [{ label: 'See the code', href: `${github}CSC290-2025/backend` }],
  },
  {
    id: 'lazy-server',
    name: 'Lazy server',
    lead: 'It ran my students’ Java code. It cost about $60 a month and mostly sat there, so I let it sleep. That made it $6.',
    notes: [
      'It woke up when someone opened a problem and lay down again after 30 minutes without a run.',
      'The first one in had to wait 24 seconds. I mentored 18 first-years, and nobody had to wait for me anymore.',
    ],
    act: 'Wake it up',
    links: [{ label: 'Try a problem', href: '/coding' }],
  },
  {
    id: 'class-bot',
    name: 'Class bot',
    lead: 'ChronoChunk is a Discord bot I built on about 183 hours of our lectures. Every answer says which minute or page it came from.',
    notes: [
      'It also wrote its own rules from our chats. One night it banned “lol”, “bro” and “lmao” in our server.',
      'Now a rule needs a real message from a real person. Next time I’d design the data handling first.',
    ],
    act: 'Say lol',
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/ChronoChunk` }],
  },
  {
    id: 'chess-engine',
    name: 'Chess engine',
    lead: 'CogniMax guesses how a player like you will answer. At first it looked like it beat Stockfish. Then I looked at the clocks.',
    notes: [
      'Mine took about 4.4 seconds a move. Stockfish took 0.03. With the same time, Stockfish wins at least as fast.',
      'That’s the result, after 4,120 games. I did it as a research intern at the IC2 Lab at KMUTT.',
    ],
    act: 'Start the clocks',
    links: [
      { label: 'Read the report', href: '/cogni-report.html' },
      { label: 'See the code', href: `${github}Mykal-Steele/CogniMax` },
    ],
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
    caption: 'A feed for my class. New photos used to push the old ones around.',
    href: '/social',
  },
  { word: 'Hosting', caption: 'Drop a file in, get a link out.', href: '/hosting' },
  { word: 'Rhythm Dots', caption: 'One miss and it’s over.', href: '/rygame' },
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
function start(story: string) {
  const lines = story.split('\n\n')[0].match(/[^.!?]+[.!?]+(\s|$)/g) ?? [story];
  let text = lines[0];
  for (const line of lines.slice(1)) {
    if (text.length + line.length > 190) break;
    text += line;
  }
  return text.trim();
}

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
    .map(({ id, name, story }) => ({ id, name, story: start(story) })),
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
    did: '18 first-years. The ones who were stuck at the start wrote OOP on their own by the end.',
  },
  {
    when: 'June and July 2026',
    what: 'Research intern, IC2 Lab',
    did: 'I ran CogniMax, the chess engine, mostly on my own.',
  },
  {
    when: 'Until 2028',
    what: 'Computer Science, KMUTT',
    did: 'Third year, in Bangkok. A business degree online next to it.',
  },
];

export const profiles = [
  { label: 'GitHub', href: `${github}Mykal-Steele` },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/oakaroo' },
  { label: 'Resume', href: '/resume' },
];

export const mail = 'me@oakar.dev';
