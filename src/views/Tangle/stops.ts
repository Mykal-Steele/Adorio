import { portfolioData } from '@/views/Portfolio/data/portfolio';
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
      "Turn the wires. Everything else I've made is in there too.",
      'Computer Science at KMUTT in Bangkok, third year. Free for an internship from June 2027: backend, infra or DevOps.',
    ],
    shadow: 'The shadow of the wires spells oakar.',
  },
  {
    id: 'check-in-box',
    drawing: 'box',
    name: 'Check-in box',
    title: 'The check-in box',
    lines: [
      "Tap your student card, hear two happy beeps, you're checked in. We came 2nd at the KMUTT SIT IoT Hackathon in January 2026.",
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
        'Inside the box: a tangle of coloured jumper wires between the lid and a breadboard',
      ),
      pic(
        'nfc-attendance/breadboard-build',
        'The first build on a wooden table, a red screen board wired to a breadboard and a power bank',
      ),
    ],
    story: [
      {
        slide: 0,
        text: "Checking in used to mean everyone scanning a QR code, which is slow with a full room. So three of us built a box you tap a card on instead. The pencil on the lid is ours. One word just says 'slanted'.",
      },
      {
        slide: 1,
        text: 'I wrote all the code inside it, and most of the backend and frontend. The hard part was managing all the wires for the touch screen. And the box XD Gluing it all together took the whole night.',
      },
      {
        slide: 2,
        text: "It has four sounds, so you know what happened without looking: two rising beeps for yes, a strict double beep for no, a sad low one when there's no network, and one ping for a card it's never met. A new card isn't turned away. The box shows a QR code and you sign up at the door.",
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
      'The place all my small apps live, this page too. I build it, host it and move it. This is its fifth home in two years.',
    ],
    shadow: 'The shadow of a small house on the back of a truck, its chimney still smoking.',
    open: "See who's home",
    slides: [
      pic('social/cover', 'The social feed, with posts pinned to a wall like taped cards'),
      pic('coding-challenges/cover', 'A coding problem open in the editor'),
      pic('adorio/cover', 'The old home page, dressed up as a code editor'),
    ],
    story: [
      {
        slide: 0,
        text: 'I kept building small apps and wanted them under one roof: a social feed for my classmates, coding practice, a place to drop a file and get a link. About 5 people use it regularly, and about 20 did when my class was on it.',
      },
      {
        slide: 1,
        text: "The hard part was the code runner. I had to design it so running it 24/7 doesn't make me go bankrupt lol, and find a way to make it work cheap.",
      },
      {
        slide: 2,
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
      { label: 'Code', href: 'https://github.com/Mykal-Steele/Adorio' },
    ],
  },
  {
    id: 'cognimax',
    drawing: 'knight',
    name: 'CogniMax',
    title: 'CogniMax',
    lines: [
      'A chess engine that guesses what someone at your rating will do next, then plays the move that works on them. On paper it beat Stockfish. Look at the clocks too.',
    ],
    shadow: 'The shadow of a chess knight, with an arrow for its next move.',
    open: 'See how it did',
    slides: [
      pic('cognimax/win-rate', 'Bar chart of win rate, where both engines win nearly every game'),
      pic('cognimax/moves-to-win', 'Bar chart of the moves each engine needed to win, by rating'),
    ],
    story: [
      {
        slide: 0,
        text: "My summer research at the IC2 Lab at KMUTT. Engines like Stockfish assume you always find the best reply. Most people don't, so games drag on. Both engines beat them nearly every time. I wanted to know who gets it over with.",
      },
      {
        slide: 1,
        text: 'Over 4,120 games against a human-like opponent, CogniMax won in a median of 22 moves. Stockfish, looking just as far ahead, needed 27. But mine took about 4.4 seconds a move and Stockfish took 0.03. Give them the same time and Stockfish wins at least as fast.',
      },
      {
        text: 'What I learned is to write everything down so anyone can redo it, and to have a clear goal before running anything. I play at around 1100 myself.',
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
        text: "The hard part was how much there is to read. At first I kept patching problems, like old topics coming back and the bot repeating itself. I should have designed the data handling first. One day it even decided 'lol' was banned and answered my friends like a formal letter.",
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
      'Practice problems I wrote for the first-year Java class I mentored. On Azure the machine that ran their code slept until somebody opened a problem, because awake it cost me $60 a month.',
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
        text: 'Waking up took about 24 seconds, and after 30 minutes it went back to sleep. That took the bill from about $60 a month to about $6.',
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
      'More than 50 of us built a city as one class project. My team of three built its money: wallets, transfers, and real PromptPay top-ups.',
    ],
    shadow: 'The shadow of a wallet with a banknote and a baht coin.',
    open: 'See the money',
    slides: [
      pic('smartcity-financial/top-up', 'The top-up screen, with a choice of amounts'),
      pic('smartcity-financial/dashboard', 'The wallet page with a balance and past payments'),
    ],
    story: [
      {
        slide: 0,
        text: 'You could scan a real QR code from the bank and pay for the metro with it. I led the team and wrote most of the wallet and bank code.',
      },
      {
        slide: 1,
        text: 'If two payments land at the same moment, reading a balance and writing it back can lose one of them. So the database does the adding and subtracting itself. A new user and their wallet are made together or not at all.',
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
      'Type npm create adorex and your backend project exists. About 30 to 40 students started their class projects with it.',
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
      "What I'm building now, with friends. People plan small pieces of work and sign them off, and coding agents do the typing.",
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
        text: 'I built the invite links, and the setup that gets a new person running the whole thing with two commands on any computer. We move fast, and new developers suffer the most, so that one mattered to me.',
      },
    ],
    stack: stackOf('uniloom'),
  },
  {
    id: 'taught',
    drawing: 'board',
    name: 'Teaching',
    title: 'Then I went back and taught it.',
    lines: [
      'Uni started us with Java. Two years later I got to teach it back as a mentor to 18 first-years. The ones who were stuck at the start were writing their own code by the end.',
      'Before that I mentored the web dev class and graded all 60 or so students at their final hackathon.',
    ],
    shadow: 'The shadow of a small figure pointing at a blackboard.',
  },
  {
    id: 'skills',
    drawing: 'comb',
    name: 'What I use',
    title: "Combed out, it's this.",
    lines: ['The longer the wire, the more of my projects run on it. Go on, strum them.'],
    shadow: 'The wires hang straight and side by side, one for each thing I work with.',
  },
  {
    id: 'say-hi',
    drawing: 'hi',
    name: 'Say hi',
    title: "That's the whole tangle.",
    lines: [
      "I'm interning at Issa Compass now, and looking for a software engineering internship from June 2027. Backend, infra or DevOps. I don't mind any country if I can work remote.",
    ],
    shadow: 'The shadow says hi, with a smile under it.',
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
