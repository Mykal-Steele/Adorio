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
        text: 'You could top it up with real money, through a PromptPay QR code from SCB. I read their developer docs from 0 to 100 and wrote a lot of tests just to understand the flow.',
        board: 'wallet-photo',
      },
    ],
    links: [{ label: 'See the code', href: `${github}CSC290-2025/backend` }],
  },
  {
    id: 'lazy-server',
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
    word: 'Class bot',
    caption: 'A Discord bot that knew our lectures. One night it banned “lol”.',
    board: 'bot',
    story: [
      {
        text: 'ChronoChunk answered questions about our classes. I built it on about 183 hours of lectures, and every answer said which minute or page it came from, so you could check it.',
        board: 'bot-source',
      },
      {
        text: 'It was also meant to learn from the day’s chats how to behave. One night it made up its own rules instead, and two of them banned “lol”, “bro” and “lmao” in our server. After that it answered my friends like a formal letter.',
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
    word: 'Chess engine',
    caption: 'It guesses your next move. Then I looked at the clocks.',
    board: 'chess',
    story: [
      {
        text: 'CogniMax doesn’t look for the best move. It guesses how a player like you will answer, and plays what works against that. That’s where the knight on this page got the idea.',
        board: 'chess-guess',
      },
      {
        text: 'At first it looked like it beat Stockfish. But mine took about 4.4 seconds a move, and Stockfish took 0.03. Give both the same time, and Stockfish wins at least as fast. That’s the result, after 4,120 games.',
        board: 'chess',
      },
      {
        text: 'I built it as a research intern at the IC2 Lab at KMUTT. What I took from it: write down the question and the goal before you run anything, and make sure someone else can run it again.',
        board: 'chess-notes',
      },
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/CogniMax` }],
  },
  {
    id: 'this-site',
    word: 'This site',
    caption: 'Five homes in under two years. The spare one saved it.',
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
  href: string;
}

export const smalls: Small[] = [
  {
    id: 'uniloom',
    word: 'Uniloom',
    caption: 'My friends and I plan the work, coding agents write it. I built the invite links.',
    href: `${github}unishare-oss/uniloom`,
  },
  {
    id: 'create-adorex',
    word: 'create-adorex',
    caption: 'One command sets up a backend. It ends with “Good luck! XD”.',
    href: 'https://www.npmjs.com/package/create-adorex',
  },
  {
    id: 'social',
    word: 'Social',
    caption: 'A feed for my class. A new photo doesn’t push the others around.',
    href: '/social',
  },
  {
    id: 'hosting',
    word: 'Hosting',
    caption: 'Drop a file in, get a link out.',
    href: '/hosting',
  },
  {
    id: 'rhythm-dots',
    word: 'Rhythm Dots',
    caption: 'A rhythm game. Miss once and it’s over. Try it on the board.',
    href: '/rygame',
  },
  {
    id: 'cozytalk',
    word: 'CozyTalk',
    caption: 'You get matched with a stranger, and you talk.',
    href: `${github}CozyTalk/CozyTalk`,
  },
  {
    id: 'vexta',
    word: 'Vexta',
    caption: 'Your phone, as a camera for your computer.',
    href: `${github}Mykal-Steele/Vexta`,
  },
  {
    id: 'mistbound',
    word: 'Mistbound',
    caption: 'A 2D game from 2024. It’s just movement and stuff.',
    href: `${github}Mykal-Steele/MistboundMain`,
  },
];

// The first thing worth knowing. The rest of the story is on the skills page.
function start(story: string) {
  // A sentence ends where a space follows, so the dot in Next.js isn't an end
  const [first, ...rest] = story.split('\n\n')[0].split(/(?<=[.!?])\s+/);
  let text = first;
  for (const line of rest) {
    if (text.length + line.length > 210) break;
    text += ` ${line}`;
  }
  return text;
}

// The projects go by shorter names here than on the other pages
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
    .map(({ id, name, story }) => ({ id: `skill-${id}`, name, story: here(start(story)) })),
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
  { id: 'github', label: 'GitHub', href: `${github}Mykal-Steele` },
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/oakaroo' },
];
