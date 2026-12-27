import * as THREE from 'three';
import type { Good } from './goods';
import { back, creases, front } from './labels';
import { bagSize, type Machine } from './machine';
import { area, inflate, jag, NOTCH, SHEET, split, TALL, torn, type Path, type Point } from './rip';
import { standard, texture } from './street';

// A packet you can hold, turn and tear. Two sheets cover the same shape: one is what stays in
// your hand, the other the piece that comes off. What each of them shows is drawn on a mask.

const PAD = 0.06;
const MASK = { w: 384, h: 512 };
const at = ([x, y]: Point): Point => [
  ((x + PAD) / (1 + PAD * 2)) * MASK.w,
  (1 - (y + PAD) / (TALL + PAD * 2)) * MASK.h,
];

class Sheet {
  readonly group = new THREE.Group();
  private readonly canvas = document.createElement('canvas');
  private readonly map: THREE.CanvasTexture;
  private readonly made: THREE.Material[];

  constructor(
    geometry: THREE.BufferGeometry,
    size: { w: number; h: number },
    outside: THREE.Material[],
    lining: THREE.Material,
  ) {
    this.canvas.width = MASK.w;
    this.canvas.height = MASK.h;
    this.map = new THREE.CanvasTexture(this.canvas);
    const cut = (from: THREE.Material) => {
      const material = from.clone();
      material.alphaToCoverage = true;
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uMask = { value: this.map };
        shader.uniforms.uSize = { value: new THREE.Vector2(size.w, size.h) };
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform vec2 uSize;\nvarying vec2 vRip;',
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            vRip = (position.xy / uSize + .5 + vec2(${PAD}, ${PAD / TALL})) / vec2(${1 + PAD * 2}, ${1 + (PAD * 2) / TALL});`,
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nuniform sampler2D uMask;\nvarying vec2 vRip;',
          )
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            vec4 ripped = texture2D(uMask, vRip);
            diffuseColor.a *= clamp((ripped.r - .5) / max(fwidth(ripped.r), .0001) + .5, 0., 1.);
            if (diffuseColor.a < .02) discard;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86), ripped.g);`,
          );
      };
      material.customProgramCacheKey = () => 'ripped';
      return material;
    };
    const faces = outside.map(cut);
    const inside = cut(lining);
    this.made = [...faces, inside];
    this.group.add(
      new THREE.Mesh(geometry, faces),
      new THREE.Mesh(
        geometry,
        faces.map(() => inside),
      ),
    );
  }

  // shape is what's left of the sheet, edge the line it was torn along, slits are tears that
  // stop somewhere inside it
  draw(shape: Path, edge: Path | null, slits: { path: Path; wide: number }[]) {
    const g = this.canvas.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#000';
    g.fillRect(0, 0, MASK.w, MASK.h);
    const trace = (path: Path) => {
      g.beginPath();
      path.forEach((p) => g.lineTo(...at(p)));
    };
    trace(shape.map((p) => inflate(p, PAD)));
    g.fillStyle = '#f00';
    g.fill();
    g.lineJoin = g.lineCap = 'round';
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = '#0f0';
    g.lineWidth = 7;
    if (edge?.length) {
      trace(edge);
      g.stroke();
    }
    for (const { path, wide } of slits) {
      if (path.length < 2) continue;
      const gap = (more: number): Path => {
        const one: Path = [];
        const two: Path = [];
        path.forEach((p, i) => {
          const a = path[Math.max(0, i - 1)];
          const b = path[Math.min(path.length - 1, i + 1)];
          const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const w = wide * (1 - i / (path.length - 1)) ** 0.8 + more;
          one.push([p[0] - ((b[1] - a[1]) / d) * w, p[1] + ((b[0] - a[0]) / d) * w]);
          two.push([p[0] + ((b[1] - a[1]) / d) * w, p[1] - ((b[0] - a[0]) / d) * w]);
        });
        return [...one, ...two.reverse()];
      };
      trace(gap(0.008));
      g.fillStyle = '#0f0';
      g.fill();
      g.globalCompositeOperation = 'source-over';
      trace(gap(0));
      g.fillStyle = '#000';
      g.fill();
      g.globalCompositeOperation = 'lighter';
    }
    g.globalCompositeOperation = 'source-over';
    this.map.needsUpdate = true;
  }

  dispose() {
    this.map.dispose();
    for (const material of this.made) material.dispose();
  }
}

const silver = standard('#d5dade', { metalness: 0.75, roughness: 0.36, side: THREE.BackSide });
const cardboard = standard('#cbb898', { roughness: 0.9, side: THREE.BackSide });
let folds: THREE.CanvasTexture | null = null;

export class Packet {
  readonly group = new THREE.Group();
  readonly size: { w: number; h: number };
  // Tears that didn't get anywhere yet
  slits: Path[] = [];
  // The line your own hand tore it open along
  own: Path | null = null;
  // Where the piece came from, seen from the middle of what stays
  readonly way = new THREE.Vector2();
  private readonly kept: Sheet;
  private readonly piece: Sheet;
  private readonly middle = new THREE.Vector2();
  private readonly maps: THREE.Texture[] = [];
  private shown = '';

  constructor(
    readonly good: Good,
    machine: Machine,
    env: THREE.Texture,
    sharp: number,
  ) {
    const { w, h } = bagSize(good);
    this.size = { w, h };
    const box = good.kind === 'box';
    const face = texture(front(good, sharp));
    const reverse = texture(back(good));
    this.maps.push(face, reverse);
    folds ??= new THREE.CanvasTexture(creases());
    const foil = box
      ? { roughness: 0.5, envMap: env, envMapIntensity: 0.4 }
      : {
          roughness: 0.38,
          metalness: 0.2,
          envMap: env,
          envMapIntensity: 0.5,
          bumpMap: folds,
          bumpScale: 4,
        };
    const [a, b] = [face, reverse].map((map, i) =>
      standard('#ffffff', {
        ...foil,
        map,
        emissive: '#ffffff',
        emissiveMap: map,
        emissiveIntensity: i ? 0 : 0.12,
      }),
    );
    const side = standard(box ? '#0a7cff' : good.bg, foil);
    const outside = box ? [side, side, side, side, a, b] : [a, b];
    silver.envMap = env;
    const lining = box ? cardboard : silver;
    const geometry = machine.geometries[good.kind];
    this.kept = new Sheet(geometry, this.size, outside, lining);
    this.piece = new Sheet(geometry, this.size, outside, lining);
    for (const material of [a, b, side]) material.dispose();
    this.group.add(this.kept.group, this.piece.group);
    this.show(0, 0);
  }

  // rip runs along the tear, off takes the piece away
  show(rip: number, off: number) {
    const line = this.own ?? NOTCH;
    const k = this.own ? 1 : rip;
    const key = `${k.toFixed(3)} ${this.own ? this.own.length + this.own[0].join() : ''} ${this.slits.map((s) => s.length + s.at(-1)!.join()).join(';')}`;
    if (key !== this.shown) {
      this.shown = key;
      const pieces = k === 1 ? split(SHEET, line) : null;
      const slits = this.slits.map((path) => ({
        path,
        wide: 0.012 + 0.03 * Math.min(1, path.length / 25),
      }));
      if (pieces) {
        const [kept, loose] = pieces;
        this.kept.draw(kept, line, slits);
        this.piece.draw(loose, line, slits);
        const centre = (shape: Path) => {
          const all = shape.reduce((sum, p) => [sum[0] + p[0], sum[1] + p[1]], [0, 0]);
          return new THREE.Vector2(
            all[0] / shape.length - 0.5,
            all[1] / shape.length - TALL / 2,
          ).multiplyScalar(this.size.w);
        };
        this.middle.copy(centre(loose));
        this.way.copy(this.middle).sub(centre(kept)).normalize();
      } else
        this.kept.draw(SHEET, null, [...slits, { path: torn(line, k), wide: 0.012 + 0.03 * k }]);
      this.piece.group.visible = !!pieces;
    }
    const { group } = this.piece;
    group.visible = (this.own ? 1 : rip) === 1 && off < 1;
    if (!group.visible) return;
    // Turns round its own middle while it falls
    const turn = (this.way.x || 1) * off * 1.5;
    const drift = 0.16 * (1 - (1 - off) ** 2);
    group.rotation.set(-off * 1.1, 0, -turn);
    group.position
      .set(this.middle.x, this.middle.y, 0)
      .sub(new THREE.Vector3(this.middle.x, this.middle.y, 0).applyEuler(group.rotation));
    group.position.x += this.way.x * drift;
    group.position.y += this.way.y * drift - off * off * 1.7;
    group.position.z += 0.12 * Math.min(1, off * 5);
  }

  // Tears it all the way along a line. False when the line doesn't go through
  tear(line: Path) {
    const rough = jag(line, 3);
    const pieces = split(SHEET, rough);
    if (!pieces || area(pieces[1]) < 0.004) return false;
    this.own = rough;
    return true;
  }

  // As it came out of the machine
  mend() {
    this.own = null;
    this.slits = [];
  }

  dispose() {
    this.kept.dispose();
    this.piece.dispose();
    for (const map of this.maps) map.dispose();
  }
}
