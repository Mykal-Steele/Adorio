import type { Thread } from './thread';

// One row of a sewn line, and what it means in plain words
export interface Row {
  text: string;
  means: string;
}

export interface Choice {
  label: string;
  // Other rows for the line, when this choice changes it
  rows?: Row[];
  says: string;
}

export interface Line {
  id: string;
  name: string;
  what: string;
  thread: Thread;
  rows: Row[];
  choices?: Choice[];
  tale: string[];
  made: string;
  links: { label: string; href: string }[];
  photo?: { src: string; alt: string; wide: number; high: number };
  field?: { label: string; value: string; max: number; press: string };
}

const github = 'https://github.com/';

export const lines: Line[] = [
  {
    id: 'smartcity-financial',
    name: 'Smart City wallet',
    what: 'Wallets, transfers and real PromptPay top-ups for a class project of more than 50 people. I led the team of three that built it.',
    thread: 'red',
    rows: [
      { text: 'balance: {', means: 'The money in one wallet.' },
      { text: 'decrement:', means: 'Take away from what’s in there right now.' },
      { text: 'amount }', means: 'As much as is being paid.' },
    ],
    choices: [
      {
        label: 'With this line',
        says: '500 baht, and payments of 100 and 50 at the same moment. 350 are left, so both count.',
      },
      {
        label: 'My first version',
        rows: [
          { text: 'fromWallet', means: 'The wallet that pays.' },
          { text: '.balance', means: 'What was in it when I last looked.' },
          { text: '- amount', means: 'The result gets written over what’s there now.' },
        ],
        says: 'Both payments start from 500. The last one writes 450, and the 100 never came off.',
      },
    ],
    tale: [
      'With this line the database does the taking away itself, one payment after the other.',
      'I wrote most of the wallet, and the part that talks to the bank, SCB. A new user and their wallet are made in one step, so there’s never a user without one.',
    ],
    made: 'TypeScript, Hono, Prisma, PostgreSQL, React',
    links: [{ label: 'Code on GitHub', href: `${github}CSC290-2025/backend` }],
  },
  {
    id: 'nfc-attendance',
    name: 'NFC Attendance',
    what: 'A box you tap your card on to check in to class. 2nd place at a KMUTT hackathon, built by three of us in a week.',
    thread: 'green',
    rows: [
      { text: '// High,', means: 'Two short beeps, 2000 and 3000 hertz.' },
      { text: 'ascending', means: 'The second one is higher.' },
      { text: '(Happy)', means: 'Your card worked, and you’re checked in.' },
    ],
    choices: [
      { label: 'Happy', says: 'For a card that’s checked in.' },
      {
        label: 'Strict',
        rows: [
          { text: '// Sharp,', means: 'The same beep twice, 800 hertz.' },
          { text: 'mid-tone', means: 'Lower than the happy one.' },
          { text: 'double beep', means: 'Short and quick.' },
          { text: '(Strict)', means: 'This card was refused.' },
        ],
        says: 'For a card that’s refused.',
      },
      {
        label: 'Sad',
        rows: [
          { text: '// Low,', means: '200 hertz, then 150.' },
          { text: 'descending', means: 'The second one is lower.' },
          { text: 'or flat buzz', means: 'Long, almost half a second each.' },
          { text: '(Sad)', means: 'The box can’t reach the network.' },
        ],
        says: 'For when there’s no network.',
      },
      {
        label: 'Neutral',
        rows: [
          { text: '// Single', means: 'One beep, 1500 hertz.' },
          { text: 'ping', means: 'Not high, not low.' },
          { text: '(Neutral)', means: 'It has never seen this card.' },
        ],
        says: 'For a new card. The box then shows a QR code to sign up with.',
      },
    ],
    tale: [
      'These are my notes in the code for the box’s four sounds, so you know the result without looking at the screen.',
      'I wrote all the code inside the box, and most of the backend and the web app. Gluing it all together took the whole night.',
    ],
    made: 'TypeScript, React, Express, Prisma, PostgreSQL, ESP32',
    links: [
      { label: 'Backend code', href: `${github}kmutt-iot-hackathon-group-8/backend` },
      { label: 'Web app and box code', href: `${github}kmutt-iot-hackathon-group-8/frontend` },
    ],
    photo: {
      src: '/projects/nfc-attendance/finished-box.webp',
      alt: 'The finished box from above: a white plastic case with a touch screen, a round buzzer and pencil marks on the lid',
      wide: 800,
      high: 1067,
    },
  },
  {
    id: 'adorio',
    name: 'Adorio',
    what: 'oakar.dev and all the apps on it. I build it, host it and deploy it myself.',
    thread: 'navy',
    rows: [
      { text: 'const FAIL_', means: 'How many checks in a row may fail' },
      { text: 'THRESHOLD', means: 'before visitors go to the spare copy.' },
      { text: '= 2;', means: 'One can be bad luck. Two is a problem.' },
    ],
    choices: [
      {
        label: 'With 2',
        says: 'Ten checks, five minutes apart. One failed check changes nothing. After two in a row, the spare takes over until the main one is fine again.',
      },
      {
        label: 'If it were 1',
        rows: [
          { text: 'const FAIL_', means: 'How many checks in a row may fail' },
          { text: 'THRESHOLD', means: 'before visitors go to the spare copy.' },
          { text: '= 1;', means: 'Every hiccup would move everybody.' },
        ],
        says: 'The same ten checks. The first failed one already sends everybody to the spare.',
      },
    ],
    tale: [
      'A small program at Cloudflare does this for the whole site. The main copy runs on Google Cloud in Singapore, and the spare is on Northflank. When my Azure access ended in November 2026, the spare ran everything.',
      'If a post was on its way when a copy stopped answering, it isn’t sent to the next one. My note in the code says why: it “may already have been saved, so sending it again could create it twice.”',
    ],
    made: 'TypeScript, Next.js, Express, MongoDB, Docker, Nginx, Google Cloud, Cloudflare',
    links: [
      { label: 'Open oakar.dev', href: 'https://oakar.dev' },
      { label: 'Code on GitHub', href: `${github}Mykal-Steele/Adorio` },
    ],
  },
  {
    id: 'chronochunk',
    name: 'ChronoChunk',
    what: 'A Discord bot for my classes. It answered from about 183 hours of our lectures, and said which minute it got that from.',
    thread: 'pink',
    rows: [
      { text: 'YOOO', means: 'The bot also has a number game.' },
      { text: 'U GOT IT!!', means: 'This is what it says when you win.' },
    ],
    field: { label: 'A number from 1 to 100', value: '50', max: 3, press: 'Guess' },
    tale: [
      'One night it made up its own rules from our chats. Two of them banned “lol”, “bro” and “lmao”, “so the bot answered there like a formal letter.” Now a rule has to come from a message somebody really sent.',
      'About 3 to 5 classmates use it regularly, mostly to catch up on a long channel. The search over the lectures took about 51 ms.',
    ],
    made: 'Python, SQLite, Docker, Google Cloud, Gemini',
    links: [{ label: 'Code on GitHub', href: `${github}Mykal-Steele/ChronoChunk` }],
    photo: {
      src: '/projects/chronochunk/simulation.webp',
      alt: 'A real answer in Discord about splitting a file into blocks, with the two lecture times it came from',
      wide: 2000,
      high: 934,
    },
  },
  {
    id: 'coding-challenges',
    name: 'Coding Challenges',
    what: 'Practice problems for the Java class I mentored, 18 first-years. Your code is checked right in the browser.',
    thread: 'orange',
    rows: [
      { text: 'a deallocated', means: 'Switched off and handed back.' },
      { text: 'VM costs', means: 'A VM is a computer you rent by the hour.' },
      { text: 'nothing', means: 'So it’s only on while a student needs it.' },
    ],
    choices: [
      {
        label: 'On when needed',
        says: 'A month has 720 hours, one stitch each. At $0.22 an hour, the $6 I paid was about 27 of them.',
      },
      {
        label: 'Always on',
        says: 'My first setup ran day and night, mostly with nobody there. It cost about $60 a month.',
      },
    ],
    tale: [
      'Java and Python needed a real computer to run on. It started when somebody opened a problem, and turned itself off after 30 minutes without a run.',
      'There are 16 problems. I wrote them to match what the class was learning, and we practised on them during class.',
    ],
    made: 'TypeScript, Java, Python, Next.js, Express, Azure',
    links: [
      { label: 'Open the problems', href: '/coding' },
      {
        label: 'Code on GitHub',
        href: `${github}Mykal-Steele/Adorio/blob/main/backend/services/codeRunnerService.js`,
      },
    ],
  },
  {
    id: 'cognimax',
    name: 'CogniMax',
    what: 'A chess engine that plays against your likely mistakes. My research internship at KMUTT.',
    thread: 'black',
    rows: [
      { text: 'ev +=', means: 'For every reply it expects, add up' },
      { text: 'p * v', means: 'how likely it is, times how good that would be.' },
    ],
    choices: [
      {
        label: 'Its move',
        says: 'A real game against a 1000-rated player, played by a program. CogniMax, in red, put its bishop on the long diagonal. It expected the queen to take the pawn, 41 out of 100.',
      },
      { label: 'The reply', says: 'The queen took the pawn.' },
      {
        label: 'Its next move',
        says: 'The bishop took the rook in the corner. It was checkmate on move 26.',
      },
    ],
    tale: [
      'Most engines expect a perfect reply. Mine asks what a player of that rating would really do.',
      'It won 2,056 of its 2,060 games and lost none. But it took about 4.4 seconds a move and Stockfish took 0.03. Given the same time, Stockfish wins at least as fast.',
    ],
    made: 'Python, PyTorch, Stockfish, maia3, pandas, SciPy',
    links: [
      { label: 'Code on GitHub', href: `${github}Mykal-Steele/CogniMax` },
      { label: 'Read the report', href: '/cogni-report.html' },
    ],
  },
  {
    id: 'uniloom',
    name: 'Uniloom',
    what: 'A work tracker for teams that build with coding agents. I made the invite links and the two-command setup.',
    thread: 'violet',
    rows: [
      { text: 'bun run', means: 'The first command' },
      { text: 'setup', means: 'makes the settings and the databases.' },
      { text: 'bun run', means: 'The second one' },
      { text: 'dev:local', means: 'starts all of it on your own computer.' },
    ],
    tale: [
      'The second command starts four programs together, and each one writes in its own colour. These are the colours I gave them.',
      'It’s the same two commands on Windows, macOS and Linux. New developers suffer the most when a project moves fast, so I wanted their first day to be short.',
    ],
    made: 'TypeScript, Next.js, Hono, Bun, Prisma, PostgreSQL',
    links: [
      { label: 'Open Uniloom', href: 'https://loom.psstee.me/' },
      { label: 'Code on GitHub', href: `${github}unishare-oss/uniloom` },
    ],
  },
  {
    id: 'create-adorex',
    name: 'create-adorex',
    what: 'One command that sets up a backend project. About 30 to 40 students started with it.',
    thread: 'green',
    rows: [
      { text: '"my-app"', means: 'The name you give your project.' },
      { text: 'is ready!', means: 'A server with a database, ready to build on.' },
      { text: 'Good luck! XD', means: 'The last thing it says to every student.' },
    ],
    field: { label: 'Project name', value: 'my-app', max: 12, press: 'Create' },
    tale: [
      'Setting up the same thing by hand takes 10 to 20 minutes, more if you’re new. With this it’s one command, and then the install.',
      'It’s a command and not a folder to copy, because students already knew npm create vite. “So npm create adorex feels easy for them, and kind of premium.”',
    ],
    made: 'Node.js, TypeScript, Express, Prisma, SQLite',
    links: [
      { label: 'Package on npm', href: 'https://www.npmjs.com/package/create-adorex' },
      { label: 'Code on GitHub', href: `${github}Mykal-Steele/adorex-cli` },
    ],
  },
  {
    id: 'social',
    name: 'Social',
    what: 'A feed for me and my classmates, with photos, likes and reply threads. The first app on my site.',
    thread: 'sky',
    rows: [
      { text: 'columns', means: 'Posts hang in two columns.' },
      {
        text: '[index % 2]',
        means: 'One goes left, the next goes right, and each keeps its side.',
      },
    ],
    choices: [
      { label: '6 posts', says: 'Six posts on the wall.' },
      {
        label: '4 more load',
        says: 'Four new ones come in at the bottom. The first six stay where they were.',
      },
      {
        label: 'Before this line',
        says: 'The browser dealt them all out again. Posts 4 and 5, in red, jumped to the other side while you were looking at them.',
      },
    ],
    tale: [
      '“Infinite scroll was a pain.” Every time more posts loaded, the photos you were looking at moved.',
      'Fast likes wait a tenth of a second, so ten taps on a heart are sent as one.',
    ],
    made: 'TypeScript, Next.js, Express, MongoDB, Cloudinary',
    links: [
      { label: 'Open the feed', href: '/social' },
      {
        label: 'Code on GitHub',
        href: `${github}Mykal-Steele/Adorio/blob/main/src/views/Home/utils/postColumns.ts`,
      },
    ],
  },
  {
    id: 'hosting',
    name: 'Hosting',
    what: 'Upload a file and get a link to it. Each file counts its views.',
    thread: 'red',
    rows: [
      { text: '{ $inc:', means: 'Add to a number.' },
      { text: '{ views: 1 } }', means: 'One more view.' },
    ],
    choices: [{ label: 'Open the file', says: 'Runs once each time somebody opens the link.' }],
    tale: [
      'Putting one page online usually means setting up a whole site for it. Here you drop the file and copy the link.',
    ],
    made: 'TypeScript, Next.js, Express, MongoDB',
    links: [{ label: 'Open Hosting (needs an account)', href: '/hosting' }],
  },
];

export interface Message {
  when: string;
  rows: string[];
  thread: Thread;
  note?: string;
}

// Commit messages, letter for letter. The commits are in concepts/lines.md of the research folder.
export const messages: Message[] = [
  {
    when: '26 February 2025',
    rows: ['idk-wtf-I-am-', 'doing-branch'],
    thread: 'white',
    note: 'My first merged pull request on Adorio came from a branch with this name.',
  },
  { when: '27 February', rows: ['yes'], thread: 'mint' },
  {
    when: '2 March, 4:40 in the morning',
    rows: ['# DO NOT', 'UPDATE', 'TAILWIND TO', 'VERSION 4'],
    thread: 'lemon',
    note: 'Adorio is still on version 3.',
  },
  { when: '2 March, 6:58 in the morning', rows: ['no'], thread: 'lemon' },
  { when: '3 March', rows: ['vercel damnit'], thread: 'white' },
  { when: '6 March', rows: ['installed', 'compression'], thread: 'ice' },
  {
    when: '6 March, four minutes later',
    rows: ['installed', 'compression to', 'the correct', 'folder -_-'],
    thread: 'ice',
  },
  { when: '13 March', rows: ['there was no', 'bug, there', 'never was'], thread: 'rose' },
  { when: '29 August', rows: ['wall is purple'], thread: 'lilac' },
  { when: '29 August, 88 seconds later', rows: ['reverse purple'], thread: 'lemon' },
  { when: '12 September', rows: ['idk'], thread: 'white', note: 'Eight times that day.' },
  {
    when: '6 December',
    rows: ['fix typo', 'fix typo again', 'fix typo again', 'fix typo again 2'],
    thread: 'peach',
  },
  {
    when: '11 December',
    rows: ['ah yes link', 'is broken'],
    thread: 'mint',
  },
  {
    when: '11 December, 29 seconds later',
    rows: ['ah yes link', 'is broken again'],
    thread: 'mint',
  },
  { when: '24 March 2026', rows: ['huh'], thread: 'white' },
];

// The widest a line may get, in stitches
export const room = 112;
