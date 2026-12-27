'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { drawings } from './drawings';
import { stops, strands, type Stop } from './stops';
import { reading, type Place } from './reading';
import { Sound } from './sound';
import type { CombRow, TangleScene } from './scene';
import s from './tangle.module.css';

const COMB = stops.findIndex((stop) => stop.drawing === 'comb');
const at = (id: string) => stops.findIndex((stop) => stop.id === id);
const menu = [
  { name: 'Projects', to: '#check-in-box', from: at('check-in-box') },
  { name: 'Work', to: '#work', from: at('taught') },
  { name: 'Certificates', to: '#certificates', from: at('certificates') },
  { name: 'Skills', to: '#skills', from: at('skills') },
  { name: 'Contact', to: '#say-hi', from: at('say-hi') },
];

function Sketch({ stop }: { stop: Stop }) {
  return (
    <svg viewBox="0 -18 240 170" aria-hidden="true">
      {(stop.drawing === 'comb'
        ? [0, 1, 2, 3, 4, 5, 6, 7].map(
            (i) => `M34 ${14 + i * 16} L${206 - i * i * 2.6} ${14 + i * 16}`,
          )
        : drawings[stop.drawing]
      ).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

const Arrow = ({ back }: { back?: boolean }) => (
  <svg className={s.arrow} viewBox="0 0 20 20" aria-hidden="true">
    <path d={back ? 'M17 10H4M9 4.5 3.5 10 9 15.5' : 'M3 10h13M11 4.5l5.5 5.5-5.5 5.5'} />
  </svg>
);

const outside = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};

export default function Tangle() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLElement>(null);
  const told = useRef<HTMLDivElement>(null);
  const scene = useRef<TangleScene | null>(null);
  const sound = useRef<Sound | null>(null);
  const [here, setHere] = useState(0);
  const [slide, setSlide] = useState<number | null>(null);
  const [skill, setSkill] = useState(0);
  const [touched, setTouched] = useState<number | null>(null);
  const [rows, setRows] = useState<CombRow[]>([]);
  const [noisy, setNoisy] = useState(true);
  const [flat, setFlat] = useState(false);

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
            onStrand: (i, picked) => {
              setTouched(i);
              if (picked && i !== null) setSkill(i);
            },
            onPluck: (i, strength, pressed) => {
              if (pressed) sound.current?.wake();
              sound.current?.pluck(i, strength);
            },
            onLayout: () =>
              queueMicrotask(() => scene.current && setRows(scene.current.combRows())),
          },
          still,
        );
        scene.current = made;
        setRows(made.combRows());
        dispatchEvent(new Event('scroll'));
      } catch {
        // No WebGL here: the page still works, with the drawings as plain lines
        setFlat(true);
      }
    });
    return () => {
      gone = true;
      scene.current?.dispose();
      scene.current = null;
      sound.current?.dispose();
    };
  }, []);

  // The page scrolls, and the wires show whatever is being read
  useEffect(() => {
    let waits = 0;
    let settle: ReturnType<typeof setTimeout>;
    let was = -1;
    const look = () => {
      waits = 0;
      const page = words.current;
      if (!page) return;
      const places: Place[] = [...page.querySelectorAll('section')].map((part) => ({
        top: part.getBoundingClientRect().top,
        slides: [...part.querySelectorAll('[data-slide]')].map(
          (el) => el.getBoundingClientRect().top,
        ),
      }));
      // On a phone the picture covers the top of the page
      const cover = innerWidth < 900 ? canvas.current!.getBoundingClientRect().bottom : 0;
      const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const now = reading(
        places,
        end ? innerHeight : cover + (innerHeight - cover) * (cover ? 0.3 : 0.26),
      );
      if (now.stop !== was) {
        was = now.stop;
        setHere(now.stop);
        setTouched(null);
      }
      scene.current?.go(now.stop);
      const part = stops[now.stop];
      const photos = part.story?.filter((x) => x.slide !== undefined);
      const photo = now.slide === null ? null : (photos?.[now.slide].slide ?? null);
      // A photo waits until the page has stopped flying by
      clearTimeout(settle);
      settle = setTimeout(
        () => {
          setSlide(photo);
          scene.current?.showSlide(photo === null ? null : (part.slides?.[photo].src ?? null));
          scene.current?.prepare((part.slides ?? []).map((x) => x.src));
        },
        photo === null ? 0 : 140,
      );
    };
    const later = () => (waits ||= requestAnimationFrame(look));
    addEventListener('scroll', later, { passive: true });
    addEventListener('resize', later);
    later();
    return () => {
      cancelAnimationFrame(waits);
      clearTimeout(settle);
      removeEventListener('scroll', later);
      removeEventListener('resize', later);
    };
  }, []);

  useEffect(() => {
    scene.current?.pick(here === COMB ? skill : -1);
  }, [here, skill]);

  const play = useCallback((i: number) => {
    setSkill(i);
    scene.current?.pluck(i, 1, undefined, true);
  }, []);

  // The words about it may still be under the edge of the window
  const tell = (i: number) => {
    play(i);
    requestAnimationFrame(() => told.current?.scrollIntoView({ block: 'nearest' }));
  };

  const mute = () => {
    const next = !noisy;
    setNoisy(next);
    if (!sound.current) return;
    sound.current.on = next;
    if (!next) return;
    sound.current.wake();
    [0, 2, 4, 7].forEach((note, i) =>
      setTimeout(() => sound.current?.pluck(note + 7, 0.7), i * 110),
    );
  };

  const next = stops[here + 1];
  const now = menu.findLastIndex((x) => x.from <= here);
  const photo = slide === null ? undefined : stops[here].slides?.[slide];
  const chosen = strands[skill];

  return (
    <div className={s.page} data-flat={flat || undefined}>
      <nav className={s.menu} aria-label="Main">
        {menu.map(({ name, to }, i) => (
          <a key={to} href={to} aria-current={i === now ? 'true' : undefined}>
            {name}
          </a>
        ))}
        <a href="/resume">Resume</a>
        <button type="button" aria-pressed={noisy} onClick={mute}>
          {noisy ? 'Sound on' : 'Sound off'}
        </button>
      </nav>

      <div className={s.wall}>
        <canvas
          ref={canvas}
          data-comb={here === COMB || undefined}
          data-photo={photo ? '' : undefined}
          role="img"
          aria-label={photo?.alt ?? stops[here].shadow}
        />
        {flat && <Sketch stop={stops[here]} />}
        {here === COMB && !flat && (
          <ul className={s.names} aria-hidden="true">
            {strands.map((x, i) => (
              <li
                key={x.id}
                style={rows[i] && { left: rows[i].x, top: rows[i].y, height: rows[i].gap }}
              >
                <button
                  type="button"
                  tabIndex={-1}
                  data-on={skill === i || touched === i || undefined}
                  onMouseEnter={() => scene.current?.pluck(i, 0.6)}
                  onClick={() => play(i)}
                >
                  {x.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <main ref={words} className={s.words}>
        {stops.map((stop, i) => {
          const Title = i ? 'h2' : 'h1';
          return (
            <section key={stop.id} id={stop.id} className={s.stop}>
              <Title>{stop.title}</Title>
              {stop.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              {!stop.story && stop.links && <Links stop={stop} />}

              {stop.story?.map((part) => (
                <p key={part.text} data-slide={part.slide}>
                  {part.text}
                </p>
              ))}
              {stop.slides && (
                <div className={s.pictures}>
                  {stop.slides.map((pic) => (
                    <img key={pic.src} src={pic.src} alt={pic.alt} loading="lazy" />
                  ))}
                </div>
              )}
              {stop.stack && <p className={s.stack}>Built with {stop.stack.join(', ')}.</p>}
              {stop.story && stop.links && <Links stop={stop} />}

              {stop.list && (
                <ul className={s.list}>
                  {stop.list.map((x) => (
                    <li key={x.name}>
                      <h3>
                        {x.href ? (
                          <a href={x.href} {...outside(x.href)}>
                            {x.name}
                          </a>
                        ) : (
                          x.name
                        )}
                      </h3>
                      {(x.when || x.goes) && (
                        <span>{[x.when, x.goes].filter(Boolean).join(', ')}</span>
                      )}
                      <p>{x.text}</p>
                    </li>
                  ))}
                </ul>
              )}

              {i === COMB && (
                <>
                  <ul className={s.chips}>
                    {strands.map((x, n) => (
                      <li key={x.id}>
                        <button type="button" aria-pressed={n === skill} onClick={() => tell(n)}>
                          {x.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div ref={told} className={s.skill} aria-live="polite">
                    <h3>{chosen.name}</h3>
                    {chosen.story.split('\n\n').map((part) => (
                      <p key={part}>{part}</p>
                    ))}
                    {chosen.usedIn.length > 0 && (
                      <p className={s.used}>
                        {chosen.usedIn.map((x) => (
                          <a key={x.id} href={`#${x.id}`}>
                            {x.name}
                          </a>
                        ))}
                      </p>
                    )}
                  </div>
                </>
              )}
            </section>
          );
        })}
      </main>

      <nav className={s.way} aria-label="Next and back">
        <a href={`#${stops[Math.max(0, here - 1)].id}`} hidden={!here}>
          <Arrow back />
          Back
        </a>
        <ol>
          {stops.map(({ id, name }, i) => (
            <li key={id}>
              <a
                href={`#${id}`}
                title={name}
                aria-label={name}
                aria-current={i === here ? 'step' : undefined}
                data-past={i < here}
              />
            </li>
          ))}
        </ol>
        <a href={`#${(next ?? stops[0]).id}`}>
          {next ? next.name : 'Back to the start'}
          {next && <Arrow />}
        </a>
      </nav>
    </div>
  );
}

function Links({ stop }: { stop: Stop }) {
  return (
    <p className={s.links}>
      {stop.links?.map((link) => (
        <a key={link.href} href={link.href} {...outside(link.href)}>
          {link.label}
        </a>
      ))}
    </p>
  );
}
