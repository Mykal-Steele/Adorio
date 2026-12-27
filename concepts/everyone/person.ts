import type { Face } from './places';

export const FACES: Face[] = ['front', 'back', 'left', 'right'];
export const LOOKS = 20;
export const FRAMES = 4;

const skins = ['#f0c39a', '#d99b6c', '#c07f50', '#f5d3b3', '#9a6240'];
const hairs = ['#1d1a1f', '#2b211d', '#1d1a1f', '#4a2f22', '#1d1a1f'];
const tops = [
  '#ff6b57',
  '#ffc93c',
  '#ffffff',
  '#12305a',
  '#1f9d74',
  '#ff9ec0',
  '#f58a2c',
  '#2f7de0',
  '#ffffff',
  '#7a1f33',
];
const legs = ['#12305a', '#2a2a31', '#e8dcc4', '#5b6f86', '#2a2a31', '#8a5a3a', '#12305a'];

// One small person, one unit high, feet at 0,0. step is -1 to 1.
export function person(c: CanvasRenderingContext2D, look: number, face: Face, step: number) {
  const skin = skins[(look * 3) % skins.length];
  const hair = hairs[look % hairs.length];
  const top = tops[(look * 7) % tops.length];
  const leg = legs[(look * 5) % legs.length];
  const long = look % 3 === 1;
  const skirt = look % 6 === 1;
  const side = face === 'left' ? -1 : face === 'right' ? 1 : 0;
  const limb = (x1: number, y1: number, x2: number, y2: number, wide: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = wide;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  };
  const blob = (x: number, y: number, rx: number, ry: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.fill();
  };
  c.lineCap = 'round';
  // Seen from the side the legs swing, from the front they lift
  for (const s of [-1, 1]) {
    const hip = side ? s * 0.02 : s * 0.075;
    const foot = side ? s * step * 0.15 : hip;
    const up = side ? Math.max(0, s * step * side) * 0.02 : Math.max(0, s * step) * 0.09;
    limb(hip, -0.36, foot, -0.05 - up, 0.115, skirt ? skin : leg);
    blob(foot + side * 0.03, -0.035 - up, 0.075, 0.04, look % 2 ? '#fff' : '#22222a');
  }
  if (skirt) {
    c.fillStyle = leg;
    c.beginPath();
    c.moveTo(-0.13, -0.46);
    c.lineTo(0.13, -0.46);
    c.lineTo(0.19, -0.22);
    c.lineTo(-0.19, -0.22);
    c.fill();
  }
  const arm = (s: number) => {
    const x = side ? 0 : s * 0.175;
    const swing = side ? -s * step * 0.13 : s * 0.02;
    limb(x, -0.63, x + swing, -0.42, 0.088, top);
    blob(x + swing, -0.375, 0.04, 0.04, skin);
  };
  if (long && face !== 'back') blob(-side * 0.05, -0.74, side ? 0.11 : 0.16, 0.17, hair);
  if (side) arm(-1);
  const w = side ? 0.13 : 0.165;
  c.fillStyle = top;
  c.beginPath();
  c.roundRect(-w, -0.71, w * 2, 0.37, 0.09);
  c.fill();
  if (look % 5 === 2 && face !== 'front') {
    c.fillStyle = '#12305a';
    c.beginPath();
    c.roundRect(side ? -side * 0.15 - 0.06 : -0.11, -0.67, side ? 0.12 : 0.22, 0.26, 0.05);
    c.fill();
  }
  if (side) arm(1);
  else {
    arm(-1);
    arm(1);
  }
  blob(0, -0.84, 0.132, 0.14, skin);
  c.fillStyle = hair;
  c.beginPath();
  if (face === 'back') c.ellipse(0, long ? -0.82 : -0.855, 0.145, long ? 0.19 : 0.145, 0, 0, 7);
  else if (side) {
    c.ellipse(-side * 0.025, -0.875, 0.145, 0.125, 0, Math.PI, 0);
    c.ellipse(-side * 0.075, -0.85, 0.08, 0.1, 0, 0, 7);
  } else c.ellipse(0, -0.87, 0.146, 0.125, 0, Math.PI, 0);
  c.fill();
  if (face !== 'back')
    for (const x of side ? [side * 0.075] : [-0.05, 0.05]) blob(x, -0.825, 0.016, 0.02, '#22222a');
}
