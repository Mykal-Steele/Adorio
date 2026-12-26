import { useEffect, useRef } from 'react';
import type { LiveCard } from './cards';
import type { Card } from './goods';
import s from './vending.module.css';

// What comes out of a packet when there's no 3D here: the same picture, simply on the page
export function FlatCard({ card, step }: { card: Card; step: number }) {
  const box = useRef<HTMLDivElement>(null);
  const live = useRef<LiveCard | null>(null);
  const now = useRef(0);

  useEffect(() => {
    if (!card.drawn) return;
    let gone = false;
    let frame = 0;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    void import('./cards').then(({ drawnCard }) => {
      if (gone || !box.current) return;
      const made = drawnCard[card.drawn!]();
      live.current = made;
      box.current.replaceChildren(made.canvas);
      const start = performance.now();
      const draw = () => {
        now.current = calm ? 1e6 : (performance.now() - start) / 1000;
        made.at(now.current);
        frame = requestAnimationFrame(draw);
      };
      draw();
    });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      live.current = null;
    };
  }, [card]);

  useEffect(() => {
    if (step) live.current?.press?.();
    else live.current?.reset?.();
  }, [step]);

  if (card.src) return <img className={s.flatPicture} src={card.src} alt={card.alt} />;
  return <div ref={box} className={s.flatPicture} role="img" aria-label={card.alt} />;
}
