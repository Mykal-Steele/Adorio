// The ten projects: what's true about each one, and the panels that tell what went wrong.
import * as bot from './scenes/bot';
import * as box from './scenes/box';
import * as chess from './scenes/chess';
import * as rest from './scenes/rest';
import * as runner from './scenes/runner';
import * as spare from './scenes/spare';
import * as wallet from './scenes/wallet';

export interface Photo {
  src: string;
  alt: string;
  wide: number;
  high: number;
}
export interface Cell {
  // A drawing, and a second one for phones when the first is too wide for them
  art?: string[];
  photo?: Photo;
  says?: string;
  list?: [string, string][];
  // First and last grid line of twelve columns, and how far it hangs below the row
  at: [number, number];
  drop?: number;
  // Words next to the picture and not under it
  beside?: boolean;
  // Something hangs out of the bottom of the drawing, so the words start lower
  spills?: boolean;
}
export interface Row {
  // Where something goes wrong
  dark?: boolean;
  cells: Cell[];
}
export interface Story {
  id: string;
  name: string;
  // For the list at the top
  short: string;
  what: string;
  part: string;
  made: string[];
  links: { label: string; href: string }[];
  rows: Row[];
}

const github = 'https://github.com/';
const both = (draw: (tall?: boolean) => string) => [draw(), draw(true)];

export const stories: Story[] = [
  {
    id: 'nfc-attendance',
    name: 'NFC Attendance',
    short: 'Check in to class with a card',
    what: 'A box you tap your card on to check in to class. It came 2nd at a KMUTT hackathon in January 2026.',
    part: 'We were a team of three. I wrote all the code inside the box, and most of the server and the website.',
    made: ['ESP32', 'TypeScript', 'Express', 'Prisma', 'PostgreSQL', 'React', 'Tailwind CSS'],
    links: [
      { label: 'Server code', href: `${github}kmutt-iot-hackathon-group-8/backend` },
      { label: 'Box and website code', href: `${github}kmutt-iot-hackathon-group-8/frontend` },
      { label: 'The website', href: 'https://frontend-six-chi-19.vercel.app' },
    ],
    rows: [
      {
        cells: [
          {
            art: both(box.parts),
            says: 'We had one week, and 2,000 baht for all the parts.',
            at: [1, 13],
          },
        ],
      },
      {
        dark: true,
        cells: [
          {
            art: [box.loose()],
            says: 'The hardest part for me was the wires. The touch screen alone needs a whole bunch of them, and they all had to fit in the box.',
            at: [1, 7],
            spills: true,
          },
          {
            art: [box.glueNight()],
            says: '“And the box XD Gluing it all together took the whole night.”',
            at: [7, 13],
            drop: 1,
          },
        ],
      },
      {
        cells: [
          {
            art: [box.tapped()],
            says: 'You tap your card, the box asks the server who you are, and the screen turns green. A second tap doesn’t count twice. If it’s never seen the card, it shows a QR code to sign up with.',
            at: [1, 8],
          },
          {
            photo: {
              src: '/projects/nfc-attendance/finished-box.webp',
              alt: 'The finished white box from above, with a dark touch screen, a buzzer, thick glue and pencil marks.',
              wide: 800,
              high: 1067,
            },
            says: 'The real box, with the glue and the pencil marks still on it.',
            at: [8, 13],
            drop: 1,
          },
        ],
      },
    ],
  },
  {
    id: 'chronochunk',
    name: 'ChronoChunk',
    short: 'A Discord bot for my classes',
    what: 'A Discord bot for my KMUTT classes. It sums up long chats and writes study guides, and it was built to answer course questions from our own lectures.',
    part: 'Solo. I built the search, the study mode, the sync that collects our class material, and the server it runs on.',
    made: ['Python', 'discord.py', 'SQLite', 'sqlite-vec', 'Gemini', 'Docker', 'Google Cloud'],
    links: [{ label: 'Code on GitHub', href: `${github}Mykal-Steele/ChronoChunk` }],
    rows: [
      {
        cells: [
          {
            art: both(bot.chat),
            says: 'A busy channel, hours of lectures and a pile of slides. That’s way more than the model can take in at once.',
            at: [1, 13],
          },
        ],
      },
      {
        dark: true,
        cells: [
          {
            art: [bot.everything()],
            says: 'So old topics kept coming back.',
            at: [1, 6],
          },
          {
            art: [bot.again()],
            says: 'And the bot repeated itself. At first I kept patching each problem.',
            at: [6, 13],
            drop: 2,
          },
        ],
      },
      {
        cells: [
          {
            says: 'What fixed it was putting everything in SQLite, describing each slide once and saving it, and having the bot read only as much of a channel as the question needs.',
            at: [1, 13],
          },
          {
            art: both(bot.lectures),
            says: 'For course questions I cut about 183 hours of lectures into pieces of about 75 seconds. The bot searched them by meaning and by word, then said which minute the answer was in.',
            at: [1, 13],
          },
          {
            photo: {
              src: '/projects/chronochunk/simulation.webp',
              alt: 'The bot explaining in Discord how a file is split into blocks, with the lecture times 1:40:40 and 1:39:19 as sources.',
              wide: 2000,
              high: 934,
            },
            says: 'A real answer. The lecture times it used are in it.',
            at: [3, 13],
          },
        ],
      },
    ],
  },
  {
    id: 'coding-challenges',
    name: 'Coding Challenges',
    short: 'Practice for a Java class',
    what: 'Practice problems for the Java class I mentored. You write the code in the browser and it’s checked right away.',
    part: 'Solo. I wrote the 16 problems and their tests, the editor page, and the runner for Java and Python.',
    made: ['TypeScript', 'Next.js', 'Express', 'CodeMirror', 'Piston', 'Java', 'Python', 'Azure'],
    links: [{ label: 'Open the problems', href: '/coding' }],
    rows: [
      {
        cells: [
          {
            art: both(runner.idle),
            says: 'Java and Python have to run on a server somewhere. My first setup on Azure was always on, also when nobody was using it.',
            at: [1, 13],
          },
        ],
      },
      {
        dark: true,
        cells: [
          {
            art: [runner.stacks()],
            says: "That cost about $60 a month for a computer that sat there doing nothing.\n“I had to design it so running it 24/7 doesn't make me go bankrupt lol, and find a way to make it work cheap.”\nThe small pile is what it cost after I changed it. About $6.",
            at: [1, 13],
            beside: true,
          },
        ],
      },
      {
        cells: [
          {
            art: both(runner.waking),
            says: 'I kept one computer and left it off. Opening a problem turned it on, and the page told you how long that takes.',
            at: [1, 8],
          },
          {
            art: [runner.asleep()],
            says: 'After 30 minutes without a run, it turned itself off again.',
            at: [8, 13],
            drop: 1,
          },
          {
            photo: {
              src: '/projects/coding-challenges/cover.webp',
              alt: 'The list of problems, with Generate Odd Numbers open in the editor.',
              wide: 1440,
              high: 900,
            },
            says: 'The problems and the editor.',
            at: [2, 11],
          },
        ],
      },
    ],
  },
  {
    id: 'adorio',
    name: 'Adorio',
    short: 'My own site, and its backup',
    what: 'My own site, oakar.dev, and the apps on it. It’s been running since February 2025.',
    part: 'Solo. I built the backend, the frontend and the login, and I host and deploy all of it.',
    made: [
      'TypeScript',
      'Next.js',
      'Express',
      'MongoDB',
      'Docker',
      'Nginx',
      'Google Cloud',
      'Cloudflare',
      'GitHub Actions',
    ],
    links: [
      { label: 'Code on GitHub', href: `${github}Mykal-Steele/Adorio` },
      { label: 'Open oakar.dev', href: '/' },
    ],
    rows: [
      {
        cells: [
          {
            art: both(spare.both),
            says: 'The site ran on Azure. I also kept a free copy on Northflank, in case the main server ever went down.',
            at: [1, 13],
          },
        ],
      },
      {
        dark: true,
        cells: [
          {
            art: [spare.gone()],
            says: 'In November 2026 my Azure access ended, so the main server was gone.',
            at: [1, 7],
            drop: 1,
          },
          {
            art: [spare.carrying()],
            says: 'The free copy ran the whole site. “That backup ended up mattering more than I planned.”',
            at: [8, 12],
          },
        ],
      },
      {
        cells: [
          {
            art: both(spare.switching),
            says: 'It’s on Google Cloud now, and the free copy is the backup again. A small program at Cloudflare checks the server every five minutes. After two failed checks it sends everyone to the backup, and it emails me.',
            at: [1, 13],
          },
          {
            list: [
              ['Render', 'February 2025'],
              ['DigitalOcean', 'May 2026'],
              ['Azure', 'August 2026'],
              ['Northflank', 'November 2026'],
              ['Google Cloud', 'December 2026'],
            ],
            says: 'Every place the site has lived, and when it moved in.',
            at: [1, 6],
          },
          {
            photo: {
              src: '/projects/adorio/cover.webp',
              alt: 'An older home page of oakar.dev, laid out like a code editor.',
              wide: 1440,
              high: 900,
            },
            says: 'An older home page of oakar.dev.',
            at: [6, 13],
          },
        ],
      },
    ],
  },
  {
    id: 'smartcity-financial',
    name: 'Smart City wallet',
    short: 'Payments in a class project of 50',
    what: 'The wallet of a smart city that more than 50 students built as one class project. You paid for things like the metro with it.',
    part: 'I led the team of three. I built the wallet, the transfers, and the top-ups through the bank, SCB.',
    made: ['TypeScript', 'Hono', 'Prisma', 'PostgreSQL', 'React', 'Zod', 'Swagger', 'SCB API'],
    links: [{ label: 'Code on GitHub', href: `${github}CSC290-2025/backend` }],
    rows: [
      {
        cells: [
          {
            art: both(wallet.together),
            says: 'Two payments can reach the same wallet at the same moment. This one has 100 baht in it, and 100 and 50 are on their way.',
            at: [1, 13],
          },
        ],
      },
      {
        dark: true,
        cells: [
          {
            art: [wallet.overwritten()],
            says: 'If both read the balance first, both see 100. One writes 200, then the other writes 150 on top of it.\nThe wallet should have 250 now, and 100 baht is lost.',
            at: [1, 13],
            beside: true,
          },
        ],
      },
      {
        cells: [
          {
            art: [wallet.added()],
            says: 'So my server never writes a new balance. It asks the database to add the amount, and the database does one after the other.',
            at: [1, 6],
          },
          {
            photo: {
              src: '/projects/smartcity-financial/dashboard.webp',
              alt: 'The wallet page with a balance, the city services and a list of payments.',
              wide: 1600,
              high: 874,
            },
            says: 'The wallet page, with test data. Top-ups worked with a real PromptPay QR code. The class site is offline now.',
            at: [6, 13],
            drop: 2,
          },
        ],
      },
    ],
  },
  {
    id: 'cognimax',
    name: 'CogniMax',
    short: 'Research on a chess engine',
    what: 'A chess engine that guesses how a player of your rating will answer, and picks the move that works best against that.',
    part: 'My research internship at the IC2 Lab, under Dr. Jonathan Hoyin Chan. I built the engine, the experiments and the statistics.',
    made: [
      'Python',
      'PyTorch',
      'python-chess',
      'Stockfish',
      'maia3',
      'pandas',
      'SciPy',
      'statsmodels',
    ],
    links: [{ label: 'Code on GitHub', href: `${github}Mykal-Steele/CogniMax` }],
    rows: [
      {
        cells: [
          {
            art: both(chess.guess),
            says: 'Most engines expect a perfect answer. Mine expects the answer you’d probably give, mistakes included.',
            at: [1, 9],
          },
          {
            art: [chess.winning()],
            says: 'After 4,120 games it looked great. It won in 22 moves, and Stockfish took 27. But the two didn’t get the same time.',
            at: [9, 13],
          },
        ],
      },
      {
        dark: true,
        cells: [
          {
            art: [chess.unequal()],
            says: 'Mine had 4.4 seconds to think about each move, and Stockfish had 0.03.\nThat’s almost 150 times as long, so it wasn’t a fair comparison.',
            at: [1, 13],
            beside: true,
          },
        ],
      },
      {
        cells: [
          {
            art: both(chess.equal),
            says: 'Given the same time, Stockfish wins at least as fast.',
            at: [1, 13],
          },
          {
            photo: {
              src: '/projects/cognimax/moves-to-win.webp',
              alt: 'A bar chart of the moves each engine needed to win, by the rating of the opponent.',
              wide: 1600,
              high: 964,
            },
            says: 'Moves to win, from the games where mine had more time. With the same time, Stockfish is at least as fast.',
            at: [1, 8],
          },
          {
            says: 'What I learned from it:\n“How important it is to document everything and make sure everything can be reproduced. And to write a clear hypothesis and main goal before running anything.”',
            at: [8, 13],
          },
        ],
      },
    ],
  },
  {
    id: 'social',
    name: 'Social',
    short: 'A feed for my classmates',
    what: 'A feed for me and my classmates, with photos, likes and replies. It was the first app on my site.',
    part: 'Solo. Posts, likes, reply threads, photo uploads and login.',
    made: ['TypeScript', 'Next.js', 'Express', 'MongoDB', 'Cloudinary', 'Tailwind CSS'],
    links: [{ label: 'Open the feed', href: '/social' }],
    rows: [
      {
        cells: [
          {
            art: [rest.jumping()],
            says: '“Posts showed up twice, and every new page shuffled the images into different columns.”',
            at: [1, 7],
          },
          {
            art: [rest.pinned()],
            says: 'Now every post gets its own column once and stays in it.',
            at: [7, 13],
          },
        ],
      },
    ],
  },
  {
    id: 'create-adorex',
    name: 'create-adorex',
    short: 'A backend project in one command',
    what: 'One command that sets up a backend project, so nobody has to spend 10 to 20 minutes doing it by hand.',
    part: 'Solo. I made it for one class at KMUTT. About 30 to 40 students started their project with it.',
    made: ['TypeScript', 'Node.js', 'Express', 'Prisma', 'SQLite', 'Zod'],
    links: [
      { label: 'Package on npm', href: 'https://www.npmjs.com/package/create-adorex' },
      { label: 'Code on GitHub', href: `${github}Mykal-Steele/adorex-cli` },
    ],
    rows: [
      {
        cells: [
          {
            art: both(rest.command),
            says: 'You get a folder with TypeScript, Express, Prisma and SQLite already connected. After that you install the packages and start.',
            at: [1, 13],
          },
        ],
      },
    ],
  },
  {
    id: 'uniloom',
    name: 'Uniloom',
    short: 'A work tracker, with friends',
    what: 'A work tracker for teams that build with coding agents. It’s made by UniCorp, a group my friends started.',
    part: 'The invite links, and a setup that takes two commands on Windows, macOS or Linux.',
    made: ['TypeScript', 'Next.js', 'Hono', 'Bun', 'Prisma', 'PostgreSQL'],
    links: [
      { label: 'Code on GitHub', href: `${github}unishare-oss/uniloom` },
      { label: 'Open Uniloom', href: 'https://loom.psstee.me/' },
    ],
    rows: [
      {
        cells: [
          {
            art: [rest.door()],
            says: 'An invite link opens the door, but a team can choose to say yes to each person first.',
            at: [1, 13],
          },
        ],
      },
    ],
  },
  {
    id: 'hosting',
    name: 'Hosting',
    short: 'A link for any file',
    what: 'You upload a file and get a link to it. Each file counts its views.',
    part: 'Solo. The upload page, the links, the view counts and the admin page.',
    made: ['TypeScript', 'Next.js', 'Express', 'MongoDB', 'Zod'],
    links: [{ label: 'Open it (needs an account)', href: '/hosting' }],
    rows: [
      {
        cells: [
          {
            art: [rest.link()],
            says: '“Putting one page online usually means setting up a whole site for it.” Here it’s one upload.',
            at: [1, 13],
          },
        ],
      },
    ],
  },
];
