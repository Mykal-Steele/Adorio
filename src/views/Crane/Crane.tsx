'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { crates, homes, mail, papers, profiles, rooms, skills, work } from './content';
import { fontsReady } from './fonts';
import { along, at, onward, rest } from './path';
import type { Running } from './scene';
import { createSound, type Sound } from './sound';
import { CERTS, END, FIRST, HOMES, JOBS, SKILLS, SMALL } from './stops';
import s from './crane.module.css';

const outside = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};

const stops = [
  { id: 'top', name: 'Start' },
  ...rooms.map(({ id, name }) => ({ id, name })),
  { id: 'homes', name: 'This site' },
  { id: 'skills', name: 'Skills' },
  { id: 'more', name: 'More projects' },
  { id: 'certificates', name: 'Certificates' },
  { id: 'work', name: 'Work' },
  { id: 'contact', name: 'Contact' },
];

// Which part of the menu each stop belongs to
const menu = [
  { name: 'Projects', to: rooms[0].id, has: [...rooms.map((r) => r.id), 'homes', 'more'] },
  { name: 'Skills', to: 'skills', has: ['skills'] },
  { name: 'Certificates', to: 'certificates', has: ['certificates'] },
  { name: 'Work', to: 'work', has: ['work'] },
  { name: 'Contact', to: 'contact', has: ['contact'] },
];

// Without 3D the page is still a page: everything in one column, in the same order
type Mode = 'wait' | 'live' | 'flat';

export default function Crane() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const running = useRef<Running | null>(null);
  const sound = useRef<Sound | null>(null);
  const [mode, setMode] = useState<Mode>('wait');
  const [spot, setSpot] = useState(4);
  const [said, setSaid] = useState<string[]>(rooms.map(() => ''));
  const [offers, setOffers] = useState(rooms.map((r) => r.act));
  const [crate, setCrate] = useState<number | null>(null);
  const [skill, setSkill] = useState(skills[0].list[0].id);
  const [loud, setLoud] = useState(true);
  const [here, setHere] = useState(0);
  const [photo, setPhoto] = useState(rooms[0].photo);
  const frame = useRef<HTMLDialogElement>(null);

  const [job, setJob] = useState(0);
  const show = useCallback((next: (typeof rooms)[number]['photo']) => {
    setPhoto(next);
    frame.current?.showModal();
  }, []);

  useEffect(() => {
    let gone = false;
    const main = root.current!;
    const sections = [...main.querySelectorAll<HTMLElement>('section')];
    const noise = (sound.current = createSound());
    let tops: number[] = [];
    let extra: number[] = [];
    const words = sections.map((el) => el.querySelector<HTMLElement>('[data-sheet]')!);
    const measure = () => {
      extra = words.map((el) => el.scrollHeight - el.clientHeight);
      sections.forEach((el, i) => el.style.setProperty('--extra', `${extra[i]}px`));
      tops = sections.map((el) => el.offsetTop);
    };
    const way = () => along(scrollY, tops, extra);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    measure();
    const sizes = new ResizeObserver(measure);
    for (const el of [main, ...words.flatMap((el) => [...el.children])]) sizes.observe(el);
    void Promise.all([import('./scene'), fontsReady()])
      .then(([{ startPort }]) => {
        if (gone || !canvas.current) return;
        measure();
        running.current = startPort(
          canvas.current,
          way,
          {
            onFirstFrame: () => setMode('live'),
            onLost: () => setMode('flat'),
            free() {
              const { left, top } = sheet.current!.getBoundingClientRect();
              const { clientWidth: w, clientHeight: h } = canvas.current!;
              const y = 72;
              return left > 60
                ? { x: 0, y, w: left, h: h - y - 24 }
                : { x: 0, y: y - 12, w, h: top - y };
            },
            onStand: (i) => setSpot(i),
            onSay: (i, text) => setSaid((all) => all.map((old, k) => (k === i ? text : old))),
            onOffer: (i, name) => setOffers((all) => all.map((old, k) => (k === i ? name : old))),
            onCrate(i, press) {
              setCrate(i);
              if (press && i !== null)
                main.querySelector<HTMLAnchorElement>(`[data-crate="${i}"]`)?.click();
            },
            onPhoto: (i) => show(rooms[i].photo),
            onPaper: (i) => show(papers[i].photo),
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
        // Close enough to a stop is already standing still
        if (fingers || !running.current || way() % 1 === 0) return;
        const to = onward(scrollY, tops, down);
        const top = tops[to] + (down ? 0 : extra[to]);
        scrollTo({ top, behavior: 'smooth' });
      }, 260);
    };
    const finger = (e: TouchEvent) => {
      fingers = e.touches.length;
      settle();
    };
    const mark = () => {
      const now = at(way());
      setHere(now);
      words[now].scrollTop = rest(now, scrollY, tops, extra);
    };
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
      if (Math.abs(way() - i) > 0.3) scrollTo({ top: tops[i], behavior: 'instant' });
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
    running.current?.put(i);
  }, []);

  const next = stops[here + 1];
  const story = skills.flatMap((g) => g.list).find((k) => k.id === skill)!;

  const stop = (i: number) => ({ className: s.stop, 'data-here': i === here });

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
            <a key={to} href={`#${to}`} aria-current={has.includes(stops[here].id) || undefined}>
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

      <div ref={sheet} className={s.sheet} data-sheet aria-hidden="true" />

      <section id="top" {...stop(0)}>
        <div className={s.words} data-sheet>
          <h1>
            <span className={s.sr}>Oakar Oo, </span>
            Backend developer in Bangkok
          </h1>
          <p className={s.lead}>
            I’m a third-year student looking for an internship from June 2027.
          </p>
          <div className={s.go}>
            <a className={s.solid} href={`#${rooms[0].id}`}>
              See my projects
            </a>
            <a className={s.plain} href="/resume">
              Resume
            </a>
            <a className={s.plain} href="#contact">
              Contact
            </a>
          </div>
          <p className={s.notes}>
            This whole site runs in one container, and I’ve moved it to a new host four times. These
            projects are inside:
          </p>
          <ul className={s.inside}>
            {rooms.map(({ id, name }) => (
              <li key={id}>
                <a href={`#${id}`}>{name}</a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {rooms.map((room, i) => (
        <section key={room.id} id={room.id} {...stop(FIRST + i)}>
          <div className={s.words} data-sheet>
            <h2>{room.name}</h2>
            <p className={s.lead} data-lead>
              {room.lead}
            </p>
            <div className={s.do}>
              <button
                type="button"
                className={s.act}
                data-act
                onClick={() => {
                  sound.current?.wake();
                  running.current?.act(i);
                }}
              >
                {offers[i]}
              </button>
              <p aria-live="polite">{said[i]}</p>
            </div>
            <div className={s.notes}>
              {room.notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
            </div>
            <button type="button" className={s.photo} onClick={() => show(room.photo)}>
              <img
                src={room.photo.src}
                width={room.photo.wide}
                height={room.photo.high}
                alt=""
                loading="lazy"
              />
              <span>{room.photo.label}</span>
            </button>
            <ul className={s.links} data-links>
              {room.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href} {...outside(link.href)}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}

      <section id="homes" {...stop(HOMES)}>
        <div className={s.words} data-sheet>
          <h2>Where this site runs</h2>
          <p className={s.lead}>
            Adorio is this site and the apps on it. One command starts all of it on any host.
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
          <p className={s.said} aria-live="polite">
            {homes[spot].said}
          </p>
          <p className={s.notes}>
            I already had a free backup running, so when my Azure access ended, it took over.
          </p>
        </div>
      </section>

      <section id="skills" {...stop(SKILLS)}>
        <div className={s.words} data-sheet>
          <h2>What I work with</h2>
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
          <p className={s.said} aria-live="polite">
            <b>{story.name}.</b> {story.story}
          </p>
        </div>
      </section>

      <section id="more" {...stop(SMALL)}>
        <div className={s.words} data-sheet>
          <h2>More projects</h2>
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
                  <span>
                    {item.caption.split(/(?<=\.) /).map((part, n) => (
                      <i key={part}>{n ? ` ${part}` : part}</i>
                    ))}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="certificates" {...stop(CERTS)}>
        <div className={s.words} data-sheet>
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
        </div>
      </section>

      <section id="work" {...stop(JOBS)}>
        <div className={s.words} data-sheet>
          <h2>Work and study</h2>
          <ul className={s.jobs}>
            {work.map(({ name, when, text }, i) => (
              <li key={name} data-on={job === i}>
                <h3>
                  <button type="button" aria-expanded={job === i} onClick={() => setJob(i)}>
                    <span>{when}</span>
                    {name}
                  </button>
                </h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="contact" {...stop(END)}>
        <div className={s.words} data-sheet>
          <h2>I’m looking for an internship from June 2027</h2>
          <p className={s.lead}>
            Software engineering, in backend, infra or DevOps. Bangkok or remote.
          </p>
          <div className={s.go}>
            <a className={s.solid} href={`mailto:${mail}`}>
              {mail}
            </a>
          </div>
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
      </section>

      <nav className={s.way} data-way data-sheet aria-label="Next and back">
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

function Arrow({ back = false }) {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path
        d={back ? 'M17 10H4M9 4.5 3.5 10 9 15.5' : 'M3 10h13M11 4.5l5.5 5.5-5.5 5.5'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
