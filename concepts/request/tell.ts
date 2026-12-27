// What the line does in each part, and what he did there
export const tell: Record<string, { head: string; text: string; more?: string }> = {
  'nfc-attendance': {
    head: 'A second tap isn’t counted.',
    text: 'You tap your card on the box, it beeps and you’re checked in. I wrote all the code inside the box and most of the backend. If your card is new, the box shows a QR code and you sign up at the door.',
    more: 'Three of us, one week, 2,000 baht for parts, and 2nd place at the KMUTT IoT hackathon.',
  },
  'smartcity-financial': {
    head: 'Two payments at once both count.',
    text: 'The code doesn’t read your balance and write it back. The database does the adding, so two payments at the same moment can’t overwrite each other. You top up with a real PromptPay code.',
    more: 'A class of more than 50 built the city, and I led the team of three that did the money.',
  },
  adorio: {
    head: 'If my server is down, you still get the page.',
    text: 'Every five minutes a small program checks if the server answers. Two misses in a row and visitors go to the spare. oakar.dev and all my small apps run on it, and they’ve lived on five hosts since February 2025.',
    more: 'When my Azure access ended, the free spare ran the whole site.',
  },
  chronochunk: {
    head: 'It reads the lectures so you don’t have to.',
    text: 'You asked in Discord, and the bot answered from our own classes. It had about 183 hours of recordings, cut into pieces of 75 seconds. One search looked for meaning and one for exact words, and the answer came with the minute it was from.',
  },
  'coding-challenges': {
    head: 'The computer slept until you needed it.',
    text: 'The machine that runs your code woke up when somebody opened a problem, and turned itself off after 30 quiet minutes. That took it from about $60 a month to about $6.',
    more: 'I made it for the 18 first-years I mentored in Java.',
  },
  cognimax: {
    head: 'It guesses your reply before you play.',
    text: 'A chess engine for people, not for computers. It guesses what a player with your rating is likely to answer, and picks the move that works best against that.',
    more: 'My research internship at the IC2 Lab. Given the same time, Stockfish wins at least as fast.',
  },
  uniloom: {
    head: 'Everybody’s work crosses in one place.',
    text: 'A work tracker for teams that build with coding agents, by UniCorp, a group my friends made. The invite links are mine, and so is the setup: two commands and the whole app runs, on Windows, macOS or Linux.',
  },
  'create-adorex': {
    head: 'One line, and the backend is there.',
    text: 'You type npm create adorex and get a project that’s ready to start. By hand that’s 10 to 20 minutes of setup.',
    more: 'About 30 to 40 students started their class project with it.',
  },
  social: {
    head: 'Tap as fast as you want.',
    text: 'A feed for me and my classmates, with photos, likes and reply threads. Fast taps on the heart wait a tenth of a second and leave as one request.',
  },
  hosting: {
    head: 'One file, one link.',
    text: 'You drop in a file and get a short address for it. Each one counts how often it’s opened. It’s been up since June 2026.',
  },
};
