import { lines } from './lines';

// What the page's position does to the cloth. Every project is a piece of one long strip. Leaving
// a stop first unpicks the end of its line and then pulls the strip on. Arriving sews the next one.

export const cards = ['top', ...lines.map((l) => l.id)];

export interface Stop {
  card: number;
  ids: string;
}

// A phone shows the line first and then what it does
export const stops = (phone: boolean): Stop[] =>
  cards.flatMap((id, card) => {
    const list = id === 'top' ? 'projects' : '';
    if (!phone) return [{ card, ids: id === 'top' ? list : id }];
    return [
      { card, ids: id === 'top' ? '' : id },
      { card, ids: list },
    ];
  });

const rows = { true: stops(true), false: stops(false) };
const between = (x: number) => Math.min(1, Math.max(0, x));

// Slow, then quick, then slow, so a small pull only moves the cloth a little
const ease = (x: number) => {
  const a = x ** 1.6;
  return a / (a + (1 - x) ** 1.6);
};

// How many cloths have gone by
export function strip(phone: boolean, q: number) {
  const list = rows[`${phone}`];
  const i = Math.min(Math.floor(q), list.length - 1);
  const from = list[i].card;
  const to = list[i + 1]?.card ?? from;
  return from + (to - from) * ease(q - i);
}

const ends = (phone: boolean, card: number) => {
  const list = rows[`${phone}`];
  return [list.findIndex((s) => s.card === card), list.findLastIndex((s) => s.card === card)];
};

// How much of a card's line is sewn
export function sewn(phone: boolean, q: number, card: number) {
  const [first, last] = ends(phone, card);
  const away = q < first ? first - q : q > last ? q - last : 0;
  return between(1 - away / 0.65);
}

// 0 is the line, 1 is what it does. On a laptop both are there at once
export function stage(phone: boolean, q: number, card: number) {
  return phone ? between(q - ends(phone, card)[0]) : 0;
}

export const rowShare = (share: number, i: number, of: number) => between(share * of - i);
