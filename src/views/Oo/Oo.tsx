'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { homes, jobs, mail, profiles, skills, small, stories, type Link } from './content';
import { fontReady } from './fonts';
import { layName, SIZE } from './name';
import { along } from './rules';
import { createSound, type Sound } from './sound';
import { startStage, type Stage } from './stage';
import { looks, SKILLS } from './stops';
import s from './oo.module.css';

const outside = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};

const WHEELS = 6;
const DIAL = 8;
const ids = ['top', ...stories.map((t) => t.id), 'homes', 'skills', 'smaller', 'work', 'contact'];
const words = [...skills.behind, ...skills.both, ...skills.front];

// What the canvas draws first, there before the scripts are
function Name({ stack }: { stack: boolean }) {
  const { w, h, x, y, eyes } = layName(stack);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={stack ? s.tall : s.wide} aria-hidden="true">
      <text x={x} y={y} fontSize={SIZE} fill="#17140f">
        Oakar
      </text>
      {eyes.map((e) => (
        <g key={e.x}>
          <circle cx={e.x} cy={e.y} r={e.r} fill="#f7f1e3" />
          <circle cx={e.x} cy={e.y + e.r * 0.1} r={e.r * 0.46} fill="#17140f" />
        </g>
      ))}
    </svg>
  );
}

function Links({ list }: { list: Link[] }) {
  return (
    <ul className={s.links}>
      {list.map((link) => (
        <li key={link.label}>
          <a href={link.href} {...outside(link.href)}>
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Stop({ i, children, more }: { i: number; children: ReactNode; more?: ReactNode }) {
  const { side, ground, text } = looks[i];
  return (
    <section
      id={ids[i]}
      className={s.stop}
      style={{ '--ground': ground, '--text': text } as CSSProperties}
    >
      <div className={s.words} data-words data-side={side}>
        {children}
      </div>
      {more}
    </section>
  );
}

export default function Oo() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cloud = useRef<HTMLUListElement>(null);
  const stage = useRef<Stage | null>(null);
  const sound = useRef<Sound | null>(null);
  const [ready, setReady] = useState(false);
  const [loud, setLoud] = useState(true);
  const [said, setSaid] = useState<string[]>(ids.map(() => ''));
  const [offers, setOffers] = useState(stories.map((t) => t.act));
  const [busy, setBusy] = useState(ids.map(() => false));
  const [home, setHome] = useState(0);
  const [hole, setHole] = useState(0);
  const [skill, setSkill] = useState(words[0].id);

  useEffect(() => {
    let gone = false;
    const main = root.current!;
    const sections = [...main.querySelectorAll<HTMLElement>('section')];
    const blocks = sections.map((el) => el.querySelector<HTMLElement>('[data-words]')!);
    const noise = (sound.current = createSound());
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tops: number[] = [];
    const measure = () => (tops = sections.map((el) => el.offsetTop));
    const seen: string[] = [];
    let colour = '';

    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(main);
    // Longer words push the picture up
    const texts = new ResizeObserver(() => stage.current?.measure());

    void fontReady().then(() => {
      if (gone || !canvas.current) return;
      stage.current = startStage(
        canvas.current,
        () => along(scrollY, tops),
        {
          onFirstFrame: () => setReady(true),
          heights: () =>
            blocks.map((el, i) => {
              const words = el.lastElementChild as HTMLElement;
              return el.offsetHeight - (i ? 0 : words.offsetTop);
            }),
          onPlace: () => {},
          onLook(shown, text) {
            shown.forEach((on, i) => {
              const look = on.toFixed(2);
              if (seen[i] === look) return;
              seen[i] = look;
              const move = calm ? '' : `translate3d(0,${((1 - on) * 18).toFixed(1)}px,0)`;
              for (const el of i === SKILLS ? [blocks[i], cloud.current!] : [blocks[i]]) {
                el.style.opacity = look;
                el.style.transform = move;
                el.dataset.on = String(on > 0.6);
              }
            });
            if (text !== colour) main.style.setProperty('--now', (colour = text));
          },
          onSay: (i, text) => setSaid((all) => all.map((old, k) => (k === i ? text : old))),
          onOffer: (i, name) => setOffers((all) => all.map((old, k) => (k === i - 1 ? name : old))),
          onBusy: (i, on) => setBusy((all) => all.map((old, k) => (k === i ? on : old))),
          onPick: (i, k) => (i === WHEELS ? setHome(k) : setHole(k)),
          measure(size) {
            cloud.current!.style.setProperty('--size', String(size));
            const all = [...cloud.current!.children] as HTMLElement[];
            const wide = all.map((el) => el.offsetWidth);
            const [a, b] = [skills.behind.length, skills.behind.length + skills.both.length];
            return {
              behind: wide.slice(0, a),
              both: wide.slice(a, b),
              front: wide.slice(b),
              line: all[0].offsetHeight,
            };
          },
          onSpots(spots) {
            [...cloud.current!.children].forEach((el, i) => {
              const at = spots?.[i];
              if (at) (el as HTMLElement).style.translate = `${at.x}px ${at.y}px`;
            });
          },
        },
        { calm, sound: noise },
      );
      blocks.forEach((el) => texts.observe(el));
    });

    // Between two stops there's nothing to read, so it goes on to the next one
    let idle: ReturnType<typeof setTimeout>;
    let fingers = 0;
    let from = scrollY;
    let down = true;
    let stood = Math.round(along(scrollY, tops));
    const settle = () => {
      clearTimeout(idle);
      if (calm) return;
      if (scrollY !== from) down = scrollY > from;
      from = scrollY;
      idle = setTimeout(() => {
        if (fingers) return;
        const at = along(scrollY, tops);
        let stop = down ? Math.ceil(at - 0.02) : Math.floor(at + 0.02);
        // One short flick from where it stood is enough to go on
        if (at === stood && Math.abs(scrollY - tops[at]) > 24) stop += down ? 1 : -1;
        stood = Math.min(tops.length - 1, Math.max(0, stop));
        if (Math.abs(scrollY - tops[stood]) > 2) scrollTo({ top: tops[stood], behavior: 'smooth' });
      }, 220);
    };
    const finger = (e: TouchEvent) => {
      fingers = e.touches.length;
      settle();
    };
    addEventListener('scroll', settle, { passive: true });
    addEventListener('touchstart', finger, { passive: true });
    addEventListener('touchend', finger, { passive: true });
    addEventListener('touchcancel', finger, { passive: true });

    // Tabbing to something further along takes you there
    const focus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      const i = sections.findIndex((section) => section.contains(el));
      if (i < 0 || !el.matches(':focus-visible')) return;
      if (Math.abs(along(scrollY, tops) - i) > 0.3)
        scrollTo({ top: tops[(stood = i)], behavior: 'instant' });
    };
    main.addEventListener('focusin', focus);
    return () => {
      gone = true;
      sizes.disconnect();
      texts.disconnect();
      clearTimeout(idle);
      removeEventListener('scroll', settle);
      removeEventListener('touchstart', finger);
      removeEventListener('touchend', finger);
      removeEventListener('touchcancel', finger);
      main.removeEventListener('focusin', focus);
      stage.current?.dispose();
      stage.current = null;
      noise.end();
    };
  }, []);

  const act = (stop: number) => {
    sound.current?.wake();
    stage.current?.act(stop);
  };
  const story = words.find((k) => k.id === skill)!;

  return (
    <main ref={root} className={s.page} data-ready={ready}>
      <canvas ref={canvas} className={s.stage} aria-hidden="true" />

      <header className={s.top}>
        <nav aria-label="Main">
          <a href={`#${ids[1]}`}>Projects</a>
          <a href="#skills">Skills</a>
          <a href="#work">Work</a>
          <a href="/resume">Resume</a>
          <a href="#contact">Contact</a>
        </nav>
        <button
          type="button"
          aria-pressed={loud}
          aria-label="Sound"
          onClick={() => {
            sound.current?.set(!loud);
            setLoud(!loud);
          }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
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
        </button>
      </header>

      <Stop i={0}>
        <Name stack={false} />
        <Name stack />
        <div className={s.hello}>
          <h1>
            <span className={s.sr}>Oakar Oo. </span>
            Backend developer in Bangkok, looking for an internship from June 2027.
          </h1>
          <p>
            My name ends in two circles, a big one and a small one. They’ll show you what I’ve
            built.
          </p>
        </div>
      </Stop>

      {stories.map((t, k) => (
        <Stop key={t.id} i={k + 1}>
          <div className={s.story}>
            <div>
              <h2>{t.name}</h2>
              <p className={s.lead}>{t.lead}</p>
            </div>
            <div className={s.try}>
              <button
                type="button"
                className={s.act}
                aria-disabled={busy[k + 1]}
                onClick={() => act(k + 1)}
              >
                {offers[k]}
              </button>
              <p aria-live="polite">{said[k + 1]}</p>
            </div>
            <div className={s.notes}>
              {t.notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
              <Links list={t.links} />
            </div>
          </div>
        </Stop>
      ))}

      <Stop i={WHEELS}>
        <div className={s.story}>
          <div>
            <h2>Five homes</h2>
            <p className={s.lead}>
              This site has moved four times in under two years. It all starts from one line, so
              moving means starting that line somewhere else.
            </p>
          </div>
          <div className={s.try}>
            <button
              type="button"
              className={s.act}
              aria-disabled={busy[WHEELS]}
              onClick={() => act(WHEELS)}
            >
              {home === homes.length - 1 ? 'Back to the first' : 'Push it to the next'}
            </button>
            <p aria-live="polite">{homes[home].said}</p>
          </div>
          <div className={s.notes}>
            <p>
              A small program checks every host every 5 minutes. When one fails twice, visitors go
              to the spare, and I get an email.
            </p>
          </div>
        </div>
      </Stop>

      <Stop
        i={SKILLS}
        more={
          <ul ref={cloud} className={s.cloud}>
            {words.map((k) => (
              <li key={k.id}>
                <button type="button" aria-pressed={skill === k.id} onClick={() => setSkill(k.id)}>
                  {k.name}
                </button>
              </li>
            ))}
          </ul>
        }
      >
        <div className={s.story}>
          <div>
            <h2>What I work with</h2>
            <p className={s.lead}>
              The big one is everything behind a site. The small one is what you see of it.
            </p>
          </div>
          <p className={s.about} aria-live="polite">
            <b>{story.name}.</b> {story.story}
          </p>
        </div>
      </Stop>

      <Stop i={DIAL}>
        <div className={s.story}>
          <h2>Smaller things</h2>
          <ol className={s.small}>
            {small.map((item, i) => (
              <li key={item.name} data-on={hole === i}>
                <a
                  href={item.href}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && stage.current?.pick(DIAL, i)}
                  onFocus={() => stage.current?.pick(DIAL, i)}
                  {...outside(item.href)}
                >
                  <b>{item.name}</b>
                  <span>{item.said}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </Stop>

      <Stop i={9}>
        <h2 className={s.sr}>Work and studies</h2>
        <ul className={s.jobs}>
          {jobs.map((job) => (
            <li key={job.what}>
              <span>{job.when}</span>
              <h3>{job.what}</h3>
              <p>{job.did}</p>
            </li>
          ))}
        </ul>
      </Stop>

      <Stop i={10}>
        <div className={s.story}>
          <div>
            <h2>I’m looking for an internship</h2>
            <p className={s.lead}>
              From June 2027, in backend, infra or DevOps. Bangkok or remote.
            </p>
          </div>
          <a className={s.mail} href={`mailto:${mail}`}>
            {mail}
          </a>
          <Links list={profiles} />
        </div>
      </Stop>
    </main>
  );
}
