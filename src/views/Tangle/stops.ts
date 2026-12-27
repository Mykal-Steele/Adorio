import { portfolioData } from '@/views/Portfolio/data/portfolio';
import { certificates, community, jobs, smaller, type Fact } from '@/views/facts/facts';
import type { DrawingName } from './drawings';

export interface Slide {
  src: string;
  alt: string;
}

export interface Part {
  text: string;
  // Which slide the lamp shows while this part is being read
  slide?: number;
}

export interface Stop {
  id: string;
  drawing: DrawingName | 'comb';
  // Short name for menus
  name: string;
  title: string;
  lines: string[];
  // Says what the shadow is, for people who can't see it
  shadow: string;
  open?: string;
  // The slide that's printed small next to the words
  peek?: number;
  slides?: Slide[];
  story?: Part[];
  stack?: string[];
  links?: { label: string; href: string }[];
  // Shown on the lit wall, once the wires are out of the way
  list?: Fact[];
}

const stackOf = (id: string) => portfolioData.projects.find((p) => p.id === id)?.stack ?? [];
const pic = (path: string, alt: string): Slide => ({ src: `/projects/${path}.webp`, alt });

export const stops: Stop[] = [
  {
    id: 'oakar',
    drawing: 'oakar',
    name: 'Oakar',
    title: "I'm Oakar\u00a0Oo. I\u00a0build\u00a0backends.",
    lines: [
      "I'm a third-year Computer Science student at KMUTT in Bangkok, and a software engineer intern at Issa Compass. I'm looking for my next internship from June 2027, in backend, infra or DevOps.",
      'Drag the wires to turn them. Each drawing is something I made.',
    ],
    shadow: 'The shadow of the wires spells oakar.',
  },
  {
    id: 'check-in-box',
    drawing: 'box',
    name: 'Check-in box',
    title: 'The check-in box',
    lines: [
      "You tap your card on it and you're checked in to the class. It came 2nd at the KMUTT SIT IoT Hackathon in January 2026.",
    ],
    shadow: 'The shadow of a box with a slanted lid, and a card about to touch it.',
    open: 'See the real one',
    peek: 1,
    slides: [
      pic(
        'nfc-attendance/finished-box',
        'The finished white plastic box from above, with a touch screen and a buzzer in its slanted lid and pencil notes beside them',
      ),
      pic(
        'nfc-attendance/inside-case',
        'Inside the box: a tangle of coloured jumper wires between the lid and two breadboards',
      ),
      pic(
        'nfc-attendance/breadboard-build',
        'The first build on a wooden table, a red screen board wired to a breadboard and a power bank',
      ),
    ],
    story: [
      {
        slide: 0,
        text: 'Checking in used to mean everyone scanning a QR code, which is slow with a full room. So three of us built a box you tap a card on instead. You can still see pencil notes on the lid.',
      },
      {
        slide: 1,
        text: 'I wrote all the code inside it, and most of the backend and frontend. The hard part was managing all the wires for the touch screen. And the box XD Gluing it all together took the whole night.',
      },
      {
        slide: 2,
        text: "It has four sounds, so you know what happened without looking: two rising beeps for yes, a double beep for no, a low one when there's no network, and one ping for a new card. If your card is new, the box shows a QR code and you sign up at the door.",
      },
    ],
    stack: stackOf('nfc-attendance'),
    links: [
      { label: 'Backend code', href: 'https://github.com/kmutt-iot-hackathon-group-8/backend' },
    ],
  },
  {
    id: 'adorio',
    drawing: 'truck',
    name: 'Adorio',
    title: 'Adorio',
    lines: [
      "The site you're on, and the small apps that live on it. I build it, host it and deploy it myself. It has had five hosts since February 2025.",
    ],
    shadow: 'The shadow of a small house on the back of a truck, its chimney still smoking.',
    open: 'See the apps on it',
    slides: [
      pic('coding-challenges/cover', 'A coding problem open in the editor'),
      pic('adorio/cover', 'The old home page, dressed up as a code editor'),
    ],
    story: [
      {
        slide: 0,
        text: "I kept building small apps and wanted them under one domain, deployed automatically. There's a social feed for my classmates, coding practice, and Hosting, where you upload a file and get a link that counts its views. About 5 people use it regularly, and about 20 did when my class was on it.",
      },
      {
        slide: 0,
        text: "The hard part was the code runner. I had to design it so running it 24/7 doesn't make me go bankrupt lol, and find a way to make it work cheap.",
      },
      {
        slide: 1,
        text: 'It started on Render in February 2025, then DigitalOcean, then Azure. I kept a free copy on Northflank just in case. Then my Azure access ended, and the free copy ran everything. That backup ended up mattering more than I planned. Since December 2026 it lives on Google Cloud.',
      },
      {
        text: "Why the name? I wanted something easy to find on search. It's inspired by Arduino, and it sounds round. I like it.",
      },
    ],
    stack: stackOf('adorio'),
    links: [
      { label: 'Social', href: '/social' },
      { label: 'Coding', href: '/coding' },
      { label: 'Hosting', href: '/hosting' },
      { label: 'Code', href: 'https://github.com/Mykal-Steele/Adorio' },
    ],
  },
  {
    id: 'cognimax',
    drawing: 'knight',
    name: 'CogniMax',
    title: 'CogniMax',
    lines: [
      'A chess engine that predicts what a player at a given rating is likely to do, and plays the move that works best against that. It was my research internship at the IC2 Lab at KMUTT.',
    ],
    shadow: 'The shadow of a chess knight, with an arrow for its next move.',
    open: 'See how it did',
    slides: [
      pic('cognimax/win-rate', 'Bar chart of win rate, where both engines win nearly every game'),
    ],
    story: [
      {
        slide: 0,
        text: "Engines like Stockfish assume the other player always finds the best reply. Most people don't, so games drag on. Both engines win nearly every game, so what I measured is how many moves they need.",
      },
      {
        text: 'Over 4,120 games mine usually needed about 22 moves and Stockfish 27. But mine also took about 4.4 seconds a move, and Stockfish took 0.03. With the same time, Stockfish wins at least as fast.',
      },
      {
        text: 'What I learned is to document everything so it can be reproduced, and to write a clear hypothesis before running anything. I play at around 1100 myself.',
      },
    ],
    stack: stackOf('cognimax'),
    links: [{ label: 'Code and report', href: 'https://github.com/Mykal-Steele/CogniMax' }],
  },
  {
    id: 'chronochunk',
    drawing: 'bubble',
    name: 'ChronoChunk',
    title: 'ChronoChunk',
    lines: [
      'A Discord bot that read about 183 hours of our lectures. It answered with the slide, the page or the minute it came from.',
    ],
    shadow: 'The shadow of a speech bubble with a clock inside.',
    open: 'See it answer',
    slides: [
      pic(
        'chronochunk/simulation',
        'The bot explaining how a file is split into blocks, with lecture timestamps as sources',
      ),
      pic('chronochunk/study-guide', 'A request for a study guide and the PDF the bot made'),
      pic('chronochunk/write-explanation', 'An answer that names the textbook pages it used'),
    ],
    story: [
      {
        slide: 0,
        text: 'Finding one answer used to mean scrolling through hours of recordings. A normal chatbot answers from memory and can make things up. I wanted one that shows where it got it, so anyone can check.',
      },
      {
        slide: 1,
        text: 'My friends mostly use it to TL;DR a busy channel, and for study guides. It can write a quiz of up to 100 questions with the answers.',
      },
      {
        slide: 2,
        text: "The hard part was how much there is to read. At first I kept patching problems, like old topics coming back and the bot repeating itself. I should have designed the data handling first. It also once made up its own rules. Two of them banned 'lol', 'bro' and 'lmao', so it answered my friends like a formal letter.",
      },
    ],
    stack: stackOf('chronochunk'),
    links: [{ label: 'Code', href: 'https://github.com/Mykal-Steele/ChronoChunk' }],
  },
  {
    id: 'coding-challenges',
    drawing: 'asleep',
    name: 'Coding Challenges',
    title: 'Coding Challenges',
    lines: [
      'Practice problems I wrote for the first-year Java class I mentored. You solve them in the browser and your code is checked right away.',
    ],
    shadow: 'The shadow of a computer with its eyes closed, snoring.',
    open: 'See a problem',
    slides: [
      pic('coding-challenges/cover', 'A problem called Generate Odd Numbers, open in the editor'),
    ],
    story: [
      {
        slide: 0,
        text: 'They liked that the problems matched what they had just learned and what was on their quizzes, instead of broad LeetCode questions.',
      },
      {
        text: 'Java and Python need a server to run on, and mine cost about $60 a month sitting idle on Azure. So I made it start when someone opened a problem and turn off after 30 minutes without a run. That took it to about $6.',
      },
    ],
    stack: stackOf('coding-challenges'),
    links: [{ label: 'Try one', href: '/coding' }],
  },
  {
    id: 'smart-city',
    drawing: 'wallet',
    name: 'Smart City wallet',
    title: 'Smart City wallet',
    lines: [
      'The money part of a smart city app that my class of more than 50 built together. I led the team of three. You top up with a real PromptPay QR code, send money to people, and pay for things like the metro.',
    ],
    shadow: 'The shadow of a wallet with a banknote and a baht coin.',
    open: 'See the wallet',
    slides: [pic('smartcity-financial/top-up', 'The top-up screen, with a choice of amounts')],
    story: [
      {
        slide: 0,
        text: 'I built the wallet, the transfers and the connection to SCB, the bank, on the backend, and the pages for them on the frontend. My teammates built the metro and insurance card parts.',
      },
      {
        text: 'Every balance change happens inside the database, so two transfers at the same moment can’t overwrite each other. A user and their wallet are created together or not at all.',
      },
      {
        text: "The hard part was the bank's API. I read all their docs and wrote a lot of tests just to understand the flow from 0 to 100. The class site is offline now, so there's no demo.",
      },
    ],
    stack: stackOf('smartcity-financial'),
    links: [{ label: 'Code', href: 'https://github.com/CSC290-2025/backend' }],
  },
  {
    id: 'create-adorex',
    drawing: 'parcel',
    name: 'create-adorex',
    title: 'create-adorex',
    lines: [
      'Type npm create adorex and it sets up a backend project, with Express, TypeScript, Prisma and SQLite. About 30 to 40 students started their class projects with it.',
    ],
    shadow:
      'The shadow of an open parcel with a command line on the front and a file sticking out.',
    open: 'See it on npm',
    slides: [pic('create-adorex/cover', 'The create-adorex page on npm')],
    story: [
      {
        slide: 0,
        text: "Setting the stack up by hand takes 10 to 20 minutes at least, more if you're new. Students lost that time before they even got to the database part. I was mentoring the class, so I made it one command.",
      },
      {
        text: 'They already knew npm create vite, so npm create adorex feels easy for them, and kind of premium. Every change is tested by making a real project on Windows, macOS and Linux and starting it.',
      },
    ],
    stack: stackOf('create-adorex'),
    links: [{ label: 'npm', href: 'https://www.npmjs.com/package/create-adorex' }],
  },
  {
    id: 'uniloom',
    drawing: 'weave',
    name: 'Uniloom',
    title: 'Uniloom',
    lines: [
      "What I'm building now, with friends. It's a work tracker for coding agents: people plan the work and sign it off, and the agents write the code.",
    ],
    shadow: 'The shadow of threads woven over and under each other.',
    open: 'See it',
    slides: [pic('uniloom/cover', "Uniloom's home page")],
    story: [
      {
        slide: 0,
        text: 'UniCorp is a group my friends made to try out what working at a company is like, with a proper PM and tickets. Uniloom is our work tracker.',
      },
      {
        text: "I built the invite links, and the setup that gets a new person running the whole thing with two commands on Windows, macOS or Linux. It moves fast, and new developers suffer the most. That's a big part of why I built the setup.",
      },
    ],
    stack: stackOf('uniloom'),
    links: [
      { label: 'Website', href: 'https://loom.psstee.me/' },
      { label: 'Code', href: 'https://github.com/unishare-oss/uniloom' },
    ],
  },
  {
    id: 'social',
    drawing: 'feed',
    name: 'Social',
    title: 'Social',
    lines: [
      'A feed for me and my classmates, with photos, likes and reply threads. It was the first app on this site, in February 2025.',
    ],
    shadow: 'The shadow of two cards pinned to a wall, one with a photo and one with a heart.',
    open: 'See the feed',
    slides: [pic('social/cover', 'The social feed, with posts pinned to a wall like taped cards')],
    story: [
      {
        slide: 0,
        text: 'Infinite scroll was a pain. Posts showed up twice, and every new page shuffled the images into different columns.',
      },
      {
        text: "Posts showed up twice because the first page from the server didn't match what the browser fetched next. I stopped the jumping by giving each post a fixed column.",
      },
    ],
    stack: stackOf('social'),
    links: [{ label: 'Open it', href: '/social' }],
  },
  {
    id: 'smaller-things',
    drawing: 'camera',
    name: 'Smaller things',
    title: 'Smaller things',
    lines: [
      'Our first mobile app, a phone that works as a webcam, two games, and a few small tools.',
    ],
    shadow: 'The shadow of a phone, with its camera picture showing up on a laptop.',
    open: 'See all seven',
    list: smaller,
  },
  {
    id: 'taught',
    drawing: 'board',
    name: 'Mentoring',
    title: 'Mentoring',
    lines: [
      'Uni started us with Java. Two years later I got to teach it back as a mentor to 18 first-years. The ones who were stuck at the start were writing their own code by the end.',
      'Before that I mentored the web dev class and graded all of the roughly 60 students at their final hackathon.',
    ],
    shadow: 'The shadow of a small figure pointing at a blackboard.',
  },
  {
    id: 'work',
    drawing: 'compass',
    name: 'Work',
    title: 'Work',
    lines: [
      "Since December 2026 I'm a software engineer intern at Issa Compass, a visa services platform. I ship features and fixes, build backend APIs, and fix concurrency bugs in production.",
    ],
    shadow: 'The shadow of a compass with its needle.',
    open: 'See my other jobs',
    list: jobs,
  },
  {
    id: 'certificates',
    drawing: 'medal',
    name: 'Certificates',
    title: 'Certificates',
    lines: [
      'Seven of them, from ISC2, Google, the University of Helsinki, Meta, Microsoft and EF SET. The newest one is Certified in Cybersecurity, from ISC2.',
    ],
    shadow: 'The shadow of a medal with a star and two ribbons.',
    open: 'See all of them',
    list: [...certificates, ...community.filter((x) => !x.name.startsWith('Microsoft'))],
  },
  {
    id: 'skills',
    drawing: 'comb',
    name: 'Skills',
    title: 'What I work with',
    lines: [
      'Each wire is one thing I work with. A longer wire means more of my projects use it. Press a name for how I learned it.',
    ],
    shadow: 'The wires hang straight and side by side, one for each thing I work with.',
  },
  {
    id: 'say-hi',
    drawing: 'hi',
    name: 'Contact',
    title: "I'm looking for an internship",
    lines: [
      "From June 2027, in backend, infra or DevOps. I don't mind any country if I can work remote. A startup where I can learn a lot sounds great.",
    ],
    shadow: 'The shadow spells hi, with a smile under it.',
    links: [
      { label: 'me@oakar.dev', href: 'mailto:me@oakar.dev' },
      { label: 'GitHub', href: 'https://github.com/Mykal-Steele' },
      { label: 'LinkedIn', href: 'https://linkedin.com/in/oakaroo' },
      { label: 'Resume', href: '/resume' },
    ],
  },
];

export interface Strand {
  id: string;
  name: string;
  story: string;
  // Names of the stops on this page that use it
  usedIn: { id: string; name: string }[];
  uses: number;
}

// One wire per skill. How long it is comes from how many of the projects list it.
export const strands: Strand[] = portfolioData.skills
  .map((skill) => ({
    id: skill.id,
    name: skill.name,
    story: skill.story,
    uses: portfolioData.projects.filter((p) => p.stack.includes(skill.name)).length,
    usedIn: stops
      .filter((stop) => stop.stack?.includes(skill.name))
      .map((stop) => ({ id: stop.id, name: stop.name })),
  }))
  .sort((a, b) => b.uses - a.uses);
