import { projects, skillNotes, smaller } from '@/views/facts/facts';
import { portfolioData } from '@/views/Portfolio/data/portfolio';

export interface Part {
  text: string;
  picture?: { src: string; alt: string; w: number; h: number };
}

export interface Stop {
  // The machine on the table, and the address of the section
  spot: string;
  id: string;
  name: string;
  title: string;
  // Starts with the name of the project, or has it in it
  lead: string;
  tools: string;
  // What the machine says before it's running
  first: string;
  more: string;
  story: Part[];
  links: { label: string; href: string }[];
}

const github = 'https://github.com/';
const picture = (path: string, w: number, h: number, alt: string) => ({
  src: `/projects/${path}.webp`,
  w,
  h,
  alt,
});

// The question on the class bot’s screen, and the pieces of the lectures on the table. The answer
// comes from one of them.
export const asking = {
  pieces: ['Slide 12', 'Page 80', '1:40:40'],
  answer: 2,
  question: 'how is {1…9} stored?',
  reply: 'In blocks of 3: {1,2,3} {4,5,6} {7,8,9}',
  from: 'Lecture, 27 Aug 2026, at 1:40:40',
  says: 'It found that in the lecture, at 1:40:40.',
};

export const home: Stop = {
  spot: 'name',
  id: 'adorio',
  name: 'Adorio',
  title: 'I build backends, and the setup that keeps them running.',
  lead: 'I’m a third-year Computer Science student at KMUTT in Bangkok, and a software engineer intern at Issa Compass. I’m looking for my next internship from June 2027.',
  tools: 'Next.js, Express, MongoDB, Docker, Google Cloud',
  first:
    'This site has a main server and a spare. If you cut the main one’s cable, the spare takes over.',
  more: 'How this site runs',
  story: [
    {
      text: 'In November 2026 my Azure access ended, and that’s where this site lived. I’d already set up a free copy at Northflank, just in case, and that copy ran the whole site until I moved to Google Cloud in December.',
    },
    {
      text: 'The switch is a small program at Cloudflare. It checks every server every 5 minutes. A server that misses two checks gets no visitors until it passes two again. I get an email both times.',
    },
    {
      text: 'If a server stops in the middle of saving a post, the switch doesn’t send that post again. The first try may already be saved, and then it would show up twice.',
    },
    {
      text: 'The site has been on Render, DigitalOcean, Azure and Northflank, and now it’s on Google Cloud in Singapore. Everything ships in one container, so moving means starting that one container somewhere else.',
    },
    {
      text: 'I called it Adorio because I wanted a name that’s easy to find on search. It’s inspired by Arduino.',
    },
  ],
  links: [{ label: 'See the code', href: `${github}Mykal-Steele/Adorio` }],
};

export const stops: Stop[] = [
  {
    spot: 'checkin',
    id: 'nfc-attendance',
    name: 'NFC Attendance',
    title: 'Tap your card to check in',
    lead: 'NFC Attendance is a check-in box for classes. Three of us built it in one hackathon week, and it came 2nd.',
    tools: 'ESP32, Express, Prisma, PostgreSQL, React',
    first: 'The blue card is signed up. The red one is new.',
    more: 'How we built it',
    story: [
      {
        text: 'We made the box from white plastic sheet and a lot of hot glue. Gluing it all together took the whole night.',
        picture: picture(
          'nfc-attendance/finished-box',
          800,
          1067,
          'The finished white plastic box from above, with a touch screen and a buzzer in its slanted lid and pencil notes beside them',
        ),
      },
      {
        text: 'I wrote all the code on the board inside, and most of the backend and frontend. The hard part was managing the wires for the touch screen.',
        picture: picture(
          'nfc-attendance/inside-case',
          800,
          1062,
          'Inside the box: a tangle of coloured jumper wires between the lid and two breadboards',
        ),
      },
      {
        text: 'If the box has never seen your card, it shows a QR code. You sign up on your phone, and the screen turns green by itself.',
      },
      { text: 'It has four sounds. The one for no network is called sad in my code.' },
      {
        text: 'It came 2nd at the SIT IoT Hackathon at KMUTT in January 2026.',
        picture: picture(
          'nfc-attendance/runner-up',
          1080,
          720,
          'Four people on stage holding the first runner-up board',
        ),
      },
    ],
    links: [
      { label: 'Backend code', href: `${github}kmutt-iot-hackathon-group-8/backend` },
      { label: 'Frontend code', href: `${github}kmutt-iot-hackathon-group-8/frontend` },
    ],
  },
  {
    spot: 'wallet',
    id: 'smartcity-financial',
    name: 'Smart City wallet',
    title: 'The money part of a smart city app',
    lead: 'I led the team of three that built the Smart City wallet. It’s in an app my class of more than 50 made together. You top it up, send money, and pay for things like the metro.',
    tools: 'Hono, Prisma, PostgreSQL, React',
    first: 'Press the QR code to top up, or pay for something.',
    more: 'How we built it',
    story: [
      {
        text: 'You top up with a real PromptPay QR code from SCB, a Thai bank. That was the hard part. I read their developer docs and wrote a lot of tests just to understand the flow from 0 to 100.',
        picture: picture(
          'smartcity-financial/top-up',
          1425,
          1600,
          'The top-up page of the smart city wallet, with a balance and an amount to send',
        ),
      },
      {
        text: 'I split the work for the team and ran the meetings where we decided how transfers and the bank part work.',
      },
      {
        text: 'When two payments reach one wallet at the same moment, the database takes them one after the other, so both of them count.',
      },
      {
        text: 'A new user and their wallet are made together or not at all, so nobody ends up with an account and no wallet.',
      },
    ],
    links: [{ label: 'See the code', href: `${github}CSC290-2025/backend` }],
  },
  {
    spot: 'runner',
    id: 'coding-challenges',
    name: 'Coding Challenges',
    title: 'From $60 a month to $6',
    lead: 'Coding Challenges checked the Java code of the 18 first-years I mentored. The server behind it only turned on when somebody needed it.',
    tools: 'Express, Azure, Piston, Next.js',
    first: 'The server is off. It turns on when you run some code.',
    more: 'How I got the cost down',
    story: [
      {
        text: 'I wanted my students’ code checked right away instead of waiting for me. So I made 16 problems, and five of them follow the Java course.',
        picture: picture(
          'coding-challenges/cover',
          1440,
          900,
          'A coding problem with an editor beside it',
        ),
      },
      {
        text: 'Their code ran on a server at Azure. It cost about $60 a month, and most of the time nobody was using it.',
      },
      {
        text: 'So I made it turn on when someone opens a problem, and off after 30 minutes without a run. That took it down to about $6 a month. The first person to open a problem had to wait 24 seconds.',
      },
      { text: 'The JavaScript problems run right in your browser, so those cost nothing.' },
    ],
    links: [{ label: 'Try a problem', href: '/coding' }],
  },
  {
    spot: 'bot',
    id: 'chronochunk',
    name: 'ChronoChunk',
    title: 'A class bot that says where it found it',
    lead: 'ChronoChunk is my Discord bot. It answers questions from our own lectures, with the slide, the page or the minute, so anyone can check.',
    tools: 'Python, SQLite, Docker, Gemini',
    first: 'Ask it. The answer comes with the minute it’s from.',
    more: 'How it works',
    story: [
      {
        text: 'I gave it about 183 hours of lectures. I built it to say which minute or page each answer came from, so you can check it.',
        picture: picture(
          'chronochunk/simulation',
          2000,
          934,
          'The bot explaining how a file is split into blocks, with lecture timestamps as sources',
        ),
      },
      { text: 'My friends mostly use it to sum up a busy channel.' },
      {
        text: 'The hard part was how much there is to read. It was too much at once, and old topics kept coming back into answers.',
      },
      {
        text: 'Now everything’s in one SQLite database, every slide is described once, and a question reads only the parts it needs. Looking through 50,000 pieces takes about 0.05 s.',
      },
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/ChronoChunk` }],
  },
  {
    spot: 'race',
    id: 'cognimax',
    name: 'CogniMax',
    title: 'A chess engine that guesses the other player’s next move',
    lead: 'CogniMax guesses how a player at a given rating will answer, and picks the move that works best against that. Here it runs against Stockfish.',
    tools: 'Python, PyTorch, pandas',
    first: 'CogniMax gets 4.4 seconds a move, and Stockfish gets 0.03.',
    more: 'What I learned from it',
    story: [
      {
        text: 'Over 4,120 games it looked better than Stockfish. But mine had used about 4.4 seconds a move and Stockfish 0.03. When both get the same time, mine doesn’t win any sooner.',
      },
      {
        text: 'I built it as a research intern in the IC2 Lab at KMUTT, under Dr. Jonathan Hoyin Chan.',
      },
      {
        text: 'It taught me to write down the question and the goal before I run anything, and to make sure someone else can run it again.',
      },
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/CogniMax` }],
  },
];

export interface Bit {
  id: string;
  name: string;
  text: string;
  href: string;
  // Where a press on the name takes you
  goes: string;
}

const big = [home, ...stops].map((stop) => stop.id);

// The other projects, in the order they lie on the table
export const bits: Bit[] = [
  ...projects.filter(({ id }) => !big.includes(id)),
  ...smaller.map((one) => ({ ...one, id: one.name.toLowerCase().replaceAll(' ', '-') })),
].map(({ id, name, text, href = '', goes = '' }) => ({ id, name, text, href, goes }));

export const drawers = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map(
  (group) => ({
    group: group.replace('&', 'and').replace('Backend', 'backend').replace('Infra', 'infra'),
    skills: portfolioData.skills
      .filter((skill) => skill.group === group)
      .map(({ id, name, story }) => ({
        id,
        name,
        story: skillNotes[id] ?? story.split('\n\n')[0],
      })),
  }),
);
export const skillNames = drawers.flatMap((d) => d.skills.map((x) => x.name));

export const papers = portfolioData.certificates;
