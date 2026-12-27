'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { drawings } from './drawings';
import { stops, strands, type Stop } from './stops';
import { swiped } from './turn';
import { Sound } from './sound';
import type { CombRow, TangleScene } from './scene';
import s from './tangle.module.css';

const COMB = stops.findIndex((stop) => stop.drawing === 'comb');
const WORK = stops.findIndex((stop) => stop.id === 'work');
const BOX = stops.findIndex((stop) => stop.id === 'check-in-box');

function Words({ text, from = 0 }: { text: string; from?: number }) {
  return text.split(' ').map((word, i) => (
    <span
      key={i}
      className={s.word}
      style={{ animationDelay: `${Math.min(from + i * 13, 460)}ms` }}
    >
      {word}{' '}
    </span>
  ));
}

// Whatever covers the wires gets its own step in the browser's history, so Back uncovers them
type Cover = 'menu' | 'story' | 'strand';
function cover(kind: Cover) {
  const { state } = history;
  if (state?.tangle) history.replaceState({ ...state, tangle: kind }, '');
  else history.pushState({ ...state, tangle: kind }, '');
}

function Sketch({ stop }: { stop: Stop }) {
  if (stop.drawing === 'comb') {
    return (
      <svg viewBox="0 -18 240 170" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <path key={i} d={`M34 ${14 + i * 16} L${206 - i * i * 2.6} ${14 + i * 16}`} />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 -18 240 170" aria-hidden="true">
      {drawings[stop.drawing].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export default function Tangle() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<TangleScene | null>(null);
  const sound = useRef<Sound | null>(null);
  const story = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [slide, setSlide] = useState(0);
  const [strand, setStrand] = useState<number | null>(null);
  const [touched, setTouched] = useState<number | null>(null);
  const [rows, setRows] = useState<CombRow[]>([]);
  const [noisy, setNoisy] = useState(false);
  const [flat, setFlat] = useState(false);
  const stop = stops[index];

  const go = useCallback((to: number) => {
    const next = Math.max(0, Math.min(stops.length - 1, to));
    setOpen(false);
    setMenu(false);
    setStrand(null);
    if (history.state?.tangle) history.replaceState({ ...history.state, tangle: undefined }, '');
    scene.current?.go(next);
    if (!scene.current) setIndex(next);
  }, []);

  const uncover = useCallback(() => {
    if (history.state?.tangle) return history.back();
    setOpen(false);
    setMenu(false);
    setStrand(null);
  }, []);
  const openStory = useCallback(() => {
    cover('story');
    setOpen(true);
  }, []);
  const openStrand = useCallback((i: number) => {
    cover('strand');
    setStrand(i);
  }, []);

  const goId = (id: string) => go(stops.findIndex((x) => x.id === id));

  useEffect(() => {
    let gone = false;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    sound.current = new Sound();
    void import('./scene').then(({ TangleScene: Scene }) => {
      if (gone || !canvas.current) return;
      try {
        const made = new Scene(
          canvas.current,
          stops,
          strands.map((x) => x.uses),
          {
            onStop: (i) => {
              setIndex(i);
              setOpen(false);
              setStrand(null);
              const hash = i ? `#${stops[i].id}` : location.pathname;
              history.replaceState(history.state, '', hash);
            },
            onTap: () => {
              if (history.state?.tangle) history.back();
              else if (stops[made.index].open) openStory();
            },
            onStrand: (i, picked) => (picked && i !== null ? openStrand(i) : setTouched(i)),
            onCatch: () => sound.current?.catch(),
            onPluck: (i, strength) => sound.current?.pluck(i, strands.length, strength),
            onLayout: () =>
              queueMicrotask(() => scene.current && setRows(scene.current.combRows())),
          },
          still,
        );
        scene.current = made;
        setRows(made.combRows());
        const wanted = stops.findIndex((x) => `#${x.id}` === location.hash);
        if (wanted > 0) made.go(wanted, true);
      } catch {
        // No WebGL here: the page still works, with the drawings as plain lines
        setFlat(true);
      }
    });
    const onBack = () => {
      const covered = history.state?.tangle as Cover | undefined;
      setMenu(covered === 'menu');
      setOpen(covered === 'story');
      setStrand(null);
      const wanted = Math.max(
        0,
        stops.findIndex((x) => `#${x.id}` === location.hash),
      );
      if (scene.current) scene.current.go(wanted);
      else setIndex(wanted);
    };
    addEventListener('popstate', onBack);
    return () => {
      gone = true;
      removeEventListener('popstate', onBack);
      scene.current?.dispose();
      scene.current = null;
      sound.current?.dispose();
    };
  }, [openStory, openStrand]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') {
        uncover();
      }
      if (menu) return;
      const reading = open || strand !== null;
      if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (reading) return;
      else if (e.key === 'ArrowDown' || e.key === 'PageDown') go(index + 1);
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') go(index - 1);
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(stops.length - 1);
    };
    const onWheel = (e: WheelEvent) => {
      if (menu) return;
      const box = story.current;
      if ((open || strand !== null) && box && box.scrollHeight > box.clientHeight + 4) {
        // Reading: the wheel scrolls the story wherever the mouse is
        if (!box.contains(e.target as Node)) box.scrollBy({ top: e.deltaY });
        return;
      }
      scene.current?.roll(e.deltaY + e.deltaX);
    };
    // A finger moving up or down goes on or back, sideways turns the wires
    let first: { x: number; y: number } | null = null;
    const onTouch = (e: TouchEvent) => {
      const strumming = index === COMB && e.target === canvas.current;
      const busy = menu || open || strand !== null || strumming || e.touches.length > 1;
      first = busy ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onLift = (e: TouchEvent) => {
      if (!first) return;
      const { clientX, clientY } = e.changedTouches[0];
      const way = swiped(clientX - first.x, clientY - first.y);
      first = null;
      // After the wires have let go of the finger
      if (way) setTimeout(() => go(index + way));
    };
    addEventListener('keydown', onKey);
    addEventListener('touchstart', onTouch, { passive: true });
    addEventListener('touchend', onLift, { passive: true });
    addEventListener('wheel', onWheel, { passive: true });
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('touchstart', onTouch);
      removeEventListener('touchend', onLift);
      removeEventListener('wheel', onWheel);
    };
  }, [go, index, menu, open, strand, uncover]);

  useEffect(() => {
    scene.current?.raise(open || menu);
    scene.current?.setDim(menu || (open && !!stop.list));
    if (open) setSlide(0);
    if (story.current) story.current.scrollTop = 0;
  }, [open, menu, stop]);

  useEffect(() => {
    scene.current?.showSlide(open ? (stop.slides?.[slide]?.src ?? null) : null);
  }, [open, slide, stop]);

  useEffect(() => {
    scene.current?.pick(strand ?? -1);
  }, [strand]);

  // The story moves the slides on as you read it
  const onStoryScroll = () => {
    const box = story.current;
    if (!box || !open) return;
    const line = box.getBoundingClientRect().top + box.clientHeight * 0.42;
    let now = 0;
    box.querySelectorAll<HTMLElement>('[data-slide]').forEach((p) => {
      if (p.getBoundingClientRect().top < line) now = Number(p.dataset.slide);
    });
    if (box.scrollTop + box.clientHeight > box.scrollHeight - 4) {
      now = Math.max(now, 0);
    }
    setSlide(now);
  };

  const turnOn = () => {
    const next = !noisy;
    setNoisy(next);
    void sound.current?.set(next).then(() => {
      if (!next) return;
      if (index === BOX) sound.current?.checkedIn();
      else
        [0, 5, 10].forEach((r, i) => setTimeout(() => sound.current?.pluck(r, 27, 0.7), i * 110));
    });
  };

  const openStop = (on: boolean) => {
    if (!on) return uncover();
    openStory();
    if (index === BOX) sound.current?.checkedIn();
  };

  const slides = stop.slides ?? [];
  const chosen = strand === null ? null : strands[strand];
  const list = open && !menu ? stop.list : undefined;

  return (
    <div
      className={s.page}
      data-flat={flat || undefined}
      data-menu={menu || undefined}
      data-list={list ? '' : undefined}
    >
      <canvas
        ref={canvas}
        className={s.canvas}
        role="img"
        aria-label={`A tangle of jumper wires in front of a lamp. ${stop.shadow}`}
      />

      {flat && (
        <div className={s.flat}>
          <Sketch stop={stop} />
        </div>
      )}

      <header className={s.top}>
        <button type="button" className={s.name} onClick={() => go(0)}>
          Oakar Oo
        </button>
        <nav aria-label="Main">
          <button
            type="button"
            aria-expanded={menu}
            onClick={() => {
              if (menu) return uncover();
              cover('menu');
              setOpen(false);
              setStrand(null);
              setMenu(true);
            }}
          >
            {menu ? 'Close' : 'Everything'}
          </button>
          <button
            type="button"
            aria-current={index === WORK && !menu ? 'true' : undefined}
            onClick={() => go(WORK)}
          >
            Work
          </button>
          <button
            type="button"
            className={s.wide}
            aria-current={index === COMB && !menu ? 'true' : undefined}
            onClick={() => go(COMB)}
          >
            Skills
          </button>
          <a href="/resume" className={s.wide}>
            Resume
          </a>
          <button
            type="button"
            aria-current={index === stops.length - 1 && !menu ? 'true' : undefined}
            onClick={() => go(stops.length - 1)}
          >
            Contact
          </button>
          <button type="button" className={s.sound} aria-pressed={noisy} onClick={turnOn}>
            {noisy ? 'Sound on' : 'Sound off'}
          </button>
        </nav>
      </header>

      {index === COMB && !menu && (
        <ul className={s.names} data-quiet={chosen ? 'true' : undefined}>
          {strands.map((x, i) => (
            <li
              key={x.id}
              style={rows[i] && { left: rows[i].x, top: rows[i].y, height: rows[i].gap }}
            >
              <button
                type="button"
                data-on={strand === i || touched === i || undefined}
                onMouseEnter={() => scene.current?.pluck(i, 0.6)}
                onFocus={() => setTouched(i)}
                onClick={() => {
                  openStrand(i);
                  scene.current?.pluck(i, 1);
                }}
              >
                {x.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {menu && (
        <nav className={s.menu} aria-label="Everything here">
          {stops.slice(1).map((x, i) => (
            <button key={x.id} type="button" onClick={() => go(i + 1)}>
              <Sketch stop={x} />
              <span>{x.name}</span>
            </button>
          ))}
        </nav>
      )}

      {list && (
        <ul className={s.list} tabIndex={0} aria-label={stop.name}>
          {list.map((x) => (
            <li key={x.name}>
              {x.href ? <a href={x.href}>{x.name}</a> : <strong>{x.name}</strong>}
              {(x.when || x.goes) && <span>{[x.when, x.goes].filter(Boolean).join(' · ')}</span>}
              <p>{x.text}</p>
            </li>
          ))}
        </ul>
      )}

      <main className={s.words}>
        {stops.map((x, i) => {
          const here = i === index && !menu;
          const reading = here && (open || (i === COMB && chosen !== null));
          const Title = i === 0 ? 'h1' : 'h2';
          return (
            <section
              key={x.id}
              className={s.stop}
              data-here={here || undefined}
              data-open={reading || undefined}
              inert={!here}
              aria-label={x.name}
            >
              {i === COMB && here && chosen ? (
                <div ref={story} className={s.story} tabIndex={0}>
                  <h2>{chosen.name}</h2>
                  {chosen.story.split('\n\n').map((part) => (
                    <p key={part}>{part}</p>
                  ))}
                  {chosen.usedIn.length > 0 && (
                    <p className={s.links}>
                      {chosen.usedIn.map((u) => (
                        <button key={u.id} type="button" onClick={() => goId(u.id)}>
                          {u.name}
                        </button>
                      ))}
                    </p>
                  )}
                </div>
              ) : (
                <div ref={reading ? story : undefined} className={s.story} onScroll={onStoryScroll}>
                  <Title>
                    <Words text={x.title} />
                  </Title>
                  {x.lines.map((line, n) => (
                    <p key={line}>
                      <Words text={line} from={90 + n * 120} />
                    </p>
                  ))}
                  {x.story && (
                    <div className={s.more} hidden={!reading}>
                      {x.story.map((part) => (
                        <p key={part.text} data-slide={part.slide}>
                          {part.text}
                        </p>
                      ))}
                      {x.stack && (
                        <p className={s.stack}>
                          {x.stack.map((name) => {
                            const at = strands.findIndex((y) => y.name === name);
                            return at < 0 ? (
                              <span key={name}>{name}</span>
                            ) : (
                              <button
                                key={name}
                                type="button"
                                onClick={() => {
                                  go(COMB);
                                  setTimeout(() => openStrand(at), 1100);
                                }}
                              >
                                {name}
                              </button>
                            );
                          })}
                        </p>
                      )}
                      {x.slides && (
                        <div className={s.pictures}>
                          {x.slides.map((pic) => (
                            <img key={pic.src} src={pic.src} alt={pic.alt} loading="lazy" />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {x.links && (!x.story || reading) && (
                    <p className={s.links}>
                      {x.links.map((link) => (
                        <a key={link.href} href={link.href}>
                          {link.label}
                        </a>
                      ))}
                    </p>
                  )}
                </div>
              )}
              {i === COMB && here && chosen && (
                <button type="button" className={s.act} onClick={uncover}>
                  Back to all of them
                </button>
              )}
              {x.open && (
                <button
                  type="button"
                  className={s.act}
                  aria-expanded={reading}
                  onClick={() => openStop(!open)}
                >
                  {!reading && x.slides && (
                    <img src={x.slides[x.peek ?? 0].src} alt="" loading="lazy" />
                  )}
                  <span>{reading ? 'Back to the wires' : x.open}</span>
                </button>
              )}
            </section>
          );
        })}
      </main>

      {!menu && (
        <nav className={s.turn} aria-label="Turn the wires">
          {open && slides.length > 1 ? (
            <button type="button" onClick={() => setSlide((n) => (n + 1) % slides.length)}>
              Next picture <span aria-hidden="true">{`${slide + 1}/${slides.length}`}</span>
            </button>
          ) : (
            <>
              <button type="button" disabled={index === 0} onClick={() => go(index - 1)}>
                <span aria-hidden="true">←</span> {stops[Math.max(0, index - 1)].name}
              </button>
              <button
                type="button"
                disabled={index === stops.length - 1}
                onClick={() => go(index + 1)}
              >
                {stops[Math.min(stops.length - 1, index + 1)].name}{' '}
                <span aria-hidden="true">→</span>
              </button>
            </>
          )}
        </nav>
      )}
    </div>
  );
}
