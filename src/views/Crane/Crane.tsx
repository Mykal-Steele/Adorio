'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { crates, homes, mail, papers, profiles, rooms, skills, work } from './content';
import { fontsReady } from './fonts';
import { along, onward } from './path';
import type { Running } from './scene';
import { createSound, type Sound } from './sound';
import s from './crane.module.css';

const outside = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};

const stops = [
  'top',
  'homes',
  ...rooms.map((r) => r.id),
  'skills',
  'more',
  'certificates',
  'work',
  'contact',
];

// Which part of the menu each stop belongs to
const menu = [
  { name: 'Projects', to: rooms[0].id, has: [...rooms.map((r) => r.id), 'more'] },
  { name: 'Skills', to: 'skills', has: ['skills'] },
  { name: 'Certificates', to: 'certificates', has: ['certificates'] },
  { name: 'Work', to: 'work', has: ['work'] },
  { name: 'Contact', to: 'contact', has: ['contact'] },
];

// Without 3D the page is still a page: everything in one column, in the same order
type Mode = 'wait' | 'live' | 'flat';

const TIGHT = '(max-aspect-ratio: 17/20), (max-height: 499px) and (orientation: landscape)';

export default function Crane() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const running = useRef<Running | null>(null);
  const sound = useRef<Sound | null>(null);
  const [mode, setMode] = useState<Mode>('wait');
  const [spot, setSpot] = useState(4);
  const [touched, setTouched] = useState(false);
  const [said, setSaid] = useState<string[]>(rooms.map(() => ''));
  const [offers, setOffers] = useState(rooms.map((r) => r.act));
  const [crate, setCrate] = useState<number | null>(null);
  const [skill, setSkill] = useState(skills[0].list[0].id);
  const [loud, setLoud] = useState(true);
  const [here, setHere] = useState(0);
  const [photo, setPhoto] = useState(rooms[0].photo);
  const frame = useRef<HTMLDialogElement>(null);

  const [job, setJob] = useState(0);
  // On a phone only the chosen job shows its text
  const [tight, setTight] = useState(false);
  useEffect(() => {
    const room = matchMedia(TIGHT);
    const look = () => setTight(room.matches);
    look();
    room.addEventListener('change', look);
    return () => room.removeEventListener('change', look);
  }, []);

  const show = useCallback((next: (typeof rooms)[number]['photo']) => {
    setPhoto(next);
    frame.current?.showModal();
  }, []);

  useEffect(() => {
    let gone = false;
    const main = root.current!;
    const sections = [...main.querySelectorAll<HTMLElement>('section')];
    const words = sections.map((el) => el.querySelector<HTMLElement>('[data-words]')!);
    const noise = (sound.current = createSound());
    let tops: number[] = [];
    const measure = () => (tops = sections.map((el) => el.offsetTop));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seen: string[] = [];

    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(main);
    void Promise.all([import('./scene'), fontsReady()])
      .then(([{ startPort }]) => {
        if (gone || !canvas.current) return;
        measure();
        running.current = startPort(
          canvas.current,
          () => along(scrollY, tops),
          {
            onFirstFrame: () => setMode('live'),
            onLost: () => setMode('flat'),
            heights: () =>
              words.map((el) =>
                Math.max(
                  ...[...el.children].map(
                    (c) => (c as HTMLElement).offsetTop + (c as HTMLElement).offsetHeight,
                  ),
                ),
              ),
            onPlace(i, at, ramp) {
              sections[i].style.setProperty('--at', `${at.toFixed(0)}px`);
              sections[i].style.setProperty('--ramp', `${ramp.toFixed(0)}px`);
            },
            onStand: (i) => setSpot(i),
            onGrab: () => setTouched(true),
            onSay: (i, text) => setSaid((all) => all.map((old, k) => (k === i ? text : old))),
            onOffer: (i, name) => setOffers((all) => all.map((old, k) => (k === i ? name : old))),
            onCrate(i, press) {
              setCrate(i);
              if (press && i !== null)
                main.querySelector<HTMLAnchorElement>(`[data-crate="${i}"]`)?.click();
            },
            onPhoto: (i) => show(rooms[i].photo),
            onPaper: (i) => show(papers[i].photo),
            onLook(list, side) {
              list.forEach(({ x, on }, i) => {
                const look = `${x.toFixed(1)}|${on.toFixed(2)}`;
                if (seen[i] === look) return;
                seen[i] = look;
                const { style } = words[i];
                style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
                style.opacity = on.toFixed(2);
                style.pointerEvents = on > 0.6 ? 'auto' : 'none';
              });
              const el = label.current;
              if (!el) return;
              const half = el.offsetWidth / 2 + 8;
              const x = Math.min(innerWidth - half, Math.max(half, side.x));
              el.style.transform = `translate3d(${x.toFixed(1)}px,${side.y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${(side.turn + 0.035).toFixed(4)}rad)`;
              el.style.opacity = side.on.toFixed(2);
              el.style.pointerEvents = side.on > 0.6 ? 'auto' : 'none';
            },
          },
          { calm, sound: noise },
        );
      })
      .catch(() => setMode('flat'));

    // Stopping halfway between two rooms isn't a place, so it drifts on to the next one
    let idle: ReturnType<typeof setTimeout>;
    let fingers = 0;
    let from = scrollY;
    let down = true;
    const settle = () => {
      clearTimeout(idle);
      if (calm) return;
      if (scrollY !== from) down = scrollY > from;
      from = scrollY;
      idle = setTimeout(() => {
        const top = tops[onward(scrollY, tops, down)];
        if (fingers || !running.current || Math.abs(scrollY - top) < 2) return;
        scrollTo({ top, behavior: 'smooth' });
      }, 260);
    };
    const finger = (e: TouchEvent) => {
      fingers = e.touches.length;
      settle();
    };
    const mark = () => setHere(Math.round(along(scrollY, tops)));
    mark();
    addEventListener('scroll', mark, { passive: true });
    addEventListener('scroll', settle, { passive: true });
    addEventListener('touchstart', finger, { passive: true });
    addEventListener('touchend', finger, { passive: true });
    addEventListener('touchcancel', finger, { passive: true });

    // Tabbing to something further along takes you there
    const focus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      const i = sections.findIndex((section) => section.contains(el));
      if (i < 0 || !el.matches(':focus-visible')) return;
      if (Math.abs(along(scrollY, tops) - i) > 0.3) scrollTo({ top: tops[i], behavior: 'instant' });
    };
    main.addEventListener('focusin', focus);
    return () => {
      gone = true;
      sizes.disconnect();
      clearTimeout(idle);
      removeEventListener('scroll', mark);
      removeEventListener('scroll', settle);
      removeEventListener('touchstart', finger);
      removeEventListener('touchend', finger);
      removeEventListener('touchcancel', finger);
      main.removeEventListener('focusin', focus);
      running.current?.dispose();
      running.current = null;
      noise.end();
    };
  }, [show]);

  const put = useCallback((i: number) => {
    sound.current?.wake();
    setTouched(true);
    running.current?.put(i);
  }, []);

  const story = skills.flatMap((g) => g.list).find((k) => k.id === skill)!;

  return (
    <main ref={root} className={s.port} data-mode={mode}>
      <div className={s.stage} aria-hidden="true">
        <picture>
          <source media="(max-aspect-ratio: 17/20)" srcSet="/port/first-phone.webp" />
          <img src="/port/first.webp" alt="" />
        </picture>
        <canvas ref={canvas} />
      </div>

      <header className={s.top}>
        <nav aria-label="Main">
          {menu.map(({ name, to, has }) => (
            <a key={to} href={`#${to}`} aria-current={has.includes(stops[here]) || undefined}>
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

      <section id={stops[0]} className={s.stop}>
        <div className={s.words} data-words>
          <div className={s.hello}>
            <h1>
              <span className={s.sr}>Oakar Oo, </span>
              Backend developer in Bangkok
            </h1>
            <div>
              <p>
                I’m a third-year student looking for an internship from June 2027. This whole site
                runs in one container, and I’ve moved it to a new host four times. Scroll down to
                see my projects inside.
              </p>
              <p className={s.hint} aria-live="polite">
                {touched ? homes[spot].said : 'You can drag it to another host.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id={stops[1]} className={s.stop}>
        <div className={s.words} data-words>
          <div className={s.hello}>
            <h2>Five homes, one container</h2>
            <div>
              <p>
                Adorio is this site and the apps on it. One command starts all of it, on any host.
                So when my Azure access ended, my free backup could take over.
              </p>
              <ul className={s.homes}>
                {homes.map((home, i) => (
                  <li key={home.host}>
                    <button type="button" aria-pressed={spot === i} onClick={() => put(i)}>
                      {home.host}
                    </button>
                  </li>
                ))}
              </ul>
              <p className={s.hint}>{homes[spot].said}</p>
            </div>
          </div>
        </div>
      </section>

      {rooms.map((room, i) => (
        <section key={room.id} id={room.id} className={s.stop}>
          <div className={s.words} data-words>
            <div className={s.room} data-last={i === rooms.length - 1} data-said={!!said[i]}>
              <div>
                <h2>{room.name}</h2>
                <button
                  type="button"
                  className={s.act}
                  onClick={() => {
                    sound.current?.wake();
                    running.current?.act(i);
                  }}
                >
                  {offers[i]}
                </button>
                <p className={s.said} aria-live="polite">
                  {said[i]}
                </p>
              </div>
              <p className={s.lead}>{room.lead}</p>
              <div className={s.notes}>
                {room.notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
                <ul className={s.links}>
                  <li>
                    <button type="button" className={s.look} onClick={() => show(room.photo)}>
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
              </div>
            </div>
          </div>
        </section>
      ))}

      <section id="skills" className={s.stop}>
        <div className={s.words} data-words>
          <div className={s.skills}>
            <div>
              <h2>What I work with</h2>
              <p className={s.story} aria-live="polite">
                <b>{story.name}.</b> {story.story}
              </p>
            </div>
            <div className={s.groups}>
              {skills.map((g) => (
                <div key={g.title}>
                  <h3>{g.title}</h3>
                  <ul>
                    {g.list.map((k) => (
                      <li key={k.id}>
                        <button
                          type="button"
                          aria-pressed={skill === k.id}
                          onClick={() => setSkill(k.id)}
                        >
                          {k.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="more" className={s.stop}>
        <div className={s.words} data-words>
          <h2 className={s.sr}>More projects</h2>
          <ul className={s.crates}>
            {crates.map((item, i) => (
              <li key={item.word}>
                <a
                  href={item.href}
                  data-crate={i}
                  data-on={crate === i}
                  onPointerEnter={() => running.current?.hop(i)}
                  onFocus={() => running.current?.hop(i)}
                  {...outside(item.href)}
                >
                  <b>{item.word}</b>
                  <span>{item.caption}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="certificates" className={s.stop}>
        <div className={s.words} data-words>
          <h2 className={s.where}>Certificates</h2>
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
        </div>
      </section>

      <section id="work" className={s.stop}>
        <div className={s.words} data-words>
          <h2 className={s.where}>Where I’ve worked and studied</h2>
          <ul className={s.jobs}>
            {work.map(({ name, when, text }, i) => (
              <li key={name} data-on={job === i}>
                <span>{when}</span>
                <h3>
                  {tight ? (
                    <button type="button" aria-expanded={job === i} onClick={() => setJob(i)}>
                      {name}
                    </button>
                  ) : (
                    name
                  )}
                </h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="contact" className={s.stop}>
        <Label at={label} />
        <div className={s.words} data-words>
          <div className={s.hello}>
            <h2>I’m looking for an internship from June 2027</h2>
            <div>
              <p>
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
            </div>
          </div>
        </div>
      </section>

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

// The shipping label. It hangs on the container's side and swings with it.
function Label({ at }: { at: RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={at} className={s.label} data-label>
      <dl>
        <div>
          <dt>From</dt>
          <dd>Oakar Oo, Bangkok</dd>
        </div>
        <div>
          <dt>To</dt>
          <dd>Your team, June 2027</dd>
        </div>
      </dl>
      <a href={`mailto:${mail}`}>{mail}</a>
    </div>
  );
}
