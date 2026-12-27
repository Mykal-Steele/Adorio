import type { Fact } from './facts';

// Things he made that the older versions of the site left out
const github = 'https://github.com/Mykal-Steele/';
const code = 'Code on GitHub';

export const more: Fact[] = [
  {
    name: 'blueWin',
    text: 'For laptops with Linux and Windows. It copies the Bluetooth keys over, so your headphones don’t have to be paired again.',
    href: `${github}blueWin`,
    goes: code,
  },
  {
    name: 'asus-camera-shutter',
    text: 'Makes the camera cover key of a ZenBook work on Linux. It’s a small kernel module, built on other people’s work.',
    href: `${github}asus-camera-shutter`,
    goes: code,
  },
  {
    name: 'claude-secret-rotation',
    text: 'A plugin that changes a project’s keys and passwords everywhere they’re used, and puts the old ones back if a step fails.',
    href: `${github}claude-secret-rotation`,
    goes: code,
  },
  {
    name: 'crisp',
    text: 'Design rules for coding agents, so their pages don’t all look the same.',
    href: `${github}crisp`,
    goes: code,
  },
  {
    name: 'SirenFlow',
    text: 'A hackathon prototype. A simulated ambulance sends its position, and an AI model decides if the light ahead should turn green.',
    href: `${github}SirenFlow`,
    goes: code,
  },
  {
    name: 'Dawlance',
    text: 'A trip planner. You pick the places, and it lays them out day by day with the weather.',
  },
  {
    name: 'Korean words',
    text: 'Cards with sound for learning beginner Korean, with each syllable drawn stroke by stroke.',
    href: '/learn-korean',
    goes: 'Open the cards',
  },
  {
    name: 'Prisma class',
    text: 'A starter project for Express and Prisma, with a guide that goes through it step by step.',
    href: `${github}Prisma_Class`,
    goes: code,
  },
  {
    name: 'ReMem',
    text: 'Puts a formula on your whole screen and keeps it there until you upload a file.',
    href: `${github}ReMem`,
    goes: code,
  },
  {
    name: 'Game Clock',
    text: 'A chess clock for two, made in Unity.',
    href: `${github}GameClock`,
    goes: code,
  },
  {
    name: 'BallsEat',
    text: 'A small Unity game. You’re a ball, and you eat other balls to grow.',
    href: `${github}BallsEat`,
    goes: code,
  },
  {
    name: 'Dino',
    text: 'Another small Unity game. Triangles come at you and you jump over them.',
    href: `${github}Dino`,
    goes: code,
  },
];
