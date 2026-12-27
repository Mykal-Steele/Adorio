'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  homes,
  mail,
  others,
  papers,
  profiles,
  rooms,
  skills,
  tapes,
  work,
  type Room,
} from './content';
import { fontsReady } from './fonts';
import { along, onward } from './path';
import { stopNames as stops } from './place';
import type { Running } from './scene';
import { createSound, type Sound } from './sound';
import s from './ant.module.css';

const site = 'https://github.com/Mykal-Steele/Adorio';
const outside = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};

// Which part of the menu each stop belongs to
const menu = [
  { name: 'Projects', to: rooms[0].id, has: [...rooms.map((r) => r.id), 'homes', 'more'] },
  { name: 'Skills', to: 'skills', has: ['skills'] },
  { name: 'Work', to: 'work', has: ['work'] },
  { name: 'Certificates', to: 'certificates', has: ['certificates'] },
  { name: 'Contact', to: 'contact', has: ['contact'] },
];

// Without 3D the page is still a page: everything in one column, in the same order
type Mode = 'wait' | 'live' | 'flat';

export default function Ant() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const running = useRef<Running | null>(null);
  const sound = useRef<Sound | null>(null);
  const [mode, setMode] = useState<Mode>('wait');
  const [spot, setSpot] = useState(4);
  const [free, setFree] = useState(false);
  const [said, setSaid] = useState<string[]>(rooms.map(() => ''));
  const [offers, setOffers] = useState(rooms.map((r) => r.act));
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
    const words = sections.map((el) => el.querySelector<HTMLElement>('[data-words]')!);
    const noise = (sound.current = createSound());
    let tops: number[] = [];
    const measure = () => (tops = sections.map((el) => el.offsetTop));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(main);
    void Promise.all([import('./scene'), fontsReady()])
      .then(([{ startBox }]) => {
        if (gone || !canvas.current) return;
        measure();
        running.current = startBox(
          canvas.current,
          veil.current!,
          () => along(scrollY, tops),
          {
            names: others.map((o) => o.name),
            tapes,
            photos: papers.map(({ photo }) => photo),
          },
          {
            onFirstFrame: () => setMode('live'),
            onLost: () => setMode('flat'),
            onSay: (i, text) => setSaid((all) => all.map((old, k) => (k === i ? text : old))),
            onOffer: (i, name) => setOffers((all) => all.map((old, k) => (k === i ? name : old))),
            onHome: (i) => setSpot(i),
            onPaper: (i) => show(papers[i].photo),
            onFree: setFree,
            heights: () =>
              words.map((el) => {
                const last = el.lastElementChild as HTMLElement;
                const first = el.firstElementChild as HTMLElement;
                return last.offsetTop + last.offsetHeight - first.offsetTop;
              }),
            onPlace: (i, at) => words[i].style.setProperty('--at', `${at.toFixed(0)}px`),
            onLook: (list) =>
              list.forEach((on, i) => {
                const { style } = words[i];
                style.opacity = on.toFixed(2);
                style.pointerEvents = on > 0.6 ? 'auto' : 'none';
              }),
          },
          { calm, sound: noise },
        );
      })
      .catch(() => setMode('flat'));

    // There's nothing to read halfway, so after a while it walks on to the next stop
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
      }, 900);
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
    if (running.current) running.current.home(i);
    else setSpot(i);
  }, []);

  const every = skills.flatMap((g) => g.list);
  const story = every.find((k) => k.id === skill)!;
  useEffect(() => {
    running.current?.light(every.findIndex((k) => k.id === skill));
  });

  return (
    <main ref={root} className={s.page} data-mode={mode} data-free={free}>
      <div className={s.stage} aria-hidden="true">
        <canvas ref={canvas} />
        <div ref={veil} className={s.veil} />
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

      <section id="top" className={s.stop}>
        <div className={s.words} data-words>
          <h1>
            <span className={s.sr}>Oakar Oo, </span>
            Backend developer in Bangkok
          </h1>
          <p className={s.lead}>
            I’m a third-year student looking for an internship from June 2027. Three of us built the
            check-in box here in a week. My other projects are inside it.
          </p>
          <p>Scroll to go through it, or click anywhere to walk there.</p>
        </div>
      </section>

      {rooms.slice(0, 3).map((room, i) => (
        <Project
          key={room.id}
          room={room}
          offer={offers[i]}
          said={said[i]}
          act={() => {
            sound.current?.wake();
            running.current?.act(i);
          }}
          show={() => show(room.photo)}
        />
      ))}

      <section id="homes" className={s.stop}>
        <div className={s.words} data-words>
          <h2>This site</h2>
          <p className={s.lead}>
            Adorio is this site and the apps on it. One command starts all of it on any host. I’ve
            moved it four times. When my Azure access ended, my free backup took over.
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
          <ul className={s.links}>
            <li>
              <a href={site} {...outside(site)}>
                See the code
              </a>
            </li>
          </ul>
        </div>
      </section>

      {rooms.slice(3).map((room, k) => (
        <Project
          key={room.id}
          room={room}
          offer={offers[k + 3]}
          said={said[k + 3]}
          act={() => {
            sound.current?.wake();
            running.current?.act(k + 3);
          }}
          show={() => show(room.photo)}
        />
      ))}

      <section id="skills" className={s.stop}>
        <div className={s.words} data-words>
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
      </section>

      <section id="more" className={s.stop}>
        <div className={s.words} data-words>
          <h2>More projects</h2>
          <ul className={s.others}>
            {others.map((item, i) => (
              <li key={item.name}>
                <a
                  href={item.href}
                  onPointerEnter={() => running.current?.pick(i)}
                  onFocus={() => running.current?.pick(i)}
                  {...outside(item.href)}
                >
                  {item.name}
                </a>
                <p>{item.caption}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="work" className={s.stop}>
        <div className={s.words} data-words>
          <h2>Where I’ve worked and studied</h2>
          <ul className={s.jobs}>
            {work.map(({ name, when, text }, i) => (
              <li key={name} data-on={job === i}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={job === i}
                    onClick={() => {
                      setJob(i);
                      running.current?.job(i);
                    }}
                  >
                    {name}
                  </button>
                </h3>
                <span>{when}</span>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="certificates" className={s.stop}>
        <div className={s.words} data-words>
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

      <section id="contact" className={s.stop}>
        <div className={s.words} data-words>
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
        </div>
      </section>

      {free && (
        <button type="button" className={s.back} onClick={() => running.current?.back()}>
          Back to {menu.find((m) => m.has.includes(stops[here]))?.name.toLowerCase() ?? 'the start'}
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

function Project({
  room,
  offer,
  said,
  act,
  show,
}: {
  room: Room;
  offer: string;
  said: string;
  act(): void;
  show(): void;
}) {
  return (
    <section id={room.id} className={s.stop}>
      <div className={s.words} data-words>
        <h2>{room.name}</h2>
        <p className={s.lead}>{room.lead}</p>
        <div className={s.try}>
          <button type="button" className={s.act} onClick={act}>
            {offer}
          </button>
          <p className={s.said} aria-live="polite">
            {said}
          </p>
        </div>
        {room.notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
        <ul className={s.links}>
          <li>
            <button type="button" onClick={show}>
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
    </section>
  );
}
