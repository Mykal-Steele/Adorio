// The stops of the zoom, in order, with the colours the words sit on
export const stops: { id: string; paper: string; ink: string }[] = [
  { id: 'top', paper: '#2445b8', ink: '#ffffff' },
  { id: 'nfc-attendance', paper: '#6a3317', ink: '#ffffff' },
  { id: 'smartcity-financial', paper: '#5ccbf5', ink: '#0a1b2b' },
  { id: 'adorio', paper: '#f6cf4e', ink: '#1f1a0c' },
  { id: 'chronochunk', paper: '#4038b5', ink: '#ffffff' },
  { id: 'coding-challenges', paper: '#d9c39a', ink: '#1f1a0c' },
  { id: 'cognimax', paper: '#1c6b2c', ink: '#ffffff' },
  { id: 'uniloom', paper: '#7db5ff', ink: '#0a1b2b' },
  { id: 'create-adorex', paper: '#b3211f', ink: '#ffffff' },
  { id: 'social', paper: '#ff9b62', ink: '#241206' },
];

export const tell: Record<string, { line: string; text: string[] }> = {
  'nfc-attendance': {
    line: 'Tap your card and you’re in class.',
    text: [
      'The box reads it, beeps and checks you in. A second tap isn’t counted. If your card is new, it shows a QR code and you sign up at the door.',
      'Three of us built it in a week, with 2,000 baht for parts, and it came 2nd at the KMUTT IoT hackathon. I wrote all the code inside the box and most of the backend. Gluing it all together took the whole night.',
    ],
  },
  'smartcity-financial': {
    line: 'The money part of a city.',
    text: [
      'A class of more than 50 built one smart city app. I led the team of three that made the wallets, the transfers and the PromptPay top-ups.',
      'When two payments come in at the same moment, the database adds them one after the other, so both count. This is the wallet page. The money in it is made up.',
    ],
  },
  adorio: {
    line: 'My site, and the server under it.',
    text: [
      'oakar.dev and all my small apps run on one server that I set up, host and deploy myself. It’s been on five hosts since February 2025.',
      'Every five minutes a small program checks if it answers. Two misses in a row, and visitors go to the spare.',
    ],
  },
  chronochunk: {
    line: 'A bot that knew our lectures.',
    text: [
      'You asked in Discord and it answered from our own classes, about 183 hours of them. It told you which minute or page the answer came from.',
      'Here I asked it for a study guide, and it made a PDF with 30 practice questions.',
    ],
  },
  'coding-challenges': {
    line: 'Practice for the first-years I mentored.',
    text: [
      'I mentored 18 of them in Java, so I wrote problems that check your code right in the browser.',
      'The computer that ran the code slept until somebody opened a problem. That took it from about $60 a month to about $6.',
    ],
  },
  cognimax: {
    line: 'A chess engine that plays the person.',
    text: [
      'It guesses what a player with your rating is likely to answer, and picks the move that works best against that. I ran 4,120 games for it as a research intern at the IC2 Lab at KMUTT.',
      'Both engines in the chart win almost every game. Given the same time, Stockfish wins at least as fast.',
    ],
  },
  uniloom: {
    line: 'A work tracker for teams that build with coding agents.',
    text: [
      'It’s by UniCorp, a group my friends made. The invite links are mine, and so is the setup: two commands and the whole app runs, on Windows, macOS or Linux.',
    ],
  },
  'create-adorex': {
    line: 'Type one line, get a backend.',
    text: [
      'npm create adorex gives you a project that’s ready to start. By hand that’s 10 to 20 minutes of setup.',
      'About 30 to 40 students started their class project with it.',
    ],
  },
  social: {
    line: 'The first app I put on my site.',
    text: [
      'A feed for me and my classmates, with photos, likes and reply threads.',
      'Fast taps on the heart wait a tenth of a second and leave as one request.',
    ],
  },
};
