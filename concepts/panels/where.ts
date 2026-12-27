// Which part of the page someone is at, and which panels have played. No DOM in here, so it can be tested.

// The last part whose top has passed a third of the window
export const reading = (tops: [string, number][], y: number, height: number) => {
  let at = tops[0][0];
  for (const [id, top] of tops) if (top <= y + height / 3) at = id;
  return at;
};

// A panel plays once, when a good part of it is in the window
export const seen = (id: string, part: number, done: Set<string>) => {
  if (part < 0.55 || done.has(id)) return false;
  done.add(id);
  return true;
};
