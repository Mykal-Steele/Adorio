import { describe, expect, it } from 'bun:test';
import { stopNames } from '../../src/views/Ant/place.ts';
import { roomFor, view, frames } from '../../src/views/Ant/view.ts';

const same = (px) => stopNames.map(() => px);

describe('how the window is shared between the picture and the words', () => {
  it('puts the picture on the right of the words on a wide window', () => {
    for (const [w, h] of [
      [1440, 810],
      [1920, 1080],
      [1024, 768],
      [844, 390],
    ]) {
      const room = roomFor(w, h, same(400));
      expect([w, (room.mid - room.wide / 2) * w >= w * 0.37]).toEqual([w, true]);
      expect([w, (room.mid + room.wide / 2) * w <= w]).toEqual([w, true]);
      expect(room.words(3)).toBe(0);
    }
  });
  it('puts it above them on a phone, under the menu, with room for all the words', () => {
    for (const [w, h] of [
      [390, 844],
      [360, 740],
      [430, 932],
    ])
      for (const need of [200, 330, 420]) {
        const room = roomFor(w, h, same(need));
        for (let i = 0; i < stopNames.length; i++) {
          const top = (room.sink(i) - room.free(i) / 2) * h;
          const low = (room.sink(i) + room.free(i) / 2) * h;
          expect(top).toBeGreaterThanOrEqual(56);
          expect(room.words(i)).toBeGreaterThanOrEqual(low);
          expect([need, room.words(i) + need <= h]).toEqual([need, true]);
        }
      }
  });
  it('shows all of what a stop is about above the words on a phone', () => {
    const needs = same(400);
    const [w, h] = [390, 844];
    const room = roomFor(w, h, needs);
    stopNames.forEach((name, i) => {
      const { k } = view(i, room);
      expect([name, frames[i].h / k <= room.free(i) * h + 1, frames[i].w / k <= w + 1]).toEqual([
        name,
        true,
        true,
      ]);
    });
  });
});
