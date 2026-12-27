// Who each thing is for, and what he did
export const tell: Record<string, { who: string; text: string[] }> = {
  'nfc-attendance': {
    who: 'For everybody who comes to class.',
    text: [
      'You tap your card on the box, it beeps, and the next person can go. A second tap isn’t counted, and if your card is new you sign up right there.',
      'Three of us built it in a week, with 2,000 baht for parts. I wrote all the code inside the box and most of the backend, and it came 2nd at the KMUTT IoT hackathon.',
    ],
  },
  'smartcity-financial': {
    who: 'For a class of more than 50.',
    text: [
      'Every team built a part of one city, and all the money went through ours. I led the three of us who made the wallets, the transfers and the PromptPay top-ups.',
      'With that many people, two payments reach one wallet at the same moment. The database does the adding, so both arrive.',
    ],
  },
  adorio: {
    who: 'For whoever opens the page.',
    text: [
      'oakar.dev and all my small apps run on one server. Every five minutes a small program checks if it answers. Two misses in a row, and everybody gets sent to the spare.',
      'When my Azure access ended, the free spare ran the whole site.',
    ],
  },
  chronochunk: {
    who: 'For 3 to 5 classmates.',
    text: [
      'That’s how many use my Discord bot regularly. It had about 183 hours of our lectures, and when it answered from them it said which minute it was from.',
    ],
  },
  'coding-challenges': {
    who: 'For 18 first-years.',
    text: [
      'I mentored them in Java and wanted them to practise, so I wrote problems that check your code right in the browser.',
      'The computer that ran it slept until one of them opened a problem, and turned itself off after 30 quiet minutes. That took it from about $60 a month to about $6.',
    ],
  },
  cognimax: {
    who: 'For players who make mistakes.',
    text: [
      'Most chess engines plan for a perfect reply. Mine guesses what a player with your rating is likely to answer, and picks the move that works best against that.',
      'It was my research internship at the IC2 Lab. Given the same time, Stockfish wins at least as fast.',
    ],
  },
  uniloom: {
    who: 'For teams that build with coding agents.',
    text: [
      'A work tracker by UniCorp, a group my friends made. It shows who’s on what, people and agents, before they get in each other’s way.',
      'I made the invite links and the setup: two commands and the whole app runs, on Windows, macOS or Linux.',
    ],
  },
  'create-adorex': {
    who: 'For 30 to 40 students about to start.',
    text: [
      'Setting up a backend by hand takes 10 to 20 minutes. With npm create adorex it’s one command, and about that many students started their class project with it.',
    ],
  },
  social: {
    who: 'For my class.',
    text: [
      'A feed with photos, likes and reply threads. About 20 people used it when the whole class was on it, and about 5 still do.',
      'Fast taps on a heart wait a tenth of a second and leave as one request.',
    ],
  },
  hosting: {
    who: 'For anyone you send the link to.',
    text: [
      'You drop in a file and get a short address for it. Each one counts how often it’s opened. It’s been up since June 2026.',
    ],
  },
};
