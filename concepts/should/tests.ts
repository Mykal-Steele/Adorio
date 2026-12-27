import type { Ends } from './edge';

export interface Test {
  id: string;
  should: string;
  ends: Ends;
  // What comes out, and why, on each side
  without: { got: string; text: string };
  with?: { got: string; text: string; more?: string };
}

// The ten projects in the order of facts.ts, with the one that fails right after the chess engine
export const tests: Test[] = [
  {
    id: 'nfc-attendance',
    should: 'A second tap shouldn’t count.',
    ends: 'passes',
    without: {
      got: 'Got 2 check-ins',
      text: 'You tap your card on the box, nothing seems to happen, so you tap again. Now you’re in class twice.',
    },
    with: {
      got: 'Got 1 check-in',
      text: 'The box beeps, and the second tap isn’t counted. I wrote all the code inside it and most of the backend. If your card is new, it shows a QR code and you sign up at the door.',
      more: 'Three of us, one week, 2,000 baht for parts, and 2nd place at the KMUTT IoT hackathon.',
    },
  },
  {
    id: 'smartcity-financial',
    should: 'Two payments at once should both arrive.',
    ends: 'passes',
    without: {
      got: 'Got 374 baht',
      text: 'You have 274. Somebody sends 100 and somebody sends 50, at the same moment. Both read 274, both write their own answer, and the 50 is gone.',
    },
    with: {
      got: 'Got 424 baht',
      text: 'The database does the adding, so neither payment can overwrite the other. You top up with a real PromptPay code.',
      more: 'A class of more than 50 built the city, and I led the team of three that did the money.',
    },
  },
  {
    id: 'adorio',
    should: 'The page should open when my server is down.',
    ends: 'passes',
    without: {
      got: 'Got no answer',
      text: 'One server runs everything. When it stops, oakar.dev and all my small apps stop with it.',
    },
    with: {
      got: 'Got the page, from the spare',
      text: 'Every five minutes a small program checks if the server answers. Two misses in a row and visitors go to the spare.',
      more: 'When my Azure access ended, the free spare ran the whole site.',
    },
  },
  {
    id: 'chronochunk',
    should: 'The bot should say where its answer is from.',
    ends: 'passes',
    without: {
      got: 'Got an answer nobody can check',
      text: 'A bot in our class chat that sounds sure of itself is no use the night before an exam.',
    },
    with: {
      got: 'Got an answer from 1:39:19',
      text: 'It had about 183 hours of our lectures, cut into pieces of 75 seconds. One search looked for meaning and one for exact words, and the answer came with the minute it was from.',
    },
  },
  {
    id: 'coding-challenges',
    should: 'A computer nobody is using shouldn’t cost me $60.',
    ends: 'passes',
    without: {
      got: 'Got about $60 a month',
      text: 'Running somebody’s Java needs a real computer, and it’s on all day and all night, also when nobody is practising.',
    },
    with: {
      got: 'Got about $6 a month',
      text: 'It woke up when somebody opened a problem, and turned itself off after 30 quiet minutes.',
      more: 'I made it for the 18 first-years I mentored in Java.',
    },
  },
  {
    id: 'cognimax',
    should: 'The engine should expect the move you’d really play.',
    ends: 'passes',
    without: {
      got: 'Got the perfect reply',
      text: 'Most chess engines plan for an opponent who never makes a mistake.',
    },
    with: {
      got: 'Got Qxb4, and that’s what was played',
      text: 'Mine guesses how likely each reply is for a player with your rating, and picks the move that works best against that.',
      more: 'My research internship at the IC2 Lab.',
    },
  },
  {
    id: 'stockfish',
    should: 'It should beat Stockfish in the same time.',
    ends: 'fails',
    without: {
      got: 'Got beaten',
      text: 'Given the same time, Stockfish wins at least as fast. Mine took 4.4 seconds a move, and Stockfish 0.03.',
    },
  },
  {
    id: 'uniloom',
    should: 'Two commands should start the whole app.',
    ends: 'passes',
    without: {
      got: 'Got settings to fill in',
      text: 'Settings, databases, the API and the web app all have to be running before you can change one line.',
    },
    with: {
      got: 'Got a running app',
      text: 'The first command makes the settings and the databases, the second one starts everything, on Windows, macOS or Linux. The invite links are mine too.',
      more: 'It’s a work tracker for teams that build with coding agents, by UniCorp, a group my friends made.',
    },
  },
  {
    id: 'create-adorex',
    should: 'A new backend shouldn’t take 20 minutes to set up.',
    ends: 'passes',
    without: {
      got: 'Got 10 to 20 minutes',
      text: 'Express, TypeScript, Prisma, SQLite, a README. By hand, again, for every new project.',
    },
    with: {
      got: 'Got one command',
      text: 'You type npm create adorex and the project is ready to start.',
      more: 'About 30 to 40 students started their class project with it.',
    },
  },
  {
    id: 'social',
    should: 'Ten taps on a heart should be one request.',
    ends: 'passes',
    without: {
      got: 'Got 10 requests',
      text: 'My classmates like a photo, then unlike it, then like it again. The server hears about every single tap.',
    },
    with: {
      got: 'Got 1 request',
      text: 'Fast taps wait a tenth of a second and leave together. It’s a feed with photos, likes and reply threads, and the first app on oakar.dev.',
    },
  },
  {
    id: 'hosting',
    should: 'One file should need one link.',
    ends: 'passes',
    without: {
      got: 'Got a whole website to set up',
      text: 'You only want to show somebody a page you made.',
    },
    with: {
      got: 'Got a link',
      text: 'You drop in the file and get a short address for it. Each one counts how often it’s opened. It’s been up since June 2026.',
    },
  },
  {
    id: 'contact',
    should: 'I should start my next internship in June 2027.',
    ends: 'waits',
    without: {
      got: 'Not run yet',
      text: 'I’m looking for backend, infra or DevOps. A startup where I can learn a lot sounds great, and I don’t mind any country if I can work remote.',
    },
  },
];
