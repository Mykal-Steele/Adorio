// Both halves of each project in plain words: what people see, and what he built behind it
export interface Side {
  see: string;
  build: string;
  more?: string;
  photo?: { name: string; alt: string; wide: number; high: number };
}

export const sides: Record<string, Side> = {
  'nfc-attendance': {
    see: 'You tap your card on the box. It beeps, the screen turns green, and you’re checked in to the class.',
    build:
      'I wrote all the code inside the box, and most of the backend. A second tap isn’t counted twice. If your card is new, the box shows a QR code and you sign up at the door.',
    more: 'Three of us, one week, 2,000 baht for parts. It came 2nd at the KMUTT IoT hackathon. “Managing all the wires for the TFT touch screen. And the box XD Gluing it all together took the whole night.”',
    photo: {
      name: 'finished-box',
      alt: 'The finished box from above, with its screen, its buzzer and pencil notes on the lid',
      wide: 800,
      high: 1067,
    },
  },
  'smartcity-financial': {
    see: 'You top up with a real PromptPay code, send money to a friend and pay for the metro.',
    build:
      'Two payments can reach one wallet at the same moment. The database does the adding, so neither overwrites the other. Nobody ever gets an account without a wallet.',
    more: 'A class of more than 50 built the city. I led the team of three that did the money. The bank’s API was the hard part: I read all their docs and wrote a lot of tests just to understand the flow from 0 to 100.',
  },
  chronochunk: {
    see: 'You asked in Discord, and the bot answered from our own lectures.',
    build:
      'I had it read about 183 hours of recordings, cut into pieces of 75 seconds. Two searches ran at once, one for meaning and one for exact words, and the answer came with the minute of the lecture it was from.',
    more: 'People use it a lot, mostly to catch up on a long channel. At first old topics kept coming back and it repeated itself, so now it reads only as much of a channel as the question needs.',
  },
  'coding-challenges': {
    see: 'You solve a problem in the browser and see right away which tests pass.',
    build:
      'The computer that runs the code slept until somebody opened a problem, and turned itself off after 30 quiet minutes. That took it from about $60 a month to about $6.',
    more: 'I made it for the 18 first-years I mentored in Java. “I had to design it so running it 24/7 doesn’t make me go bankrupt lol.”',
  },
  cognimax: {
    see: 'You see a chess move that looks a little worse than the best one.',
    build:
      'Behind it is a guess at what a player with your rating is likely to answer, reply by reply, and the move that works best against that.',
    more: 'It was my research internship at the IC2 Lab. It took 4.4 seconds a move and Stockfish 0.03. Given the same time, Stockfish wins at least as fast.',
  },
  adorio: {
    see: 'You open oakar.dev, and my portfolio and all my small apps are there.',
    build:
      'It has lived on five hosts since February 2025. Every five minutes a small program checks if the server answers. If it doesn’t, visitors go to the spare.',
    more: 'When my Azure access ended, the free spare ran the whole site. That backup ended up mattering more than I planned.',
  },
  'create-adorex': {
    see: 'You type one line, npm create adorex.',
    build:
      'You get a backend that’s ready to start: Express, TypeScript, Prisma, SQLite and a README. By hand that’s 10 to 20 minutes of setup.',
    more: 'About 30 to 40 students started their class project with it.',
  },
  uniloom: {
    see: 'You open an invite link, ask to join, and wait for a yes.',
    build:
      'The invite links are mine, and so is the setup: two commands and the whole app runs, on Windows, macOS or Linux.',
    more: 'It’s a work tracker for teams that build with coding agents, by UniCorp, a group my friends made.',
  },
  social: {
    see: 'You scroll through photos from my classmates, and tap the heart a few times too many.',
    build:
      'Fast taps wait a tenth of a second and leave as one request. New photos used to jump from one column to the other, so now each one keeps its side.',
  },
  hosting: {
    see: 'You drop in a file and get a link.',
    build:
      'Each file has its own short address and counts how often it’s opened. It’s been up since June 2026.',
  },
};
