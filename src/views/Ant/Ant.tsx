'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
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
import { hand, type Hand } from './hand';
import { stopNames as stops } from './place';
import type { Running } from './scene';
import { createSound, type Sound } from './sound';
import { roomFor } from './view';
import { along } from './way';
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

// 'still' until the box is drawn, 'flat' where it can't be: then it's one column, in the same order
type Mode = 'still' | 'live' | 'flat';
const every = skills.flatMap((g) => g.list);

export default function Ant() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const running = useRef<Running | null>(null);
  const sound = useRef<Sound | null>(null);
  const push = useRef<Hand | null>(null);
  const tops = useRef<number[]>([]);
  const [mode, setMode] = useState<Mode>('still');
  const [spot, setSpot] = useState(4);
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

  const pickJob = useCallback((i: number) => {
    setJob(i);
    running.current?.job(i);
  }, []);

  // To a stop from the menu: the next one turns like a page, one further away is just there
  const go = useCallback((id: string) => {
    const i = stops.indexOf(id);
    const y = tops.current[i];
    if (y === undefined) return;
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
    if (push.current && Math.abs(along(scrollY, tops.current) - i) <= 1) return push.current.to(y);
    scrollTo({ top: y, behavior: 'instant' });
    push.current?.to(y, 1);
  }, []);
  const follow = (e: MouseEvent) => {
    const id = (e.target as Element)
      .closest('a')
      ?.getAttribute('href')
      ?.match(/^#(.+)/)?.[1];
    if (!id || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    sound.current?.wake();
    go(id);
  };

  // The page: where the stops are, how the window is shared, and one push for each stop
  useEffect(() => {
    let gone = false;
    const main = root.current!;
    const sections = [...main.querySelectorAll<HTMLElement>('section')];
    const words = sections.map((el) => el.querySelector<HTMLElement>('[data-words]')!);
    const noise = (sound.current = createSound());
    let room = roomFor(innerWidth, innerHeight, []);
    const measure = () => {
      tops.current = sections.map((el) => el.offsetTop);
      const needs = words.map((el) => {
        const last = el.lastElementChild as HTMLElement;
        const first = el.firstElementChild as HTMLElement;
        return last.offsetTop + last.offsetHeight - first.offsetTop;
      });
      room = roomFor(main.clientWidth, sections[0].offsetHeight, needs);
      words.forEach((el, i) => el.style.setProperty('--at', `${room.words(i).toFixed(0)}px`));
      running.current?.measure();
    };
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(main);
    void Promise.all([import('./scene'), fontsReady().catch(() => {})])
      .then(([{ startBox }]) => {
        if (gone || !canvas.current) return;
        measure();
        running.current = startBox(
          canvas.current,
          veil.current!,
          {
            names: others.map((o) => o.name),
            tapes,
            skills: every.map((k) => k.name),
            photos: papers.map(({ photo }) => photo),
          },
          {
            where: () => along(scrollY, tops.current),
            room: () => room,
            onFirstFrame: () => {
              main.dataset.soft = String(along(scrollY, tops.current) < 0.5);
              setMode('live');
            },
            onLost: () => {
              running.current?.dispose();
              running.current = null;
              setMode('flat');
            },
            onSay: (i, text) => setSaid((all) => all.map((old, k) => (k === i ? text : old))),
            onOffer: (i, name) => setOffers((all) => all.map((old, k) => (k === i ? name : old))),
            onHome: setSpot,
            onPaper: (i) => show(papers[i].photo),
            onSkill: (i) => setSkill(every[i].id),
            onJob: pickJob,
            onOpen: (i) => {
              const { href } = others[i];
              if (href.startsWith('http')) open(href, '_blank', 'noopener');
              else location.href = href;
            },
            onLook: (list) =>
              list.forEach((on, i) => {
                words[i].style.setProperty('--on', on.toFixed(2));
                words[i].dataset.on = String(on > 0.6);
              }),
          },
          { calm, sound: noise },
        );
        running.current.light(0);
        running.current.job(0);
        if (process.env.NODE_ENV !== 'production')
          (window as unknown as { ant: Running }).ant = running.current;
      })
      .catch(() => setMode('flat'));

    push.current = hand(() => tops.current, 900);
    const mark = () => setHere(Math.round(along(scrollY, tops.current)));
    mark();
    addEventListener('scroll', mark, { passive: true });

    // Tabbing to something further along takes you there
    const focus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      const i = sections.findIndex((section) => section.contains(el));
      if (i < 0 || !el.matches(':focus-visible')) return;
      if (Math.abs(along(scrollY, tops.current) - i) > 0.3) push.current?.to(tops.current[i], 1);
    };
    main.addEventListener('focusin', focus);
    return () => {
      gone = true;
      sizes.disconnect();
      removeEventListener('scroll', mark);
      main.removeEventListener('focusin', focus);
      push.current?.stop();
      push.current = null;
      running.current?.dispose();
      running.current = null;
      noise.end();
    };
  }, [show, pickJob]);

  const put = useCallback((i: number) => {
    sound.current?.wake();
    if (running.current) running.current.home(i);
    else setSpot(i);
  }, []);

  const story = every.find((k) => k.id === skill)!;
  useEffect(() => {
    running.current?.light(every.findIndex((k) => k.id === skill));
  });

  return (
    <main ref={root} className={s.page} data-mode={mode} onClick={follow}>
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
        <div className={s.poster} aria-hidden="true" />
        <div className={s.words} data-words>
          <h1>
            <span className={s.sr}>Oakar Oo, </span>
            Backend developer in Bangkok
          </h1>
          <p className={s.lead}>
            I’m a third-year student looking for an internship from June 2027. Three of us built the
            check-in box here in a week. My other projects are inside it.
          </p>
          <div className={s.start}>
            <a href={`#${rooms[0].id}`} className={s.act}>
              See the projects
            </a>
            <a href={`mailto:${mail}`}>{mail}</a>
            <a href="https://github.com/Mykal-Steele" {...outside('https://')}>
              GitHub
            </a>
          </div>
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
          <div className={s.groups}>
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
                  <button type="button" aria-expanded={job === i} onClick={() => pickJob(i)}>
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
