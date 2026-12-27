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
  lead: string;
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

export const home: Stop = {
  spot: 'name',
  id: 'adorio',
  name: 'Adorio',
  title: 'I build backends, and the setup that keeps them running.',
  lead: 'Everything on this table is something I made. Go on, try to break it.',
  first: 'This page reaches you through the orange cable.',
  more: 'It did break once. Read that first',
  story: [
    {
      text: 'In November 2026 my Azure access ended, and Azure was where this site lived. I’d set up a free spare somewhere else, just in case. The spare ran the whole site. It ended up mattering more than I planned.',
    },
    {
      text: 'The switch is a small program at Cloudflare. It knocks on every server every 5 minutes. Two knocks without an answer and that server’s out, two good ones and it’s back in. Then it emails me.',
    },
    {
      text: 'One thing it won’t do is send your post again when a server goes quiet halfway. The first try may already be saved, and nobody wants to say everything twice.',
    },
    {
      text: 'The site’s had five homes in under two years: Render, DigitalOcean, Azure, Northflank, and now Google Cloud in Singapore. It ships as one container, so moving means starting one thing somewhere else.',
    },
    {
      text: 'It’s called Adorio, by the way. I wanted a name that’s easy to find on search. It’s inspired by Arduino, and it sounds round. I like it.',
    },
  ],
  links: [{ label: 'See the code', href: `${github}Mykal-Steele/Adorio` }],
};

export const stops: Stop[] = [
  {
    spot: 'checkin',
    id: 'nfc-attendance',
    name: 'NFC Attendance',
    title: 'One tap, one person',
    lead: 'NFC Attendance is a check-in box three of us built in a hackathon week. It came 2nd. Tap the card. Then try to be two people.',
    first: 'The blue card is a student card. It’s never seen the red one.',
    more: 'The real box',
    story: [
      {
        text: 'This is the real one: white plastic sheet, a lot of hot glue, and pencil still on the lid. Gluing it all together took the whole night.',
        picture: picture(
          'nfc-attendance/finished-box',
          800,
          1067,
          'The finished white plastic box from above, with a touch screen and a buzzer in its slanted lid and pencil notes beside them',
        ),
      },
      {
        text: 'And this is under the lid. I wrote all the code on that little board, and most of the backend and frontend. The wires for the touch screen were the hard part.',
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
      {
        text: 'It knows four sounds. In the code, the one for no network is just called sad.',
      },
      {
        text: 'January 2026, 2nd place at the SIT IoT Hackathon at KMUTT.',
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
    title: '100 − 10 − 10 = 90',
    lead: 'A class of more than 50 built a smart city, and I led the three people who made its wallet. Send two payments at the same moment.',
    first: 'One wallet, ฿100 in it, two people about to pay.',
    more: 'Where the ฿10 went',
    story: [
      {
        text: 'Both payments look at the wallet and see 100. Both take off 10. Both write down 90. Neither did anything wrong, and one payment is gone.',
      },
      {
        text: 'So the code doesn’t do the maths any more. It tells the database to take 10 off whatever’s there, and the database does them one after the other. My commit says “fix: switch to a better topup and tranfer system”. Yes, tranfer.',
      },
      {
        text: 'The money could be real, too. You’d top up with a PromptPay QR code from SCB, an actual bank. I read their docs from 0 to 100 to get there.',
        picture: picture(
          'smartcity-financial/top-up',
          1425,
          1600,
          'The top-up page of the smart city wallet, with a balance and an amount to send',
        ),
      },
      {
        text: 'A new user and their wallet are made together or not at all, so nobody walks around the city without a pocket.',
      },
    ],
    links: [{ label: 'See the code', href: `${github}CSC290-2025/backend` }],
  },
  {
    spot: 'runner',
    id: 'coding-challenges',
    name: 'Coding Challenges',
    title: 'The $60 nap',
    lead: 'Coding Challenges is where my Java students ran their code, on a machine I set up. For a while it sat there doing nothing for about $60 a month. Hold it awake and see.',
    first: 'It’s asleep. That’s the good part.',
    more: 'How it learned to sleep',
    story: [
      {
        text: 'I mentored 18 first-years in Java, and I wanted their code checked right away instead of waiting for me. Services that run code for you charge for every run, which doesn’t work with a whole class.',
      },
      {
        text: 'So I ran my own, and made it lazy. It woke up when someone opened a problem, and turned itself off after 30 minutes without a run. About $6 a month. If you were first, you waited 24 seconds.',
      },
      {
        text: 'I had to design it so running it 24/7 doesn’t make me go bankrupt lol.',
      },
      {
        text: 'There are 16 problems, made from what the class had just learned. The JavaScript ones run right in your browser, so those cost nobody anything.',
        picture: picture(
          'coding-challenges/cover',
          1440,
          900,
          'A coding problem with an editor beside it',
        ),
      },
    ],
    links: [{ label: 'Try one', href: '/coding' }],
  },
  {
    spot: 'bot',
    id: 'chronochunk',
    name: 'ChronoChunk',
    title: 'The bot that banned lol',
    lead: 'ChronoChunk is my Discord bot. At night it looked back on the day and wrote itself rules about how to behave. Say lol to it.',
    first: 'It’s listening.',
    more: 'What it was thinking',
    story: [
      {
        text: 'It wrote four rules, and all four came from its own messages. Nobody had asked. Two of them banned “lol”, “bro” and “lmao”, so it talked to my friends like a formal letter.',
      },
      {
        text: 'Now a rule needs a real message from a real person, and you can take it back later.',
      },
      {
        text: 'Its actual job was our classes. I built it on about 183 hours of lectures, and every answer said which minute or page it came from, so you could check. A normal chatbot can just make things up.',
        picture: picture(
          'chronochunk/simulation',
          2000,
          934,
          'The bot explaining how a file is split into blocks, with lecture timestamps as sources',
        ),
      },
      {
        text: 'The hard part was how much there is to read. I kept patching, and old topics kept coming back. I should’ve designed the data handling first.',
      },
    ],
    links: [{ label: 'See the code', href: `${github}Mykal-Steele/ChronoChunk` }],
  },
  {
    spot: 'race',
    id: 'cognimax',
    name: 'CogniMax',
    title: 'My engine wins. Look at the clocks.',
    lead: 'CogniMax is my chess engine. It guesses what you’ll do next and plays what works on you. On paper it beat Stockfish, 22 moves to 27. The paper left something out.',
    first: 'CogniMax gets 4.4 seconds a move. Stockfish gets 0.03.',
    more: 'So was it a waste?',
    story: [
      {
        text: 'That race wasn’t fair. Give both the same time and Stockfish wins at least as fast. After 4,120 games, that’s the result.',
      },
      {
        text: 'The idea was that the best move in general isn’t always the most effective one. Like punching someone where they’re already hurt, or a better example lol.',
      },
      {
        text: 'What I kept from it: write down the question and the goal before you run anything, and make sure someone else can run it again.',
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
}

// Smaller things, in the order they lie on the table
export const bits: Bit[] = [
  {
    id: 'uniloom',
    name: 'Uniloom',
    text: 'Where my friends and I plan work and coding agents write it. I built the invite links and the setup that takes two commands.',
    href: `${github}unishare-oss/uniloom`,
  },
  {
    id: 'create-adorex',
    name: 'create-adorex',
    text: 'npm create adorex, and you’ve got a backend. It ends with “Good luck! XD”.',
    href: 'https://www.npmjs.com/package/create-adorex',
  },
  {
    id: 'social',
    name: 'Social',
    text: 'A feed for my class. New photos used to push the old ones into another column every time it loaded more.',
    href: '/social',
  },
  {
    id: 'hosting',
    name: 'Hosting',
    text: 'Drop a file in, get a link out. It counts who looked. You need an account for it.',
    href: '/hosting',
  },
  {
    id: 'rhythm-dots',
    name: 'Rhythm Dots',
    text: 'A rhythm game. Miss once and it’s over. You need an account to play.',
    href: '/rygame',
  },
  {
    id: 'cozytalk',
    name: 'CozyTalk',
    text: 'You get matched with a stranger and you talk. Our first mobile app.',
    href: `${github}CozyTalk/CozyTalk`,
  },
  {
    id: 'vexta',
    name: 'Vexta',
    text: 'Your phone, as a camera for your computer.',
    href: `${github}Mykal-Steele/Vexta`,
  },
  {
    id: 'mistbound',
    name: 'Mistbound',
    text: 'A 2D game from 2024. Not complete, it’s just movement and stuff.',
    href: `${github}Mykal-Steele/MistboundMain`,
  },
];

export const drawers = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map(
  (group) => ({
    group,
    skills: portfolioData.skills
      .filter((skill) => skill.group === group)
      .map(({ id, name, story }) => ({ id, name, story: story.split('\n\n')[0] })),
  }),
);
export const skillNames = drawers.flatMap((d) => d.skills.map((x) => x.name));
