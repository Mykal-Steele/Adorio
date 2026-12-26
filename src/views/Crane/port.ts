import * as THREE from 'three';
import { homes } from './content';
import { type } from './fonts';
import { add, bar, box, decal, group, mix, paint, Pile, rnd, rod, std, type Kit } from './kit';
import { LONG, DEEP } from './container';
import { GAP, spots } from './path';

const plots = homes.map((home, i) => ({ ...home, x: spots[i], next: i === 5 }));

export const BEAM = 12;
const EDGE = -11;
const HAZE = '#dbe9e6';

export function createPort(kit: Kit, scene: THREE.Scene, small: boolean) {
  scene.background = new THREE.Color(HAZE);
  const fog = (scene.fog = new THREE.Fog(HAZE, 60, 190));

  scene.add(new THREE.HemisphereLight('#dff0f5', '#b9a58a', 1.5));
  // Light thrown back by the pale ground, so the rooms aren't caves
  const bounce = new THREE.DirectionalLight('#ffeccc', 0.75);
  bounce.position.set(2, 1.5, 10);
  scene.add(bounce);
  const sun = new THREE.DirectionalLight('#fff0d2', 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1536 : 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // Concrete slabs, with joints, patches, oil and tyre marks
  const slab = paint(1024, 1024, (g, w, h) => {
    g.fillStyle = '#cfc6b6';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < 2; x++)
      for (let y = 0; y < 2; y++) {
        g.fillStyle = `rgba(${rnd() > 0.5 ? '255,248,232' : '120,106,88'}, ${rnd(0.03, 0.12)})`;
        g.fillRect((x * w) / 2, (y * h) / 2, w / 2, h / 2);
      }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${rnd() > 0.5 ? '90,80,68' : '255,250,240'}, ${rnd(0.03, 0.16)})`;
      g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 4));
    }
    for (let i = 0; i < 9; i++) {
      const [x, y, r] = [rnd(80, w - 80), rnd(80, h - 80), rnd(14, 60)];
      const spot = g.createRadialGradient(x, y, 0, x, y, r);
      spot.addColorStop(0, `rgba(66,58,50,${rnd(0.08, 0.24)})`);
      spot.addColorStop(1, 'rgba(66,58,50,0)');
      g.fillStyle = spot;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.fillStyle = 'rgba(88,78,66,.55)';
    for (const t of [0, 0.5]) {
      g.fillRect(t * w, 0, 4, h);
      g.fillRect(0, t * h, w, 4);
    }
  });
  slab.map.wrapS = slab.map.wrapT = THREE.RepeatWrapping;
  const wide = 260;
  const deep = 60;
  slab.map.repeat.set(wide / 9, deep / 9);
  const ground = add(
    new THREE.PlaneGeometry(wide, deep),
    std({ map: slab.map, roughness: 0.92 }),
    scene,
    0,
    0,
    EDGE + deep / 2,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;

  // The edge of the quay: a stone lip, a yellow line, bollards and tyres
  const quay = new Pile();
  quay.put(kit.cream, box(wide, 0.35, 0.8), 0, 0.02, EDGE);
  quay.put(kit.dark, box(wide, 5, 0.6), 0, -2.6, EDGE - 0.1);
  for (let x = -120; x <= 60; x += 7.5) {
    const post = rod(0.26, 0.55, 14, 0.2);
    quay.put(kit.dark, post, x, 0.45, EDGE + 0.05);
    quay.put(kit.dark, rod(0.36, 0.16, 14), x, 0.78, EDGE + 0.05);
  }
  // Rails for the crane
  for (const z of [-3.6, -9.2]) quay.put(kit.steel, box(wide, 0.05, 0.12), 0, 0.02, z);
  quay.done(scene);

  // The plots, painted on the ground. A darker patch shows where it stood the longest.
  const marks = plots.map((plot) => {
    const mark = decal(
      scene,
      GAP - 1,
      7.4,
      (g, w, h) => {
        const u = w / (GAP - 1);
        const [bx, by, bw, bh] = [0.4 * u, 0.4 * u, w - 0.8 * u, (DEEP + 0.9) * u];
        g.strokeStyle = plot.next ? '#f6b91d' : '#ffffff';
        g.globalAlpha = 0.92;
        g.lineWidth = 0.13 * u;
        if (plot.next) g.setLineDash([0.75 * u, 0.4 * u]);
        g.strokeRect(bx, by, bw, bh);
        g.setLineDash([]);
        if (!plot.next) {
          g.fillStyle = 'rgba(96,62,40,.2)';
          g.fillRect(w / 2 - (LONG / 2) * u, by + 0.45 * u, LONG * u, DEEP * u);
        }
        g.fillStyle = plot.next ? '#f6b91d' : '#ffffff';
        g.font = `700 ${1.5 * u}px ${type.paint}`;
        g.fillText(plot.host, bx, by + bh + 1.45 * u);
        const long = g.measureText(plot.host).width;
        g.font = `600 ${0.72 * u}px ${type.text}`;
        g.fillText(plot.when, bx + long + 0.5 * u, by + bh + 1.42 * u);
        // Worn by tyres
        g.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 260; i++) {
          g.globalAlpha = rnd(0.15, 0.6);
          g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 14), rnd(1, 3));
        }
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
      },
      small ? 768 : 1280,
    );
    mark.mesh.rotation.x = -Math.PI / 2;
    mark.mesh.position.set(plot.x, 0.012, 1.35);
    return mark.mesh;
  });

  // The river
  const water = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        time: { value: 0 },
        deep: { value: new THREE.Color('#2f8f8c') },
        light: { value: new THREE.Color('#8fd0c4') },
      },
    ]),
    vertexShader: `
      varying vec2 at;
      #include <fog_pars_vertex>
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        at = world.xz;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 deep;
      uniform vec3 light;
      varying vec2 at;
      #include <fog_pars_fragment>
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec2 p = at * vec2(0.16, 0.62);
        float a = noise(p + vec2(time * 0.32, time * 0.1));
        float b = noise(p * 2.3 - vec2(time * 0.24, -time * 0.16));
        float wave = a * 0.6 + b * 0.4;
        float glint = smoothstep(0.66, 0.71, wave);
        float dark = smoothstep(0.44, 0.34, wave);
        vec3 c = mix(deep, deep * 0.82, dark);
        c = mix(c, light, glint * 0.75);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(420, 120), water);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, -1.6, EDGE - 60);
  scene.add(river);

  // The far bank: trees, low houses, a few towers, all soft in the morning haze
  const bank = new Pile();
  const leaves = [std({ color: '#5d9a6d', roughness: 1 }), std({ color: '#7bb07a', roughness: 1 })];
  const walls = [
    std({ color: '#f1e6d2', roughness: 1 }),
    std({ color: '#e7b79a', roughness: 1 }),
    std({ color: '#c9d9da', roughness: 1 }),
  ];
  const far = EDGE - 74;
  bank.put(leaves[0], box(420, 2.6, 8), 0, -0.7, far);
  for (let x = -190; x < 190; x += rnd(2, 5)) {
    const r = rnd(1.1, 2.5);
    const tall = rnd(1.2, 3.6);
    const z = far + rnd(-1, 4);
    for (let i = 0; i < 4; i++) {
      const crown = new THREE.IcosahedronGeometry(r * (i ? rnd(0.5, 0.8) : 1), 2);
      const a = i * 2.2 + x;
      bank.put(
        leaves[rnd() > 0.6 ? 0 : 1],
        crown,
        x + (i ? Math.cos(a) * r * 0.8 : 0),
        tall + (i ? Math.sin(a) * r * 0.45 : 0),
        z,
      );
    }
  }
  for (let x = -190; x < 190; x += rnd(5, 15)) {
    const tall = rnd() > 0.78 ? rnd(12, 27) : rnd(3.5, 8);
    const w = rnd(4, 9);
    bank.put(walls[Math.floor(rnd(0, 3))], box(w, tall, 5), x, tall / 2, far - rnd(6, 14));
  }
  bank.done(scene).forEach((m) => {
    m.castShadow = m.receiveShadow = false;
  });

  // A long-tail boat, passing now and then
  const boat = group(scene, -80, -1.45, EDGE - 26);
  const hull = new THREE.CylinderGeometry(0.75, 0.75, 9, 3, 1);
  hull.rotateZ(Math.PI / 2);
  hull.rotateX(Math.PI / 2 + Math.PI / 6);
  hull.scale(1, 0.55, 1);
  add(hull, kit.wood, boat, 0, 0.3, 0);
  add(bar([4.3, 0.4, 0], [6.4, 1.9, 0], 0.13), kit.wood, boat);
  add(box(5, 0.07, 1.4), kit.yellow, boat, -0.8, 1.75, 0);
  for (const x of [-3, 1.4]) add(rod(0.04, 1.4, 6), kit.dark, boat, x, 1.05, 0.5);
  add(bar([-4.2, 0.6, 0], [-7.6, -0.2, 0], 0.05), kit.dark, boat);

  return {
    sun,
    // The crates and the truck stand on the next plots over
    clear(hidden: boolean, home: number, ahead: number) {
      marks.forEach((mark, i) => {
        mark.visible = i <= home || (!hidden && ahead > 0.01);
        (mark.material as THREE.Material).opacity = i <= home ? 1 : ahead;
      });
    },
    light(x: number, z: number, reach: number, far: number) {
      fog.near = far + 28;
      fog.far = far + 155;
      const s = sun.shadow.camera;
      if (Math.abs(s.right - reach) > 0.5) {
        s.left = s.bottom = -reach;
        s.right = s.top = reach;
        s.updateProjectionMatrix();
      }
      // Whole texels only, or the shadows crawl while the camera moves
      const texel = (reach * 2) / sun.shadow.mapSize.x;
      const at = Math.round(x / texel) * texel;
      sun.position.set(at - 17, 30, z + 23);
      sun.target.position.set(at, 0, z);
    },
    step(dt: number, time: number) {
      water.uniforms.time.value = time;
      boat.position.x = mix(-100, 90, (time * 0.02) % 1);
      boat.position.y = -1.45 + Math.sin(time * 1.3) * 0.06;
      boat.rotation.z = Math.sin(time * 1.1) * 0.012;
    },
  };
}

// The crane: a red portal on rails behind the container, with a beam reaching out over it
export function createCrane(kit: Kit, scene: THREE.Scene) {
  const crane = group(scene);
  const pile = new Pile();
  const near = -3.6;
  const back = -9.2;
  const side = 4.6;
  for (const x of [-side, side]) {
    pile.put(kit.red, bar([x, 0.8, near], [x * 0.5, BEAM + 1.2, near], 0.3, 4));
    pile.put(kit.red, bar([x, 0.8, back], [x * 0.5, BEAM + 1.2, back], 0.3, 4));
    pile.put(kit.red, bar([x * 0.93, 1.9, near], [x * 0.93, 1.9, back], 0.2, 4));
    pile.put(kit.red, bar([x * 0.55, BEAM, near], [x * 0.9, 2, back], 0.12, 6));
    for (const z of [near, back]) {
      pile.put(kit.dark, box(1.9, 0.5, 0.6), x, 0.62, z);
      for (const w of [-0.55, 0.55]) {
        const wheel = rod(0.3, 0.2, 18);
        wheel.rotateX(Math.PI / 2);
        pile.put(kit.steel, wheel, x + w, 0.33, z);
      }
    }
  }
  for (const z of [near, back]) pile.put(kit.red, box(side * 1.15, 0.5, 0.5), 0, BEAM + 1.1, z);
  // Two beams out over the quay, tied back to a mast
  for (const x of [-0.85, 0.85]) {
    pile.put(kit.red, box(0.32, 0.7, 19), x, BEAM + 0.9, -1.2);
    pile.put(kit.red, bar([x, BEAM + 1, near], [x * 0.4, BEAM + 6, near - 0.6], 0.16, 4));
    pile.put(kit.cable, bar([x * 0.4, BEAM + 5.9, near - 0.6], [x, BEAM + 1.2, 6.6], 0.045, 6));
    pile.put(
      kit.cable,
      bar([x * 0.4, BEAM + 5.9, near - 0.6], [x, BEAM + 1.2, back - 1], 0.045, 6),
    );
  }
  for (let z = -10; z <= 8; z += 2.25) pile.put(kit.red, box(1.5, 0.16, 0.16), 0, BEAM + 0.75, z);
  // Machine house and the driver's cabin
  pile.put(kit.cream, box(2.6, 1.7, 3), 0, BEAM + 2.1, back + 0.6);
  pile.put(kit.cream, box(1.5, 1.4, 1.5), 2.2, BEAM - 0.35, -2.4);
  pile.put(kit.dark, box(1.3, 0.75, 0.05), 2.2, BEAM - 0.2, -1.63);
  pile.put(kit.dark, box(0.05, 0.75, 1.2), 2.96, BEAM - 0.2, -2.4);
  pile.done(crane);

  // The trolley under the beam
  const trolley = new Pile();
  trolley.put(kit.dark, box(2.6, 0.4, 1.5), 0, BEAM + 0.35, 0);
  for (const x of [-0.85, 0.85]) {
    const drum = rod(0.26, 1.2, 16);
    drum.rotateX(Math.PI / 2);
    trolley.put(kit.steel, drum, x, BEAM + 0.05, 0);
  }
  trolley.done(crane);

  // The frame that grabs the container, and its four cables
  const spreader = group(scene);
  const grab = new Pile();
  grab.put(kit.yellow, box(3.4, 0.42, 1.5), 0, 0.42, 0);
  for (const z of [-0.45, 0.45]) grab.put(kit.yellow, box(LONG - 0.3, 0.24, 0.26), 0, 0.26, z);
  for (const x of [-1, 1]) {
    grab.put(kit.yellow, box(0.3, 0.24, DEEP - 0.05), x * (LONG / 2 - 0.15), 0.24, 0);
    for (const z of [-1, 1]) {
      grab.put(kit.dark, box(0.2, 0.18, 0.2), x * (LONG / 2 - 0.14), 0.06, z * (DEEP / 2 - 0.13));
      const wheel = rod(0.24, 0.14, 16);
      wheel.rotateX(Math.PI / 2);
      grab.put(kit.steel, wheel, x * 1.25, 0.82, z * 0.5);
    }
  }
  grab.done(spreader);
  const lines = Array.from({ length: 4 }, () => {
    const line = add(rod(0.03, 1, 6), kit.cable, scene);
    line.frustumCulled = false;
    return line;
  });
  const from = new THREE.Vector3();
  const to = new THREE.Vector3();
  const way = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  return {
    crane,
    spreader,
    // Where the beam is and where the frame hangs
    set(hook: number, x: number, y: number, angle: number) {
      crane.position.x = hook;
      spreader.position.set(x, y, 0);
      spreader.rotation.z = angle;
      spreader.updateMatrix();
      lines.forEach((line, i) => {
        const sx = i % 2 ? 1 : -1;
        const sz = i < 2 ? 1 : -1;
        from.set(hook + sx * 0.85, BEAM + 0.05, sz * 0.5);
        to.set(sx * 1.25, 0.82, sz * 0.5).applyMatrix4(spreader.matrix);
        way.subVectors(to, from);
        line.position.copy(from).addScaledVector(way, 0.5);
        line.scale.y = way.length();
        line.quaternion.setFromUnitVectors(up, way.normalize());
      });
    },
  };
}
