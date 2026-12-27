import { projects } from '../shared/facts';

// Where the two plates are, for every place the page can be at. Pink always goes to the left and
// blue to the right, so while one project leaves, the next one comes in from the other side.

export const cards = projects.flatMap(({ id }, i) => (i ? [id] : ['top', id, 'box']));

export interface Stop {
  card: number;
  ids: string;
}

// On a phone a project takes two stops: what you see, and then what he builds, printed over it
export const stops = (phone: boolean): Stop[] =>
  cards.flatMap((id, card) => {
    if (id === 'top')
      return phone
        ? [
            { card, ids: 'top' },
            { card, ids: 'projects' },
          ]
        : [{ card, ids: 'top projects' }];
    if (id === 'box' || !phone) return [{ card, ids: id }];
    return [
      { card, ids: id },
      { card, ids: '' },
    ];
  });

const rows = { true: stops(true), false: stops(false) };
const AWAY = 130; // vw, far enough that nothing of a plate is left

// Below 0 it's still coming, above 0 it has been there
const gone = (q: number, from: number, to: number) =>
  q < from ? Math.max(-1, q - from) : q > to ? Math.min(1, q - to) : 0;
const slide = (d: number) => Math.sign(d) * Math.abs(d) ** 1.6 * AWAY + 0;
// The words stay through the whole pull, and the next ones only come when the old plates are gone
const show = (d: number) =>
  Math.min(1, Math.max(0, d > 0 ? 1 - (d - 0.24) / 0.24 : 1 - (-d - 0.05) / 0.17));

export function plates(phone: boolean, q: number, card: number) {
  const row = rows[`${phone}`];
  const first = row.findIndex((s) => s.card === card);
  const last = row.findLastIndex((s) => s.card === card);
  // The first screen makes room for the list of projects
  const top = cards[card] === 'top';
  const pink = gone(q, first, top ? first : last);
  const blue = gone(q, top ? first : last, top ? first : last);
  return {
    pink: -slide(pink) + 0,
    blue: slide(blue),
    see: show(gone(q, first, first)),
    build: show(gone(q, last, last)),
    name: show(pink),
  };
}
