import { writeFileSync } from 'node:fs';

// bun concepts/panels/try.ts OUT NAME...  drawings as pictures, for looking at while they're being made
import * as bot from './scenes/bot';
import * as box from './scenes/box';
import * as chess from './scenes/chess';
import * as ends from './scenes/ends';
import * as rest from './scenes/rest';
import * as runner from './scenes/runner';
import * as spare from './scenes/spare';
import * as wallet from './scenes/wallet';

const scenes = { ...box, ...bot, ...runner, ...spare, ...wallet, ...chess, ...rest, ...ends };

const [out, ...names] = process.argv.slice(2);
const type = '<style>.a{font-family:"Potta One"}.b{font-family:Itim}</style>';
for (const name of names) {
  const made = (scenes as unknown as Record<string, (tall?: boolean) => string>)[
    name.replace('-t', '')
  ](name.endsWith('-t'));
  writeFileSync(
    `${out}/${name}.svg`,
    made.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"').replace('>', `>${type}`),
  );
}
