import { portfolioData } from '@/views/Portfolio/data/portfolio';

// The short version of everything on the site, for lists. The long versions live in portfolio.ts.

export interface Fact {
  name: string;
  text: string;
  when?: string;
  href?: string;
  // What pressing it does, when that isn't obvious
  goes?: string;
}

const github = 'https://github.com/';

export const projects: (Fact & { id: string })[] = [
  {
    id: 'nfc-attendance',
    name: 'NFC Attendance',
    text: 'A box you tap your card on to check in to class. 2nd place at a KMUTT hackathon.',
    href: `${github}kmutt-iot-hackathon-group-8/backend`,
    goes: 'Code on GitHub',
  },
  {
    id: 'smartcity-financial',
    name: 'Smart City wallet',
    text: 'Wallets, transfers and PromptPay top-ups for a class project of more than 50 people. I led the team of three.',
    href: `${github}CSC290-2025/backend`,
    goes: 'Code on GitHub',
  },
  {
    id: 'adorio',
    name: 'Adorio',
    text: 'This site and the apps on it. I build it, host it and deploy it myself.',
    href: `${github}Mykal-Steele/Adorio`,
    goes: 'Code on GitHub',
  },
  {
    id: 'chronochunk',
    name: 'ChronoChunk',
    text: 'A Discord bot for my classes. It answers from our own lectures and says where it found the answer.',
    href: `${github}Mykal-Steele/ChronoChunk`,
    goes: 'Code on GitHub',
  },
  {
    id: 'coding-challenges',
    name: 'Coding Challenges',
    text: 'Practice problems for the Java class I mentored. You write the code in the browser and it’s checked right away.',
    href: '/coding',
    goes: 'Opens the problems',
  },
  {
    id: 'cognimax',
    name: 'CogniMax',
    text: 'A chess engine that plays against your likely mistakes. My research internship at KMUTT.',
    href: `${github}Mykal-Steele/CogniMax`,
    goes: 'Code on GitHub',
  },
  {
    id: 'uniloom',
    name: 'Uniloom',
    text: 'A work tracker for teams that build with coding agents. I made the invite links and the two-command setup.',
    href: `${github}unishare-oss/uniloom`,
    goes: 'Code on GitHub',
  },
  {
    id: 'create-adorex',
    name: 'create-adorex',
    text: 'One command that sets up a backend project. About 30 to 40 students started with it.',
    href: 'https://www.npmjs.com/package/create-adorex',
    goes: 'Package on npm',
  },
  {
    id: 'social',
    name: 'Social',
    text: 'A feed for me and my classmates, with photos, likes and reply threads. The first app on this site.',
    href: '/social',
    goes: 'Opens the feed',
  },
  {
    id: 'hosting',
    name: 'Hosting',
    text: 'Upload a file and get a link to it. Each file counts its views.',
    href: '/hosting',
    goes: 'You need an account',
  },
];

export const smaller: Fact[] = [
  {
    name: 'CozyTalk',
    text: 'Our first mobile app, in Flutter and Firebase. You get matched with a stranger and you talk.',
    href: `${github}CozyTalk/CozyTalk`,
    goes: 'Code on GitHub',
  },
  {
    name: 'Vexta',
    text: 'Lets you use your phone as a camera for your computer.',
    href: `${github}Mykal-Steele/Vexta`,
    goes: 'Code on GitHub',
  },
  {
    name: 'Rhythm Dots',
    text: 'A rhythm game in the browser. Hit the dots in time with the music.',
    href: '/rygame',
    goes: 'You need an account',
  },
  {
    name: 'Mistbound',
    text: 'A 2D Unity game from 2024. Not complete, it’s just movement and stuff.',
    href: `${github}Mykal-Steele/MistboundMain`,
    goes: 'Code on GitHub',
  },
  {
    name: 'ArchMaster',
    text: 'Exam prep for my computer architecture class.',
    href: '/cao/',
    goes: 'Opens the app',
  },
  {
    name: 'Runway',
    text: 'My finance tracker. A daily budget that carries over what I save or overspend.',
    href: '/finance',
    goes: 'You need an account',
  },
  {
    name: 'SCB API guides',
    text: 'How to use the bank’s DeepLink and Direct Debit APIs, written for the Smart City class.',
    href: '/smartcity',
    goes: 'Opens the guides',
  },
];

export const jobs: (Fact & { when: string })[] = [
  {
    name: 'Software engineer intern, Issa Compass',
    when: 'Since December 2026',
    text: 'A visa services platform. I work on the web app, the iOS app and the dashboards, build backend APIs, and fix concurrency bugs in production.',
  },
  {
    name: 'Java mentor, KMUTT',
    when: 'August to December 2026',
    text: 'Weekly sessions, code review and exam prep for 18 first-years. I built Coding Challenges so they could practise.',
  },
  {
    name: 'Research intern, IC2 Lab at KMUTT',
    when: 'June to July 2026',
    text: 'My own project, CogniMax, under Dr. Jonathan Hoyin Chan. I planned every run and wrote it down so it can be repeated.',
  },
  {
    name: 'Web development mentor, KMUTT',
    when: 'January to June 2026',
    text: 'I taught SQLite, Express and Prisma in class, and graded all of the roughly 60 students at the final hackathon.',
  },
  {
    name: 'Hardware and backend, KMUTT IoT hackathon',
    when: 'January 2026',
    text: 'One week, three people and 2,000 baht for parts. The check-in box came 2nd.',
  },
  {
    name: 'Financial team lead, Smart City',
    when: 'August to December 2025',
    text: 'I split the work for my team of three and ran the meetings where we decided how transfers and the bank part work.',
  },
  {
    name: 'Computer Science, KMUTT',
    when: 'Until 2028',
    text: 'Third year, in Bangkok. I also study business online at the University of the People, on a scholarship.',
  },
];

const said: Record<string, string> = {
  'isc2-cc':
    'Security principles, access control, networks, incident response and security operations.',
  'google-it-support':
    'Six courses: troubleshooting, networking, operating systems, system administration and security.',
  'java-programming-i':
    'From the University of Helsinki. It counts as 5 ECTS for their own students.',
  'python-crash-course': 'About 20 hours of Python basics, and short scripts that automate things.',
  'meta-coding-interview': 'Data structures, algorithms, and explaining a solution out loud.',
  msa: 'I share Microsoft Learn resources and go to community events.',
  'ef-set-english': '88 out of 100, which is C2. Reading 92, listening 83.',
};

export const certificates: Fact[] = portfolioData.certificates.map((c) => ({
  name: c.name,
  text: said[c.id] ?? c.summary,
  when: c.issued,
  href: c.verifyUrl,
  goes: 'Verify',
}));

export const community: Fact[] = [
  {
    name: 'Microsoft Student Ambassadors',
    when: 'Since April 2026',
    text: 'The Azure credit that came with it hosted most of my projects until November 2026.',
  },
  {
    name: 'Google Developer Group',
    when: 'Since October 2025',
    text: 'GDG on Campus KMUTT and GDG Cloud Bangkok. I go to their events.',
  },
];
