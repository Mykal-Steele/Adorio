import { describe, expect, test } from 'bun:test';
import { Vector3 } from 'three';
import { plan, stopNames } from '../../src/views/Ant/place';
import { createCamera, FOV } from '../../src/views/Ant/camera';

const made = plan();
const LAPTOP = { aspect: 16 / 9, wide: 0.6, tall: 0.92 };
const PHONE = { aspect: 390 / 844, wide: 1, tall: 0.5 };
const last = stopNames.length - 1;

// How far from the middle of the picture something is: 1 is the edge of the room it has
function off(shot, room, spot) {
  const back = shot.eye.clone().sub(shot.at).normalize();
  const right = shot.up.clone().cross(back).normalize();
  const up = back.clone().cross(right);
  const to = spot.clone().sub(shot.eye);
  const deep = -to.dot(back);
  const half = deep * Math.tan((FOV * Math.PI) / 360);
  return [
    Math.abs(to.dot(right)) / (half * room.aspect * room.wide),
    Math.abs(to.dot(up)) / (half * room.tall),
    deep,
  ];
}

for (const [name, room] of [
  ['laptop', LAPTOP],
  ['phone', PHONE],
]) {
  describe(`the camera on a ${name}`, () => {
    const camera = createCamera(made, room);

    test('shows the ant at every stop', () => {
      stopNames.forEach((stop, i) => {
        const [x, y, deep] = off(camera.shot(i), room, made.way.spot(made.marks[i]).at);
        expect({ stop, seen: x < 1 && y < 1 && deep > 0 }).toEqual({ stop, seen: true });
      });
    });

    test('keeps the ant in the picture on the way', () => {
      for (let p = 0; p <= last; p += 0.05) {
        const [x, y, deep] = off(camera.shot(p), room, made.way.spot(camera.far(p)).at);
        expect({ p: p.toFixed(2), seen: x < 1 && y < 1 && deep > 0 }).toEqual({
          p: p.toFixed(2),
          seen: true,
        });
      }
    });

    test('never goes into a wall', () => {
      for (let p = 0; p <= last; p += 0.02) {
        const { eye } = camera.shot(p);
        expect({ p: p.toFixed(2), clear: made.shell.far(eye) > 0.45 }).toEqual({
          p: p.toFixed(2),
          clear: true,
        });
      }
    });

    test('only has the floor between it and the ant while the ant climbs through it', () => {
      for (let p = 0; p <= last; p += 0.02) {
        if (camera.through(camera.far(p))) continue;
        const { eye } = camera.shot(p);
        const { at } = made.way.spot(camera.far(p));
        let free = Infinity;
        for (let t = 0; t < 0.93; t += 0.02)
          free = Math.min(free, made.shell.far(new Vector3().lerpVectors(eye, at, t)));
        expect({ p: p.toFixed(2), clear: free > 0 }).toEqual({ p: p.toFixed(2), clear: true });
      }
    });

    test('turns without a jerk', () => {
      let before = camera.shot(0);
      for (let p = 0.01; p <= last; p += 0.01) {
        const now = camera.shot(p);
        const turn = now.up.angleTo(before.up) * (180 / Math.PI);
        const look = (s) => s.at.clone().sub(s.eye).normalize();
        const pan = look(now).angleTo(look(before)) * (180 / Math.PI);
        const step = now.eye.distanceTo(before.eye) / before.eye.distanceTo(before.at);
        expect({ p: p.toFixed(2), calm: turn < 9 && pan < 9 && step < 0.12 }).toEqual({
          p: p.toFixed(2),
          calm: true,
        });
        before = now;
      }
    });
  });
}
