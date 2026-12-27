// The container's size, and where everything to the right of it stands, counted from its middle
export const LONG = 15;
export const HIGH = 3;
export const DEEP = 3;
export const ROOMS = 5;
export const ROOM = LONG / ROOMS;
export const POST = 0.17;

export const roomX = (i: number) => -LONG / 2 + ROOM * (i + 0.5);

export const CRATES = 13.2;
export const BOARD = 22.7;
export const TRUCK = 35;
export const CAB = 44.6;
