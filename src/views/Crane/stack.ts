// How the crates are piled up: x from the middle, bottom, z, size, turn. Every name can be read
// from the front. No 3D in here, so it can be tested.
export const stack: [number, number, number, number, number][] = [
  [-2.55, 0, 0.1, 1.5, 0.04],
  [-0.95, 0, 0.25, 1.6, -0.05],
  [0.75, 0, 0.05, 1.7, 0.03],
  [2.45, 0, 0.2, 1.55, -0.04],
  [4.1, 0, 0.1, 1.6, 0.05],
  [-1.85, 1.6, 0.1, 1.35, -0.07],
  [-0.25, 1.7, 0.1, 1.35, 0.06],
  [1.6, 1.7, 0.05, 1.45, -0.03],
  [3.3, 1.6, 0.1, 1.4, 0.04],
  [0.6, 3.15, 0.05, 1.2, 0.05],
  [2.45, 3.15, 0.05, 1.2, -0.05],
];

// What each of the upper ones stands on, left and right
export const under: Record<number, [number, number]> = {
  5: [0, 1],
  6: [1, 2],
  7: [2, 3],
  8: [3, 4],
  9: [6, 7],
  10: [7, 8],
};
