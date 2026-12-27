'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { certificates, community, jobs } from '@/views/facts/facts';
import { fontsReady } from './fonts';
import { noDamage, readDamage, type Damage } from './rules';
import type { RunningTable } from './scene';
import { Sound } from './sound';
import { bits, drawers, home, papers, stops, type Stop } from './stops';
import s from './break.module.css';

const KEPT = 'broken-things';

type Say = Record<string, string>;
type Offer = Record<string, string[]>;

function Story({
  stop,
  open,
  toggle,
  read,
}: {
  stop: Stop;
  open: boolean;
  toggle: () => void;
  read: (part: number) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLButtonElement>(null);
  const was = useRef(open);
  // A story that opens under the edge of the screen comes up to where it can be read
  useEffect(() => {
    if (open === was.current) return;
    was.current = open;
    const button = head.current;
    if (!open || !button || button.offsetWidth === 0) return;
    const { top } = button.getBoundingClientRect();
    if (top > innerHeight * 0.55) scrollBy({ top: top - 84 });
  }, [open]);
  useEffect(() => {
    if (!open || !list.current) return;
    const parts = [...list.current.children];
    const watch = new IntersectionObserver(
      (seen) => {
        for (const one of seen) if (one.isIntersecting) read(parts.indexOf(one.target));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    parts.forEach((part) => watch.observe(part));
    return () => watch.disconnect();
  }, [open, read]);

  return (
    <>
      <button type="button" className={s.more} aria-expanded={open} onClick={toggle} ref={head}>
        {open ? 'Close' : stop.more}
      </button>
      <div className={s.story} hidden={!open}>
        <div ref={list}>
          {stop.story.map((part) => (
            <div key={part.text} className={s.part}>
              <p>{part.text}</p>
              {part.picture && (
                <Image
                  src={part.picture.src}
                  alt={part.picture.alt}
                  width={part.picture.w}
                  height={part.picture.h}
                  sizes="(max-width: 759px) 92vw, (max-width: 1023px) and (orientation: portrait) 92vw, 480px"
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// The project's name stands out in the sentence it's in
function Lead({ stop }: { stop: Stop }) {
  const [before, after] = stop.lead.split(stop.name);
  return (
    <p>
      {before}
      {after !== undefined && <strong>{stop.name}</strong>}
      {after}
    </p>
  );
}

function Made({ stop }: { stop: Stop }) {
  return (
    <p className={s.made}>
      <span>{stop.tools}</span>
      {stop.links.map((link) => (
        <a key={link.href} href={link.href}>
          {link.label}
        </a>
      ))}
    </p>
  );
}

function Doing({
  names,
  text,
  act,
}: {
  names: string[];
  text: string;
  act: (name: string) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const pressed = useRef(-Infinity);
  // The button you pressed is often gone afterwards, so the next one takes its place
  useEffect(() => {
    if (performance.now() - pressed.current > 1500) return;
    pressed.current = -Infinity;
    if (document.activeElement === document.body)
      row.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [names]);
  return (
    <div className={s.doing}>
      <p className={s.say} aria-live="polite">
        {text}
      </p>
      <div className={s.buttons} ref={row}>
        {names.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              pressed.current = performance.now();
              act(name);
            }}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Break() {
  const page = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const table = useRef<RunningTable | null>(null);
  const sound = useRef<Sound | null>(null);
  const damage = useRef<Damage>(noDamage());
  const [say, setSay] = useState<Say>({});
  const [offer, setOffer] = useState<Offer>({});
  const [open, setOpen] = useState<string[]>([]);
  const [menu, setMenu] = useState(false);
  const nav = useRef<HTMLElement>(null);
  // The list of skills or the cabinet itself: the story shows up next to the one you pressed
  const [listed, setListed] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [flat, setFlat] = useState(false);
  const [noisy, setNoisy] = useState(true);
  // Goes up when the graphics card drops the picture, and the table is set again
  const [life, setLife] = useState(0);

  useEffect(() => {
    let gone = false;
    let again: ReturnType<typeof setTimeout> | undefined;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const day = new URLSearchParams(location.search).get('day');
    sound.current ??= new Sound();
    if (life === 0) {
      try {
        damage.current = readDamage(localStorage.getItem(KEPT));
      } catch {
        // Storage can be switched off. Then nothing's remembered.
      }
    }
    const painted = new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));
    void Promise.all([import('./scene'), fontsReady().catch(() => {}), painted]).then(
      ([{ startTable }]) => {
        if (gone || !canvas.current || !page.current || !sound.current) return;
        try {
          table.current = startTable(
            canvas.current,
            page.current,
            {
              onSay: (id, text) => {
                setSay((all) => ({ ...all, [id]: text }));
                if (id === 'drawers') setListed(false);
              },
              onOffer: (id, names) => setOffer((all) => ({ ...all, [id]: names })),
              onTag: (name, x, y) => {
                const el = tag.current;
                if (!el) return;
                el.style.opacity = name ? '1' : '0';
                if (!name) return;
                if (el.textContent !== name) el.textContent = name;
                const half = el.offsetWidth / 2;
                const left = Math.min(innerWidth - half - 8, Math.max(half + 8, x));
                el.style.transform = `translate(${left - half}px, ${y - 46}px)`;
              },
              onSaved: () => {
                try {
                  localStorage.setItem(KEPT, JSON.stringify(damage.current));
                } catch {
                  // Same as above
                }
              },
              onFirstFrame: () => setDrawn(true),
              onLost: () => {
                table.current?.dispose();
                table.current = null;
                setDrawn(false);
                if (life < 3) setTimeout(() => setLife(life + 1), 400);
                else setFlat(true);
              },
            },
            {
              calm,
              sound: sound.current,
              damage: damage.current,
              day: day ? Number(day) : undefined,
            },
          );
          if (process.env.NODE_ENV !== 'production')
            (window as unknown as { table: RunningTable }).table = table.current;
        } catch {
          // The graphics card may only be restarting, so try once more
          if (life === 0) again = setTimeout(() => setLife(1), 1500);
          else setFlat(true);
        }
      },
    );
    return () => {
      gone = true;
      clearTimeout(again);
      table.current?.dispose();
      table.current = null;
    };
  }, [life]);

  useEffect(() => () => sound.current?.dispose(), []);

  // The browser keeps the place you left, but in the middle of a glide that's a place you never
  // stopped at. So every jump writes down where you were going, and Back goes there.
  useEffect(() => {
    let goal: number | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = (top: number) => {
      goal = top;
      scrollTo({ top });
    };
    const target = () => {
      const el = document.getElementById(location.hash.slice(1));
      return el ? el.getBoundingClientRect().top + scrollY - 40 : 0;
    };
    const click = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest?.('a');
      if (!link?.getAttribute('href')?.startsWith('#') || e.metaKey || e.ctrlKey) return;
      history.replaceState({ ...history.state, top: goal ?? scrollY }, '');
      const to = document.getElementById(link.hash.slice(1));
      goal = to ? to.getBoundingClientRect().top + scrollY - 40 : null;
    };
    const back = (e: PopStateEvent) => {
      const top = (e.state as { top?: number } | null)?.top ?? target();
      goal = top;
      clearTimeout(timer);
      // After the browser's own idea of where to go
      timer = setTimeout(() => go(top), 30);
    };
    const free = () => (goal = null);
    document.addEventListener('click', click, true);
    addEventListener('popstate', back);
    addEventListener('scrollend', free);
    addEventListener('wheel', free, { passive: true });
    addEventListener('touchstart', free, { passive: true });
    return () => {
      clearTimeout(timer);
      document.removeEventListener('click', click, true);
      removeEventListener('popstate', back);
      removeEventListener('scrollend', free);
      removeEventListener('wheel', free);
      removeEventListener('touchstart', free);
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const shut = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    const from = scrollY;
    const moved = () => Math.abs(scrollY - from) > 60 && setMenu(false);
    const elsewhere = (e: PointerEvent) =>
      !nav.current?.contains(e.target as Node) && setMenu(false);
    addEventListener('keydown', shut);
    addEventListener('scroll', moved, { passive: true });
    addEventListener('pointerdown', elsewhere);
    return () => {
      removeEventListener('keydown', shut);
      removeEventListener('scroll', moved);
      removeEventListener('pointerdown', elsewhere);
    };
  }, [menu]);

  const act = useCallback((id: string, name: string) => {
    sound.current?.wake();
    table.current?.act(id, name);
  }, []);

  const toggle = (id: string) =>
    setOpen((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]));

  const jump = () => setMenu(false);

  const story = (stop: Stop) => (
    <Story
      stop={stop}
      open={flat || open.includes(stop.id)}
      toggle={() => toggle(stop.id)}
      read={(part) => table.current?.tell(stop.spot, part)}
    />
  );

  const told = drawers.flatMap((d) => d.skills).find((x) => x.name === say.drawers);

  return (
    <div
      ref={page}
      className={s.page}
      data-flat={flat ? '' : undefined}
      data-drawn={drawn && !flat ? '' : undefined}
    >
      <canvas
        key={life}
        ref={canvas}
        className={s.canvas}
        data-on={drawn ? '' : undefined}
        aria-hidden="true"
      />
      <div ref={tag} className={s.tag} aria-hidden="true" />

      <button
        type="button"
        className={s.sound}
        onClick={() => {
          sound.current?.set(!noisy);
          setNoisy(!noisy);
        }}
      >
        {noisy ? 'Mute' : 'Unmute'}
      </button>

      <header className={s.top}>
        <a href="#top" className={s.me}>
          Oakar Oo
        </a>
        <nav aria-label="Main" ref={nav}>
          <button type="button" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            <span className={s.wide}>Projects</span>
            <span className={s.slim}>Menu</span>
          </button>
          <div className={s.menu} hidden={!menu}>
            {[home, ...stops].map((stop) => (
              <a key={stop.id} href={`#${stop.id}`} onClick={jump}>
                {stop.name}
              </a>
            ))}
            <a href="#more" onClick={jump}>
              More projects
            </a>
            <a href="#work" onClick={jump} className={s.slim}>
              Work
            </a>
            <a href="#certificates" onClick={jump} className={s.slim}>
              Certificates
            </a>
          </div>
          <a href="#work" onClick={jump} className={s.wide}>
            Work
          </a>
          <a href="#skills" onClick={jump}>
            Skills
          </a>
          <a href="#certificates" onClick={jump} className={s.wide}>
            Certificates
          </a>
          <a href="/resume">Resume</a>
          <a href="#contact" onClick={jump}>
            Contact
          </a>
        </nav>
      </header>

      <main>
        <section id="top" className={s.hero}>
          <span id={home.id} className={s.anchor} />
          <h1 className={s.name}>Oakar Oo</h1>
          <div className={s.spot} data-spot="name" />
          <div className={s.words}>
            <div>
              <h2>{home.title}</h2>
              <p>{home.lead}</p>
            </div>
            <div>
              <Doing
                names={offer.name ?? ['Cut the cable']}
                text={say.name ?? home.first}
                act={(name) => act('name', name)}
              />
            </div>
          </div>
          <div className={s.under}>
            {story(home)}
            <Made stop={home} />
          </div>
        </section>

        {stops.map((stop, i) => (
          <section
            key={stop.id}
            id={stop.id}
            className={s.stop}
            data-side={i % 2 ? 'left' : 'right'}
          >
            <div className={s.spotWrap}>
              <div className={s.spot} data-spot={stop.spot} />
            </div>
            <div className={s.words}>
              <h2>{stop.title}</h2>
              <Lead stop={stop} />
              <Doing
                names={offer[stop.spot] ?? []}
                text={say[stop.spot] ?? stop.first}
                act={(name) => act(stop.spot, name)}
              />
              <Made stop={stop} />
              {story(stop)}
            </div>
          </section>
        ))}

        <section id="more" className={s.bits}>
          <h2>More projects</h2>
          <ul>
            {bits.map((bit) => (
              <li key={bit.id} id={bit.id}>
                <div className={s.spot} data-spot={bit.id} />
                <a href={bit.href}>{bit.name}</a>
                <p>
                  {bit.text} <span>{bit.goes}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section id="work" className={s.jobs}>
          <h2>Where I’ve worked and studied</h2>
          <ul>
            {jobs.map((job) => (
              <li key={job.name}>
                <h3>{job.name}</h3>
                <span>{job.when}</span>
                <p>{job.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="skills" className={s.stop} data-side="right">
          <div className={s.spotWrap}>
            <div className={s.spot} data-spot="drawers" />
          </div>
          <div className={s.words}>
            <h2>What I build with</h2>
            <p className={s.told} aria-live="polite" data-listed={listed ? '' : undefined}>
              {told
                ? told.story
                : say.drawers
                  ? 'This drawer is empty.'
                  : 'Each drawer says what I used it for.'}
            </p>
            {drawers.map(({ group, skills }) => (
              <div key={group} className={s.group}>
                <h3>{group}</h3>
                <p>
                  {skills.map(({ id, name }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={name === say.drawers}
                      onClick={() => {
                        setSay((all) => ({ ...all, drawers: name }));
                        act('drawers', name);
                        setListed(true);
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </p>
                {listed && told && skills.some((x) => x.name === told.name) && (
                  <p className={s.here}>{told.story}</p>
                )}
              </div>
            ))}
          </div>
        </section>

        <section id="certificates" className={s.papers}>
          <h2>Certificates</h2>
          <ul>
            {papers.map((paper, i) => {
              const { name, text, when, href } = certificates[i];
              const picture = (
                <Image
                  src={paper.image.src}
                  alt={paper.image.alt}
                  width={paper.image.width}
                  height={paper.image.height}
                  sizes="(max-width: 759px) 90vw, 30vw"
                />
              );
              return (
                <li key={paper.id}>
                  {href ? <a href={href}>{picture}</a> : picture}
                  <h3>{name}</h3>
                  <p>
                    {when && `${when}. `}
                    {text} {href && <a href={href}>Verify</a>}
                  </p>
                </li>
              );
            })}
          </ul>
          <h2>Community</h2>
          <ul>
            {community.map((one) => (
              <li key={one.name}>
                <h3>{one.name}</h3>
                <p>
                  {one.when}. {one.text}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section id="contact" className={s.end}>
          <div className={s.spot} data-spot="end" />
          <div className={s.words}>
            <h2>I’m looking for an internship from June 2027.</h2>
            <p>
              I’d like to work on backend, infra or DevOps. If it’s remote, the country doesn’t
              matter.
            </p>
            <p className={s.links}>
              <a href="mailto:me@oakar.dev">me@oakar.dev</a>
              <a href="https://github.com/Mykal-Steele">GitHub</a>
              <a href="https://linkedin.com/in/oakaroo">LinkedIn</a>
              <a href="/resume">Resume</a>
              <a href="https://concepts.oakar.dev">Other versions (v1.2)</a>
            </p>
            <Doing names={offer.end ?? []} text={say.end ?? ''} act={(name) => act('end', name)} />
          </div>
        </section>
      </main>
    </div>
  );
}
