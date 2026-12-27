import { portfolioData } from '../../src/views/Portfolio/data/portfolio';

type P = [number, number];
export interface Picture {
  src: string;
  alt: string;
  w: number;
  h: number;
  // A photo fills its place. Everything else is a screenshot and stays whole.
  photo?: true;
  // How much bigger than whole a screenshot may get, and which part of it to look at
  grow?: number;
  look?: P;
  // What's above and below a screenshot
  fill: [string, string];
  // Where the next picture is, from 0 to 1 across and down. A ring is a middle and a radius.
  spot: { shape: P[] } | { ring: [number, number, number] };
}

const box = (x: number, y: number, x2: number, y2: number): { shape: P[] } => ({
  shape: [
    [x, y],
    [x2, y],
    [x2, y2],
    [x, y2],
  ],
});
const alt = (id: string) => portfolioData.projects.find((p) => p.id === id)!.image!.alt;

export const pictures: Record<string, Picture> = {
  top: {
    src: '/projects/nfc-attendance/team-presenting.webp',
    alt: alt('nfc-attendance'),
    w: 1536,
    h: 1024,
    photo: true,
    look: [0.47, 0.5],
    fill: ['#3a62b8', '#16233f'],
    // The box on the table
    spot: {
      shape: [
        [0.36, 0.797],
        [0.445, 0.793],
        [0.466, 0.88],
        [0.466, 0.998],
        [0.338, 0.998],
        [0.338, 0.88],
      ],
    },
  },
  'nfc-attendance': {
    src: '/projects/nfc-attendance/finished-box.webp',
    alt: 'The finished attendance box with a touch screen and a buzzer set into its slanted lid.',
    w: 800,
    h: 1067,
    photo: true,
    look: [0.5, 0.36],
    fill: ['#57524a', '#3d3730'],
    // Its screen
    spot: {
      shape: [
        [0.552, 0.118],
        [0.728, 0.203],
        [0.553, 0.32],
        [0.362, 0.216],
      ],
    },
  },
  'smartcity-financial': {
    src: '/projects/smartcity-financial/dashboard.webp',
    alt: alt('smartcity-financial'),
    w: 1600,
    h: 874,
    grow: 1.35,
    look: [0.36, 0.5],
    fill: ['#f9fbfc', '#f9fbfc'],
    // The ring round the balance
    spot: { ring: [0.272, 0.344, 0.086] },
  },
  adorio: {
    src: '/projects/adorio/cover.webp',
    alt: alt('adorio'),
    w: 1440,
    h: 900,
    grow: 1.2,
    look: [0.62, 0.5],
    fill: ['#faf7ed', '#faf7ed'],
    // The yellow note
    spot: {
      shape: [
        [0.745, 0.238],
        [0.957, 0.252],
        [0.945, 0.594],
        [0.731, 0.572],
      ],
    },
  },
  chronochunk: {
    src: '/projects/chronochunk/study-guide.webp',
    alt: alt('chronochunk'),
    w: 2000,
    h: 1310,
    grow: 1.45,
    look: [0.34, 0.5],
    fill: ['#080614', '#0e0c21'],
    // The file it made
    spot: box(0.06, 0.206, 0.454, 0.297),
  },
  'coding-challenges': {
    src: '/projects/coding-challenges/cover.webp',
    alt: alt('coding-challenges'),
    w: 1440,
    h: 900,
    grow: 1.15,
    look: [0.5, 0.5],
    fill: ['#fefaf4', '#e1d5c0'],
    // The open problem
    spot: box(0.312, 0.37, 0.88, 0.9),
  },
  cognimax: {
    src: '/projects/cognimax/win-rate.webp',
    alt: 'Bar chart of games won in Run 4. CogniMax and the Stockfish control both win almost every game against players rated 600 to 2000.',
    w: 1600,
    h: 876,
    look: [0.5, 0.5],
    fill: ['#ffffff', '#ffffff'],
    // One of its own bars
    spot: box(0.475, 0.288, 0.511, 0.893),
  },
  uniloom: {
    src: '/projects/uniloom/cover.webp',
    alt: alt('uniloom'),
    w: 1440,
    h: 900,
    grow: 1.2,
    look: [0.505, 0.4],
    fill: ['#181818', '#18181a'],
    // The board
    spot: box(0.526, 0.232, 0.902, 0.552),
  },
  'create-adorex': {
    src: '/projects/create-adorex/cover.webp',
    alt: alt('create-adorex'),
    w: 1440,
    h: 1091,
    grow: 1.35,
    look: [0.36, 0.45],
    fill: ['#1a1a1a', '#1a1a1a'],
    // The command
    spot: box(0.113, 0.447, 0.593, 0.556),
  },
  social: {
    src: '/projects/social/cover.webp',
    alt: alt('social'),
    w: 1440,
    h: 900,
    grow: 1.25,
    look: [0.45, 0.5],
    fill: ['#fefaf4', '#e1d5c0'],
    spot: box(0.145, 0.375, 0.855, 0.515),
  },
};

export interface Shot {
  src: string;
  says: string;
}

// Every picture there is of a project, to open whole
export const shots = (id: string): Shot[] => {
  const p = portfolioData.projects.find((one) => one.id === id)!;
  const list = [
    { src: p.image!.src, says: p.image!.alt },
    ...(p.screenshots ?? []).map((s) => ({ src: s.src, says: s.caption })),
  ];
  return list.filter((s, i) => list.findLastIndex((o) => o.src === s.src) === i);
};
