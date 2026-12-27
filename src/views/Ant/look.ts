import * as THREE from 'three';
import { paint, rnd, std } from './kit';

// White plastic sheet with little tubes inside. Light from behind comes through it, and the
// walls between the tubes show as fine lines. `along` is the axis the lines are counted on.
export function plastic(
  along: 'x' | 'y' | 'z',
  map: THREE.Texture | null = null,
  tint = '#f3f2ee',
) {
  const m = new THREE.MeshStandardMaterial({
    color: tint,
    roughness: 0.46,
    map,
    side: THREE.DoubleSide,
  });
  m.customProgramCacheKey = () => `plastic ${along} ${map ? 1 : 0}`;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOwn;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vOwn;')
      .replace(
        '#include <lights_physical_pars_fragment>',
        THREE.ShaderChunk.lights_physical_pars_fragment.replace(
          'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
          `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
          float behind = saturate( dot( - geometryNormal, directLight.direction ) );
          reflectedLight.directDiffuse += behind * directLight.color * vec3( 0.6, 0.55, 0.48 ) * BRDF_Lambert( material.diffuseColor );`,
        ),
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float cell = vOwn.${along} * 2.2;
        float thin = fwidth( cell );
        float wall = abs( fract( cell ) - 0.5 ) * 2.0;
        diffuseColor.rgb *= mix( 1.0, mix( 0.86, 1.0, smoothstep( 0.0, 0.32, wall ) ), 1.0 - smoothstep( 0.25, 0.7, thin ) );`,
      );
  };
  return m;
}

// The cut edge: a row of tiny squares
export function cut(long: number) {
  const { map } = paint(64, 32, (g, w, h) => {
    g.fillStyle = '#f2f1ec';
    g.fillRect(0, 0, w, h);
    const k = g.createLinearGradient(0, 5, 0, 27);
    k.addColorStop(0, '#55585c');
    k.addColorStop(1, '#a4a5a4');
    g.fillStyle = k;
    g.fillRect(9, 6, 46, 20);
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.set(Math.round(long * 2.2), 1);
  return std({ map, roughness: 0.5 });
}

export function wood() {
  const { map } = paint(1024, 1024, (g, w, h) => {
    g.fillStyle = '#4a2314';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      g.strokeStyle = `rgba(${rnd() > 0.5 ? '22,8,3' : '158,82,44'},${rnd(0.02, 0.1)})`;
      g.lineWidth = rnd(0.6, 2.6);
      const y = rnd(0, h);
      const x = rnd(-200, w);
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(
        x + 100,
        y + rnd(-3, 3),
        x + 260,
        y + rnd(-5, 5),
        x + rnd(300, 700),
        y + rnd(-4, 4),
      );
      g.stroke();
    }
    g.fillStyle = 'rgba(9,3,1,0.8)';
    for (let y = 0; y < h; y += 256) g.fillRect(0, y, w, 5);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);
  return std({ map, roughness: 0.42 });
}

// A breadboard: five holes, a groove, five holes, and the two rails outside
export function holes(wide: number, long: number, letters: string) {
  const K = 100;
  const step = 25.4;
  const { map } = paint(wide * K, long * K, (g, w, h) => {
    g.fillStyle = '#f1f0eb';
    g.fillRect(0, 0, w, h);
    const rail = letters.length === 10 ? 95 : 0;
    const left = (w - rail * 2 - 11 * step) / 2 + rail;
    const column = (i: number) => left + step * (i < 5 ? i : i + 2);
    const rows = Math.floor((h - 90) / step);
    g.fillStyle = '#d9d8d2';
    g.fillRect(left + step * 4.9, 0, step * 1.25, h);
    const hole = (x: number, y: number) => {
      g.fillStyle = '#c9c8c2';
      g.fillRect(x - 6, y - 6, 12, 12);
      g.fillStyle = '#3c3e41';
      g.fillRect(x - 4, y - 4, 8, 8);
    };
    g.textAlign = 'center';
    for (let r = 0; r < rows; r++) {
      const y = 45 + r * step;
      for (let c = 0; c < 10; c++) hole(column(c), y);
      if (rail && r % 6 !== 5) for (const x of [28, 53, w - 53, w - 28]) hole(x, y);
      if (r % 5 === 0) {
        g.fillStyle = '#8c8d8b';
        g.font = '500 15px sans-serif';
        g.fillText(String(rows - r), left - 20, y + 5);
        g.fillText(String(rows - r), column(9) + 20, y + 5);
      }
    }
    if (rail) {
      for (const [x, colour] of [
        [14, '#d8232c'],
        [67, '#2a55c8'],
        [w - 67, '#d8232c'],
        [w - 14, '#2a55c8'],
      ] as const) {
        g.fillStyle = colour;
        g.fillRect(x - 1.5, 30, 3, h - 60);
      }
    }
    g.fillStyle = '#6d6e6d';
    g.font = '600 19px sans-serif';
    [...letters].forEach((letter, c) => g.fillText(letter, column(c), h - 12));
  });
  return std({ map, roughness: 0.5 });
}
