'use client';

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
  flags,
  homes,
  mail,
  others,
  papers,
  profiles,
  rooms,
  skills,
  work,
  type Room,
} from './content';
import { fontsReady } from './fonts';
import { layout, stopIds, type Layout } from './layout';
import { skills as keys } from './names';
import type { Running } from './scene';
import { createSound, type Sound } from './sound';
import s from './marble.module.css';

const site = 'https://github.com/Mykal-Steele/Adorio';
const outside = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};

const menu = [
  { name: 'Projects', to: rooms[0].id, has: [...rooms.map((r) => r.id), 'homes', 'more'] },
  { name: 'Skills', to: 'skills', has: ['skills'] },
  { name: 'Work', to: 'work', has: ['work'] },
  { name: 'Certificates', to: 'certificates', has: ['certificates'] },
  { name: 'Contact', to: 'contact', has: ['contact'] },
];

// How many centimetres of wall the window is wide
const WIDE = 92;
const NARROW = 40;
const every = skills.flatMap((g) => g.list);

// Without 3D the page is still a page: everything in one column, in the same order
type Mode = 'wait' | 'live' | 'flat';

export default function Marble() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const running = useRef<Running | null>(null);
  const sound = useRef<Sound | null>(null);
  const frame = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>('wait');
  const [plan, setPlan] = useState<Layout | null>(null);
  const [unit, setUnit] = useState(1);
  const [said, setSaid] = useState<Record<string, string>>({});
  const [host, setHost] = useState(4);
  const [skill, setSkill] = useState(every[0].id);
  const [loud, setLoud] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [here, setHere] = useState('top');
  const [photo, setPhoto] = useState(rooms[0].photo);

  const show = useCallback((next: Room['photo']) => {
    setPhoto(next);
    frame.current?.showModal();
  }, []);

  // The wall is as wide as the window. On a phone every part of it leaves room for its words.
  useEffect(() => {
    const main = root.current!;
    let width = 0;
    const fit = () => {
      const w = main.clientWidth;
      const phone = matchMedia('(max-aspect-ratio: 17/20)').matches;
      const wide = phone ? NARROW : WIDE;
      const one = w / wide;
      const gaps = stopIds.map((id) => {
        const el = main.querySelector<HTMLElement>(`#${id} [data-words]`)!;
        const high = el.offsetHeight / one;
        return high + (phone ? (id === 'top' ? 7 : 6) : 3);
      });
      setUnit(one);
      setPlan(layout({ wide, phone, gaps }));
    };
    const measure = () => {
      // A phone's address bar changes the height all the time, and that's no reason to rebuild
      if (main.clientWidth === width) return;
      width = main.clientWidth;
      fit();
    };
    void document.fonts.ready.then(() => {
      width = main.clientWidth;
      fit();
    });
    addEventListener('resize', measure);
    return () => removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    if (!plan) return;
    let gone = false;
    const noise = (sound.current = createSound());
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    void Promise.all([import('./scene'), fontsReady()])
      .then(([{ startRun }]) => {
        if (gone || !canvas.current) return;
        running.current = startRun(
          canvas.current,
          plan,
          papers.map(({ photo }) => photo),
          {
            onFirstFrame: () => setMode('live'),
            onLost: () => setMode('flat'),
            onSay: (id, text) => setSaid((all) => ({ ...all, [id]: text })),
            onHost: setHost,
            onPaper: (i) => show(papers[i].photo),
            onSkill: (i) => setSkill(every.find((k) => k.name === keys[i].name)!.id),
            onFollow: setRolling,
          },
          { calm, sound: noise },
        );
      })
      .catch(() => setMode('flat'));
    // The page got its real length just now, so go to where the link pointed
    const to = location.hash && document.getElementById(location.hash.slice(1));
    if (to) to.scrollIntoView({ behavior: 'instant' });
    return () => {
      gone = true;
      running.current?.dispose();
      running.current = null;
      noise.end();
    };
  }, [plan, show]);

  useEffect(() => {
    const sections = [...root.current!.querySelectorAll<HTMLElement>('section')];
    const mark = () => {
      const line = scrollY + innerHeight * 0.45;
      const now = sections.filter((el) => el.offsetTop <= line).pop();
      setHere(now?.id ?? 'top');
    };
    mark();
    addEventListener('scroll', mark, { passive: true });
    return () => removeEventListener('scroll', mark);
    // The parts get their places when the wall is measured
  }, [plan, mode]);

  const story = every.find((k) => k.id === skill)!;
  const act = (id: string) => () => running.current?.act(id);
  const place = useMemo(() => {
    const all: Record<string, CSSProperties> = {};
    if (!plan || mode === 'flat') return all;
    plan.stops.forEach((stop) => {
      all[stop.id] = { top: stop.top * unit, height: stop.high * unit };
    });
    return all;
  }, [plan, unit, mode]);
  const high = plan && mode !== 'flat' ? plan.high * unit : undefined;

  const stop = (id: string, children: ReactNode) => {
    const at = plan?.stops.find((one) => one.id === id);
    const next = plan?.stops[plan.stops.indexOf(at!) + 1];
    return (
      <section
        key={id}
        id={id}
        className={s.stop}
        style={place[id]}
        data-tube={next ? (next.flip ? 'right' : 'left') : undefined}
      >
        <div className={s.words} data-words>
          {children}
        </div>
      </section>
    );
  };

  return (
    <main ref={root} className={s.page} data-mode={mode} data-set={!!plan} style={{ height: high }}>
      <canvas ref={canvas} className={s.wall} aria-hidden="true" />

      <header className={s.top}>
        <nav aria-label="Main">
          {menu.map(({ name, to, has }) => (
            <a key={to} href={`#${to}`} aria-current={has.includes(here) || undefined}>
              {name}
            </a>
          ))}
          <a href="/resume">Resume</a>
        </nav>
        <button
          type="button"
          className={s.sound}
          aria-pressed={loud}
          onClick={() => {
            sound.current?.set(!loud);
            setLoud(!loud);
          }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor" />
            <path
              d={
                loud ? 'M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12' : 'M17 9.5l5 5M22 9.5l-5 5'
              }
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span>Sound {loud ? 'on' : 'off'}</span>
        </button>
      </header>

      {stop(
        'top',
        <>
          <h1>
            <span className={s.sr}>Oakar Oo, </span>
            Backend developer in Bangkok
          </h1>
          <p className={s.lead}>
            I’m a third-year student looking for an internship from June 2027. My projects are on
            the wall below.
          </p>
          <button type="button" className={s.act} onClick={() => running.current?.follow(!rolling)}>
            {rolling ? 'Stop following' : 'Follow a marble'}
          </button>
        </>,
      )}

      {rooms.map((room) => (
        <Fragment key={room.id}>
          {stop(
            room.id,
            <>
              <h2>{room.name}</h2>
              <p className={s.lead}>{room.lead}</p>
              <div className={s.try}>
                <button type="button" className={s.act} onClick={act(room.id)}>
                  {room.act}
                </button>
                <p className={s.said} aria-live="polite">
                  {said[room.id]}
                </p>
              </div>
              {room.notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
              <ul className={s.links}>
                <li>
                  <button type="button" onClick={() => show(room.photo)}>
                    {room.photo.label}
                  </button>
                </li>
                {room.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} {...outside(link.href)}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </>,
          )}
        </Fragment>
      ))}

      {stop(
        'homes',
        <>
          <h2>oakar.dev</h2>
          <p className={s.lead}>
            Adorio is my site and the apps on it. One command starts all of it on any host. I’ve
            moved it four times. When my Azure access ended, my free backup took over.
          </p>
          <ul className={s.homes}>
            {homes.map((home, i) => (
              <li key={home.host}>
                <button
                  type="button"
                  aria-pressed={host === i}
                  onClick={() => {
                    if (running.current) running.current.host(i);
                    else setHost(i);
                  }}
                >
                  {home.host}
                </button>
              </li>
            ))}
          </ul>
          <p className={s.said} aria-live="polite">
            {homes[host].said}
          </p>
          <ul className={s.links}>
            <li>
              <a href={site} {...outside(site)}>
                See the code
              </a>
            </li>
          </ul>
        </>,
      )}

      {stop(
        'skills',
        <>
          <h2>What I work with</h2>
          <p className={s.story} aria-live="polite">
            <b>{story.name}.</b> {story.story}
          </p>
          {skills.map((g) => (
            <div key={g.title} className={s.group}>
              <h3>{g.title}</h3>
              <ul>
                {g.list.map((k) => (
                  <li key={k.id}>
                    <button
                      type="button"
                      aria-pressed={skill === k.id}
                      onClick={() => {
                        setSkill(k.id);
                        running.current?.skill(keys.findIndex(({ name }) => name === k.name));
                      }}
                    >
                      {k.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </>,
      )}

      {stop(
        'more',
        <>
          <h2>More projects</h2>
          <ul className={s.others}>
            {others.map((item) => (
              <li key={item.name}>
                <a href={item.href} {...outside(item.href)}>
                  {item.name}
                </a>
                <p>{item.caption}</p>
              </li>
            ))}
          </ul>
        </>,
      )}

      {stop(
        'work',
        <>
          <h2>Where I’ve worked and studied</h2>
          <ul className={s.jobs}>
            {work.map(({ name, when, text }, i) => (
              <li key={name} data-flag={flags[i]}>
                <h3>{name}</h3>
                <span>{when}</span>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </>,
      )}

      {stop(
        'certificates',
        <>
          <h2>Certificates</h2>
          <ul className={s.papers}>
            {papers.map(({ name, from, href, goes, photo }) => (
              <li key={name}>
                <button type="button" onClick={() => show(photo)}>
                  {name}
                </button>
                <p>
                  {from}
                  {href && (
                    <>
                      {'. '}
                      <a href={href} {...outside(href)} aria-label={`Check ${name}`}>
                        {goes}
                      </a>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </>,
      )}

      {stop(
        'contact',
        <>
          <h2>I’m looking for an internship from June 2027</h2>
          <p className={s.lead}>
            Software engineering, in backend, infra or DevOps. Bangkok or remote. Write to me at{' '}
            <a href={`mailto:${mail}`}>
              <b>{mail}</b>
            </a>
            .
          </p>
          <ul className={s.links}>
            {profiles.map((p) => (
              <li key={p.label}>
                <a href={p.href} {...outside(p.href)}>
                  {p.label}
                </a>
              </li>
            ))}
          </ul>
        </>,
      )}

      {rolling && (
        <button type="button" className={s.stopit} onClick={() => running.current?.follow(false)}>
          Stop following
        </button>
      )}

      {/* Pressing next to the picture closes it, like Escape does */}
      <dialog
        ref={frame}
        className={s.frame}
        aria-label={photo.label}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <figure>
          <img
            src={photo.src}
            width={photo.wide}
            height={photo.high}
            alt={photo.alt}
            loading="lazy"
          />
          <figcaption>{photo.note}</figcaption>
        </figure>
        <button type="button" onClick={() => frame.current?.close()}>
          Close
        </button>
      </dialog>
    </main>
  );
}
