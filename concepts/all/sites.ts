import type { Host } from '../shared/page';

// Every version that's online. host is its address, HOST.oakar.dev
export const groups = [
  { key: 'watch', title: 'Scroll and watch' },
  { key: 'facts', title: 'Straight to the facts' },
  { key: 'three', title: '3D, best on a laptop' },
] as const;

export type Site = {
  host: Host;
  name: string;
  line: string;
  group: (typeof groups)[number]['key'];
};

export const sites: Site[] = [
  {
    host: 'langton',
    group: 'watch',
    name: 'Langton',
    line: 'Ants turn tiles over by one small rule, and that puts every picture together.',
  },
  {
    host: 'water',
    group: 'watch',
    name: 'Water',
    line: 'There’s a tap on the menu. Letters pour out and run over everything I made.',
  },
  {
    host: 'oo',
    group: 'watch',
    name: 'Oo',
    line: 'The two circles at the end of my name act out everything I’ve made.',
  },
  {
    host: 'request',
    group: 'watch',
    name: 'One line',
    line: 'Your request is a white line. It runs down the page and through each project.',
  },
  {
    host: 'minute',
    group: 'watch',
    name: 'One minute',
    line: 'Ten projects in a one-minute film, cut out of paper.',
  },
  {
    host: 'everyone',
    group: 'watch',
    name: 'Everyone',
    line: 'The people I made it all for walk into a new shape for each project.',
  },
  {
    host: 'closer',
    group: 'watch',
    name: 'Closer',
    line: 'Every picture has the next project inside it. Scroll and you go in.',
  },
  {
    host: 'panels',
    group: 'watch',
    name: 'Panels',
    line: 'A comic about what went wrong in each project, and how I fixed it.',
  },
  {
    host: 'guess',
    group: 'watch',
    name: 'Guess',
    line: 'A chess knight jumps to the thing you’re about to press.',
  },
  {
    host: 'takes',
    group: 'facts',
    name: 'How long it takes',
    line: 'My work sorted by time, from 0 seconds to 22 months.',
  },
  {
    host: 'inks',
    group: 'facts',
    name: 'Two inks',
    line: 'Pink is what you see. Blue is what I build behind it.',
  },
  {
    host: 'should',
    group: 'facts',
    name: 'It should',
    line: 'Every project as a test. Red is how it goes without my part, green is with it.',
  },
  {
    host: 'lines',
    group: 'facts',
    name: 'Lines',
    line: 'One real line of code from each project, in cross-stitch.',
  },
  {
    host: 'marble',
    group: 'three',
    name: 'Marble',
    line: 'A wooden marble run. Each marble is a request that rolls through every project.',
  },
  {
    host: 'tangle',
    group: 'three',
    name: 'Tangle',
    line: 'A mess of wires hangs in front of a lamp. Its shadow is a drawing.',
  },
  {
    host: 'crane',
    group: 'three',
    name: 'Crane',
    line: 'Everything I’ve made is in one blue container, and you’re the crane.',
  },
  {
    host: 'break',
    group: 'three',
    name: 'Break',
    line: 'A table full of machines, and you can try to break every one.',
  },
  {
    host: 'vending',
    group: 'three',
    name: 'Vending',
    line: 'A vending machine in rainy Bangkok sells my projects.',
  },
  {
    host: 'ant',
    group: 'three',
    name: 'Ant',
    line: 'An ant walks through a box I glued together in one night.',
  },
];
