import { bands } from './bands';

// One stop of the page. Band 0 is the first screen. On a phone a band has two: its words, then what
// you can try, in the same place under the same time
interface Stop {
  id: string;
  band: number;
  trying: boolean;
}

export function stops(phone: boolean): Stop[] {
  const all = ['projects', ...bands.map((b) => b.id)];
  if (!phone) return all.map((id, band) => ({ id, band, trying: false }));
  return all.flatMap((id, band) => [
    // The list of projects is the second half of the first screen
    { id: band ? id : '', band, trying: false },
    { id: band ? '' : id, band, trying: true },
  ]);
}

const part = (n: number) => Math.min(Math.max(n, 0), 1);
// How much of a band has come in at q, and how much of the part you can try
export const filled = (phone: boolean, q: number, band: number) => ({
  here: part(q - (phone ? band * 2 : band) + 1),
  trying: phone ? part(q - band * 2) : 0,
});
