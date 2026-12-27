/** Hands out the letters of some words one by one, in order, and starts again at the end */
export function spell(words: string[]): () => string {
  const letters = [...words.join('').replace(/\s+/g, '')];
  let i = 0;
  return () => letters[i++ % letters.length];
}
