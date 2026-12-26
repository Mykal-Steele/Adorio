import * as THREE from 'three';
import { paint, rnd } from './kit';

// The wooden table, the yard past its end, the leaves over it and the sun going round it

const PLANK = 2.35;
const TILE = 12;

function wood() {
  const W = 1024;
  const H = 2048;
  const planks = 3;
  const px = W / planks;
  const draw = (g: CanvasRenderingContext2D) => {
    const bases = ['#6f2f1c', '#642716', '#7a3722'];
    for (let n = 0; n < planks; n++) {
      const x0 = n * px;
      g.save();
      g.beginPath();
      g.rect(x0, 0, px, H);
      g.clip();
      g.fillStyle = bases[n];
      g.fillRect(x0, 0, px, H);
      const phase = rnd(0, 6);
      const drift = (y: number) =>
        Math.sin((y / H) * Math.PI * 2 + phase) * 16 +
        Math.sin((y / H) * Math.PI * 6 + phase * 2) * 5;
      const knot = { x: x0 + rnd(0.3, 0.7) * px, y: rnd(0.25, 0.75) * H };
      for (let i = 0; i < 420; i++) {
        const x = x0 + rnd(-20, px + 20);
        const dark = rnd() < 0.62;
        g.strokeStyle = dark ? '#3c1209' : '#c8713f';
        g.globalAlpha = dark ? rnd(0.04, 0.2) : rnd(0.03, 0.13);
        g.lineWidth = rnd(0.6, 3.4);
        g.beginPath();
        for (let y = 0; y <= H; y += 32) {
          const near = Math.exp(-(((y - knot.y) / 90) ** 2));
          const side = Math.sign(x - knot.x) || 1;
          const push = near * 26 * Math.exp(-Math.abs(x - knot.x) / 46) * side;
          g.lineTo(x + drift(y) + push, y);
        }
        g.stroke();
      }
      g.fillStyle = '#2c0d07';
      for (let i = 0; i < 900; i++) {
        const y = rnd(0, H);
        g.globalAlpha = rnd(0.08, 0.32);
        g.fillRect(x0 + rnd(0, px), y, rnd(0.7, 1.6), rnd(6, 30));
      }
      const eye = g.createRadialGradient(knot.x, knot.y, 2, knot.x, knot.y, 24);
      eye.addColorStop(0, 'rgba(38,10,5,.85)');
      eye.addColorStop(0.6, 'rgba(60,20,10,.45)');
      eye.addColorStop(1, 'rgba(60,20,10,0)');
      g.globalAlpha = 1;
      g.fillStyle = eye;
      g.save();
      g.translate(knot.x + drift(knot.y), knot.y);
      g.scale(0.7, 1.5);
      g.translate(-knot.x, -knot.y);
      g.fillRect(knot.x - 30, knot.y - 30, 60, 60);
      g.restore();
      g.restore();
      g.globalAlpha = 1;
      g.fillStyle = '#1d0704';
      g.fillRect(x0 - 3, 0, 6, H);
      g.fillStyle = 'rgba(226,140,90,.35)';
      g.fillRect(x0 + 3, 0, 2, H);
    }
    // Where a knife went through the plastic and into the table
    g.strokeStyle = '#d98a5c';
    for (let i = 0; i < 26; i++) {
      const x = rnd(0, W);
      const y = rnd(60, H - 60);
      const a = rnd() < 0.7 ? rnd(-0.12, 0.12) : rnd(1.2, 1.9);
      const long = rnd(30, 190);
      g.globalAlpha = rnd(0.12, 0.42);
      g.lineWidth = rnd(0.7, 1.7);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long);
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  const { map } = paint(W, H, draw);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  return map;
}

function yard() {
  // Paving stones with grass between them, and bushes, all out of focus
  const { map } = paint(1024, 400, (g, w, h) => {
    g.fillStyle = '#5d7a3c';
    g.fillRect(0, 0, w, h);
    g.filter = 'blur(7px)';
    for (let row = 0; row < 5; row++)
      for (let i = -1; i < 9; i++) {
        g.fillStyle = ['#cfc6b2', '#c2b8a3', '#d9d1bf', '#b9ae98'][Math.floor(rnd(0, 4))];
        g.fillRect(i * 128 + (row % 2) * 60 + rnd(-4, 4), row * 82 + rnd(-3, 3), 112, 68);
      }
    g.filter = 'blur(12px)';
    for (let i = 0; i < 90; i++) {
      const near = rnd();
      g.fillStyle = ['#2f5a26', '#47752f', '#234a22', '#6d9440'][Math.floor(rnd(0, 4))];
      g.globalAlpha = 0.85;
      g.beginPath();
      const x = near < 0.5 ? rnd(-20, w * 0.3) : rnd(w * 0.72, w + 20);
      g.ellipse(x, rnd(0, h), rnd(12, 42), rnd(10, 26), rnd(0, 3), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    g.filter = 'none';
  });
  return map;
}

function leafShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.2, 0.12, 0.24, 0.5, 0, 0.95);
  s.bezierCurveTo(-0.24, 0.5, -0.2, 0.12, 0, 0);
  return new THREE.ShapeGeometry(s, 5);
}

const mix = (a: THREE.Color, b: string, t: number) => a.lerp(tmp.set(b), t);
const tmp = new THREE.Color();
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createTable(scene: THREE.Scene, phone: boolean, calm: boolean) {
  const map = wood();
  const material = new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.6,
    roughness: 0.46,
  });
  const top = new THREE.Mesh(new THREE.BufferGeometry(), material);
  top.receiveShadow = true;
  scene.add(top);

  const beyond = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: yard(), toneMapped: false }),
  );
  beyond.rotation.x = -Math.PI / 2;
  scene.add(beyond);
  const lip = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.5, 0.3),
    new THREE.MeshStandardMaterial({ color: '#5a2213', roughness: 0.5 }),
  );
  scene.add(lip);

  const leaves: { group: THREE.Group; phase: number }[] = [];
  const leaf = leafShape();
  const unseen = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  function grow(from: number, to: number, wide: number) {
    for (const old of leaves) scene.remove(old.group);
    leaves.length = 0;
    const step = 7.5;
    let side = 1;
    for (let z = from; z < to; z += step) {
      side = -side;
      const branch = new THREE.Group();
      const count = phone ? 26 : 44;
      const mesh = new THREE.InstancedMesh(leaf, unseen, count);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      const at = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        const along = i / count;
        at.position.set(
          -side * along * 4.6,
          rnd(-0.6, 0.6),
          Math.sin(along * 5) * 0.8 + rnd(-0.7, 0.7),
        );
        at.rotation.set(-Math.PI / 2 + rnd(-0.5, 0.5), 0, rnd(-1.4, 1.4) + (side * Math.PI) / 2);
        at.scale.setScalar(rnd(0.7, 1.35));
        at.updateMatrix();
        mesh.setMatrixAt(i, at.matrix);
      }
      branch.add(mesh);
      branch.position.set(side * (wide / 2 + 0.6), 7, z + rnd(-1, 1));
      scene.add(branch);
      leaves.push({ group: branch, phase: rnd(0, 6) });
    }
  }

  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(phone ? 1536 : 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const sky = new THREE.HemisphereLight('#d7e8ff', '#a35a3a', 1.2);
  scene.add(sky);
  const bulb = new THREE.SpotLight('#ffdcae', 0, 30, 0.6, 0.85, 1.1);
  bulb.castShadow = true;
  bulb.shadow.mapSize.setScalar(1024);
  bulb.shadow.bias = -0.0006;
  bulb.shadow.normalBias = 0.03;
  bulb.shadow.autoUpdate = false;
  // The lamp hangs under the leaves, so they don't cast in its light
  bulb.shadow.camera.near = 4.5;
  scene.add(bulb, bulb.target);

  const dir = new THREE.Vector3();
  let gust = 0;
  return {
    material,
    blow(power: number) {
      gust = Math.min(1.6, gust + power);
    },
    // The table runs from `from` to `to`, `wide` across
    lay(from: number, to: number, wide: number) {
      top.geometry.dispose();
      const long = to - from;
      top.geometry = new THREE.PlaneGeometry(wide, long);
      top.rotation.x = -Math.PI / 2;
      top.position.set(0, 0, (from + to) / 2);
      map.repeat.set(wide / (PLANK * 3), long / TILE);
      map.offset.set(0.5 - wide / (PLANK * 3) / 2, 0);
      const across = Math.max(wide * 1.15, 20);
      beyond.scale.set(across, across * 0.45, 1);
      beyond.position.set(0, -2, from - across * 0.225 + 2.2);
      lip.scale.x = wide;
      lip.position.set(0, -0.25, from + 0.02);
      grow(from + 1, to + 6, wide);
    },
    // `day` goes from 0 in the morning to 1 at night
    light(day: number, at: THREE.Vector3, reach: number, lampAt: THREE.Vector3, lit = 1) {
      const night = smooth(0.87, 0.985, day);
      const low = smooth(0.55, 0.86, day);
      const early = 1 - smooth(0, 0.3, day);
      const around = THREE.MathUtils.lerp(-0.85, 0.95, Math.min(1, day / 0.88));
      const high = 0.62 + Math.sin(Math.min(1, day / 0.88) * Math.PI) * 0.42 - low * 0.18;
      dir.set(Math.sin(around) * Math.cos(high), Math.sin(high), Math.cos(around) * Math.cos(high));
      sun.position.copy(at).addScaledVector(dir, 34);
      sun.target.position.copy(at);
      sun.target.updateMatrixWorld();
      sun.intensity = 3.5 * (1 - night) * (1 - low * 0.12);
      sun.color.set('#fff8ee');
      mix(sun.color, '#ffe9cc', early * 0.7);
      mix(sun.color, '#ffb37c', low);
      const cam = sun.shadow.camera;
      if (cam.right !== reach) {
        cam.left = -reach;
        cam.right = reach;
        cam.top = reach;
        cam.bottom = -reach;
        cam.near = 4;
        cam.far = 64;
        cam.updateProjectionMatrix();
      }
      sky.color.set('#d9e9ff');
      mix(sky.color, '#ffdcc0', low * 0.5);
      mix(sky.color, '#4a5f92', night);
      sky.groundColor.set('#a35a3a');
      mix(sky.groundColor, '#1a0d12', night);
      sky.intensity = 1.6 - low * 0.1 - night * (0.75 + 0.4 * (1 - lit));
      bulb.intensity = night * 74 * Math.max(0, lit);
      bulb.shadow.autoUpdate = night > 0.01;
      bulb.position.copy(lampAt).add(tmpv.set(0.6, 9.5, 1.5));
      bulb.target.position.copy(lampAt);
      bulb.target.updateMatrixWorld();
      return night;
    },
    step(dt: number, time: number) {
      if (calm) return;
      gust *= Math.exp(-dt * 0.9);
      const power = 1 + gust * 3;
      for (const { group, phase } of leaves) {
        group.rotation.x = Math.sin(time * 0.7 + phase) * 0.05 * power;
        group.rotation.z = Math.sin(time * 1.1 + phase * 2) * 0.035 * power;
      }
    },
  };
}
const tmpv = new THREE.Vector3();

export type Table = ReturnType<typeof createTable>;
