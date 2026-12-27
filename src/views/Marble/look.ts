import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { type } from './fonts';
import { paint, rnd, std, type Draw } from './kit';

export const ink = '#2a1b10';
export const paints = {
  red: '#df4128',
  blue: '#2350c8',
  sun: '#f6b521',
  green: '#1f8a5b',
  sky: '#3f9fd6',
  pink: '#ef8fa6',
  black: '#262320',
  white: '#fbf7ee',
};
export type Paint = keyof typeof paints;
export const glass = ['#e8341c', '#1d4fe0', '#ffb400', '#12915a', '#9a3fd1'];

// Long wavy lines, the way a sheet of birch looks when it's peeled off the log
const grain =
  (base: string, line: string, much: number): Draw =>
  (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < much; i++) {
      const x = rnd(0, w);
      const wave = rnd(4, 26);
      const turn = rnd(0, 6);
      g.strokeStyle = line;
      g.globalAlpha = rnd(0.02, 0.13);
      g.lineWidth = rnd(0.6, 3.4);
      g.beginPath();
      for (let y = -10; y <= h + 10; y += h / 24)
        g.lineTo(x + Math.sin((y / h) * Math.PI * 2 + turn) * wave, y);
      g.stroke();
    }
    g.globalAlpha = 1;
  };

export function createLook(renderer: THREE.WebGLRenderer) {
  const maker = new THREE.PMREMGenerator(renderer);
  const env = maker.fromScene(new RoomEnvironment(), 0.03).texture;
  maker.dispose();

  const sheet = paint(1024, 1024, grain('#ecd8b4', '#9a6a34', 150)).map;
  sheet.wrapS = sheet.wrapT = THREE.MirroredRepeatWrapping;
  const plank = paint(256, 256, grain('#e6c896', '#8a5a28', 60)).map;
  plank.wrapS = plank.wrapT = THREE.RepeatWrapping;
  plank.repeat.set(0.08, 0.08);

  const coat = {} as Record<Paint, THREE.MeshStandardMaterial>;
  for (const [name, color] of Object.entries(paints))
    coat[name as Paint] = std({ color, roughness: 0.42, envMap: env, envMapIntensity: 0.5 });
  const wood = std({ map: plank, roughness: 0.62, envMap: env, envMapIntensity: 0.35 });
  const steel = std({ color: '#c9ccd0', metalness: 0.9, roughness: 0.28, envMap: env });
  const tube = new THREE.MeshPhysicalMaterial({
    color: '#dff1f4',
    transparent: true,
    opacity: 0.3,
    roughness: 0.06,
    clearcoat: 1,
    envMap: env,
    envMapIntensity: 1.1,
    depthWrite: false,
  });

  const balls = glass.map((colour) => {
    const c = new THREE.Color(colour);
    const { map } = paint(256, 128, (g, w, h) => {
      g.fillStyle = `#${c.clone().lerp(new THREE.Color('#fff'), 0.08).getHexString()}`;
      g.fillRect(0, 0, w, h);
      // The twisted ribbon inside
      for (const [shift, tone, wide] of [
        [0, '#ffffff', 15],
        [0.5, `#${c.clone().multiplyScalar(0.3).getHexString()}`, 20],
      ] as const) {
        g.strokeStyle = tone;
        g.globalAlpha = 0.85;
        g.lineWidth = wide;
        for (const lap of [-1, 0, 1]) {
          g.beginPath();
          for (let y = 0; y <= h; y += 4)
            g.lineTo((shift + lap + 0.22 * Math.sin((y / h) * 6)) * w + y * 0.5, y);
          g.stroke();
        }
      }
    });
    return new THREE.MeshPhysicalMaterial({
      map,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMap: env,
      envMapIntensity: 1.15,
      emissive: c,
      emissiveIntensity: 0.16,
    });
  });
  // Light that went through the glass, in the middle of its shadow
  const spot = paint(64, 64, (g) => {
    const k = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    k.addColorStop(0, 'rgba(255,255,255,0.95)');
    k.addColorStop(0.45, 'rgba(255,255,255,0.5)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, 64, 64);
  }).map;
  const spots = glass.map(
    (color) =>
      new THREE.MeshBasicMaterial({
        color,
        map: spot,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
  );

  // A painted board with words on it, `w` by `h` centimetres
  const board = (w: number, h: number, draw: Draw) => {
    const k = 34;
    const { map, redraw } = paint(Math.round(w * k), Math.round(h * k), (g) => {
      g.scale(k, k);
      draw(g, w, h);
    });
    const face = std({ map, roughness: 0.5, envMap: env, envMapIntensity: 0.3 });
    return { face, redraw };
  };

  return { env, sheet, coat, wood, steel, tube, balls, spots, board };
}
export type Look = ReturnType<typeof createLook>;

// Words in centimetres, made smaller when they'd run over the edge
export function words(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  {
    colour = ink,
    weight = 700,
    align = 'center' as CanvasTextAlign,
    most = Infinity,
  }: { colour?: string; weight?: number; align?: CanvasTextAlign; most?: number } = {},
) {
  g.fillStyle = colour;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.font = `${weight} ${size}px ${type}`;
  const wide = g.measureText(text).width;
  if (wide > most) g.font = `${weight} ${(size * most) / wide}px ${type}`;
  g.fillText(text, x, y);
}
