// Game cognimax_e1200_g008 from run 4 in the public CogniMax repo
// (cognimax_run/run4/games/cognimax_elo1200.pgn). CogniMax has white.
const played: [string, string][] = [
  ['d2d4', 'd4'],
  ['d7d5', 'd5'],
  ['c2c4', 'c4'],
  ['c8f5', 'Bf5'],
  ['c4d5', 'cxd5'],
  ['d8d5', 'Qxd5'],
  ['b1c3', 'Nc3'],
  ['d5c6', 'Qc6'],
  ['e2e4', 'e4'],
  ['f5e4', 'Bxe4'],
  ['f1b5', 'Bb5'],
  ['e4g2', 'Bxg2'],
  ['d4d5', 'd5'],
  ['c6b5', 'Qxb5'],
  ['c3b5', 'Nxb5'],
  ['b8a6', 'Na6'],
  ['d1a4', 'Qa4'],
  ['g2h1', 'Bxh1'],
  ['b5d6', 'Nd6+'],
  ['e8d8', 'Kd8'],
  ['a4e8', 'Qe8#'],
];

export interface Move {
  from: string;
  to: string;
  name: string;
}

export const game = {
  moves: played.map(
    ([squares, name]): Move => ({
      from: squares.slice(0, 2),
      to: squares.slice(2),
      name,
    }),
  ),
  // The move it wrote its guess next to, and what it guessed
  trap: { after: 5, text: 'It expects Qxd5, 89%' },
};

export type Board = Map<string, string>;

// Capital letters are white
export function boardAfter(count: number): Board {
  const board: Board = new Map();
  'rnbqkbnr'.split('').forEach((piece, i) => {
    const file = 'abcdefgh'[i];
    board.set(`${file}8`, piece);
    board.set(`${file}7`, 'p');
    board.set(`${file}2`, 'P');
    board.set(`${file}1`, piece.toUpperCase());
  });
  for (const move of game.moves.slice(0, count)) {
    const piece = board.get(move.from);
    if (!piece) continue;
    board.delete(move.from);
    board.set(move.to, piece);
  }
  return board;
}
