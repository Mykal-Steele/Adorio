import { describe, expect, it } from 'bun:test';
import { Knight } from '../../src/views/Guess/knight.ts';

const walls = { left: 0, right: 1000, top: 0, bottom: 800 };
const spot = { x: 300, y: 300 };
const run = (knight, ms) => {
  for (let t = 0; t < ms; t += 16) knight.step(16, spot, walls);
};
const sitting = () => {
  const knight = new Knight();
  knight.put(spot);
  return knight;
};

describe('the knight when you beat him', () => {
  it('falls on his side after a wrong guess and gets up by himself', () => {
    const knight = sitting();
    knight.trip();
    run(knight, 350);
    expect(Math.abs(knight.tilt)).toBeGreaterThan(1.2);
    run(knight, 1400);
    expect(Math.abs(knight.tilt)).toBeLessThan(0.05);
  });
  it('falls when he lands, if he was still in the air', () => {
    const knight = sitting();
    knight.jump({ x: 500, y: 300 });
    knight.trip();
    run(knight, 60);
    expect(knight.mode).toBe('jumps');
    run(knight, 650);
    expect(Math.abs(knight.tilt)).toBeGreaterThan(1.2);
  });
  it('is up at once when he has somewhere to go', () => {
    const knight = sitting();
    knight.trip();
    run(knight, 300);
    knight.jump({ x: 500, y: 300 });
    run(knight, 700);
    expect(knight.mode).toBe('sits');
    expect(Math.abs(knight.tilt)).toBeLessThan(0.1);
  });
  it('stays down once he has given up', () => {
    const knight = sitting();
    knight.resigned = true;
    run(knight, 6000);
    expect(Math.abs(knight.tilt)).toBeGreaterThan(1.3);
    knight.resigned = false;
    run(knight, 900);
    expect(Math.abs(knight.tilt)).toBeLessThan(0.05);
  });
});
