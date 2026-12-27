'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { community, jobs, projects } from '@/views/facts/facts';
import {
  homes,
  mail,
  papers,
  profiles,
  skills,
  small,
  stories,
  type Link,
  type Photo,
} from './content';
import { fontReady } from './fonts';
import { layName, SIZE } from './name';
import { along, keyed, onward } from './rules';
import { createSound, type Sound } from './sound';
import { startStage, type Stage } from './stage';
import { CREAM, INK } from './pen';
import { CONTACT, DIAL, looks, PAPERS, SKILLS, WHEELS, WORK } from './stops';
import s from './oo.module.css';

const outside = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};

const ids = [
  'top',
  ...stories.map((t) => t.id),
  'homes',
  'skills',
  'more',
  'work',
  'certificates',
  'contact',
];
// Where a list has no room for all its texts, only the chosen one shows its own
const TIGHT = '(max-aspect-ratio: 17/20), (max-height: 479px)';
const NONE: Photo[] = [];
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

function Links({ list, first }: { list: Link[]; first?: ReactNode }) {
  return (
    <ul className={s.links}>
      {first && <li>{first}</li>}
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
  const [paper, setPaper] = useState(0);
  const [job, setJob] = useState(0);
  const [tight, setTight] = useState(false);
  const [photo, setPhoto] = useState({ stop: 0, at: -1 });
  const [menu, setMenu] = useState(false);
  const nav = useRef<HTMLElement>(null);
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
    const warm = new Set<number>();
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
          onLook(shown, { text, ground }) {
            shown.forEach((on, i) => {
              const look = on.toFixed(2);
              if (seen[i] === look) return;
              seen[i] = look;
              if (on > 0.6 && !warm.has(i)) {
                warm.add(i);
                for (const { src } of stories[i - 1]?.photos ?? NONE) new Image().src = src;
              }
              const move = calm ? '' : `translate3d(0,${((1 - on) * 18).toFixed(1)}px,0)`;
              for (const el of i === SKILLS ? [blocks[i], cloud.current!] : [blocks[i]]) {
                el.style.opacity = look;
                el.style.transform = move;
                el.dataset.on = String(on > 0.6);
              }
            });
            if (ground !== colour) {
              colour = ground;
              main.style.setProperty('--floor', ground);
              main.style.setProperty('--now', text);
              main.style.setProperty('--not', text === INK ? CREAM : INK);
            }
          },
          onSay: (i, text) => setSaid((all) => all.map((old, k) => (k === i ? text : old))),
          onOffer: (i, name) => setOffers((all) => all.map((old, k) => (k === i - 1 ? name : old))),
          onBusy: (i, on) => setBusy((all) => all.map((old, k) => (k === i ? on : old))),
          onPick: (i, k) => (i === WHEELS ? setHome : i === PAPERS ? setPaper : setHole)(k),
          onOpen: (i) => sections[i].querySelector<HTMLElement>('a[data-on="true"]')?.click(),
          onLens: (stop, at) => setPhoto({ stop, at }),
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
    const settle = () => {
      clearTimeout(idle);
      if (calm) return;
      if (scrollY !== from) down = scrollY > from;
      from = scrollY;
      idle = setTimeout(() => {
        if (fingers) return;
        const top = tops[onward(scrollY, tops, down)];
        if (Math.abs(scrollY - top) > 2) scrollTo({ top, behavior: 'smooth' });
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

    // The arrow keys go from stop to stop
    let aim = 0;
    let pressed = -Infinity;
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const quick = e.timeStamp - pressed < 700;
      const next = keyed(e.key, quick ? aim : Math.round(along(scrollY, tops)), tops.length - 1);
      if (next === null) return;
      e.preventDefault();
      aim = next;
      pressed = e.timeStamp;
      scrollTo({ top: tops[aim], behavior: calm ? 'instant' : 'smooth' });
    };
    addEventListener('keydown', key);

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
      texts.disconnect();
      clearTimeout(idle);
      removeEventListener('scroll', settle);
      removeEventListener('touchstart', finger);
      removeEventListener('touchend', finger);
      removeEventListener('touchcancel', finger);
      removeEventListener('keydown', key);
      main.removeEventListener('focusin', focus);
      stage.current?.dispose();
      stage.current = null;
      noise.end();
    };
  }, []);

  useEffect(() => {
    const room = matchMedia(TIGHT);
    const look = () => setTight(room.matches);
    look();
    room.addEventListener('change', look);
    return () => room.removeEventListener('change', look);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const from = scrollY;
    const shut = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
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

  // The next photo of a story, and after the last one it closes
  const look = (stop: number, photos: Photo[]) => {
    const next = (photo.stop === stop ? photo.at : -1) + 1;
    if (next < photos.length) stage.current?.open(stop, next, photos[next]);
    else stage.current?.close();
  };
  const act = (stop: number) => {
    sound.current?.wake();
    stage.current?.act(stop);
  };
  const story = words.find((k) => k.id === skill)!;

  return (
    <main ref={root} className={s.page} data-ready={ready}>
      <canvas ref={canvas} className={s.stage} aria-hidden="true" />

      <header className={s.top}>
        <a href="#top" className={s.me}>
          Oo
        </a>
        <nav aria-label="Main" ref={nav}>
          <button type="button" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            Projects
          </button>
          <div className={s.menu} hidden={!menu}>
            {[...stories, { id: 'homes', name: 'This site' }].map(({ id, name }) => (
              <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>
                {name}
              </a>
            ))}
            <a href="#more" onClick={() => setMenu(false)}>
              More projects
            </a>
            <a href="#skills" className={s.packed} onClick={() => setMenu(false)}>
              Skills
            </a>
            <a href="#work" className={s.packed} onClick={() => setMenu(false)}>
              Work
            </a>
            <a href="#certificates" className={s.packed} onClick={() => setMenu(false)}>
              Certificates
            </a>
          </div>
          <a href="#skills" className={s.loose}>
            Skills
          </a>
          <a href="#work" className={s.loose}>
            Work
          </a>
          <a href="#certificates" className={s.loose}>
            Certificates
          </a>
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
            I’m a third-year Computer Science student at KMUTT and a software engineer intern at
            Issa Compass. I build backends, and the setup that keeps them running.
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
              <p aria-live="polite">
                {photo.stop === k + 1 && photo.at >= 0 ? t.photos![photo.at].said : said[k + 1]}
              </p>
            </div>
            <div className={s.notes}>
              {t.notes.map((note) => (
                <p key={note}>{note}</p>
              ))}
              <Links
                list={t.links}
                first={
                  t.photos && (
                    <button type="button" onClick={() => look(k + 1, t.photos!)}>
                      {t.photos[(photo.stop === k + 1 ? photo.at : -1) + 1]?.see ??
                        'Close the photo'}
                    </button>
                  )
                }
              />
            </div>
          </div>
        </Stop>
      ))}

      <Stop i={WHEELS}>
        <div className={s.story}>
          <div>
            <h2>Where this site runs</h2>
            <p className={s.lead}>
              It’s called Adorio, and it has moved four times in under two years. One command starts
              all of it, on any host.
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
              A small program checks every host every 5 minutes. If the main one fails twice, a
              backup takes over and I get an email.
            </p>
            <Links list={[{ label: 'See the code', href: projects[2].href! }]} />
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
              The big circle is what runs behind a site, the small one is what you see of it. Press
              a word to read what I did with it.
            </p>
          </div>
          <p className={s.about} aria-live="polite">
            <b>{story.name}.</b> {story.story}
          </p>
        </div>
      </Stop>

      <Stop i={DIAL}>
        <div className={s.story}>
          <h2>More projects</h2>
          <ol className={s.small}>
            {small.map((item, i) => (
              <li key={item.name} data-on={hole === i}>
                {tight ? (
                  <button
                    type="button"
                    aria-pressed={hole === i}
                    onClick={() => stage.current?.pick(DIAL, i)}
                  >
                    <i>{i + 1}</i> {item.name}
                  </button>
                ) : (
                  <a
                    href={item.href}
                    data-on={hole === i}
                    onPointerEnter={(e) =>
                      e.pointerType === 'mouse' && stage.current?.pick(DIAL, i)
                    }
                    onFocus={() => stage.current?.pick(DIAL, i)}
                    {...outside(item.href)}
                  >
                    <i>{i + 1}</i>
                    <span className={s.line}>
                      <b>{item.name}</b> <span>{item.said}</span>
                    </span>
                  </a>
                )}
              </li>
            ))}
          </ol>
          {tight && (
            <p className={s.told} aria-live="polite">
              {small[hole].said}{' '}
              <a href={small[hole].href} data-on="true" {...outside(small[hole].href)}>
                Open {small[hole].name}
              </a>
            </p>
          )}
        </div>
      </Stop>

      <Stop i={WORK}>
        <h2 className={s.over}>Work and studies</h2>
        <ul className={s.jobs}>
          {jobs.map(({ name, when, text }, i) => (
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
              {(!tight || job === i) && <p>{text}</p>}
            </li>
          ))}
        </ul>
      </Stop>

      <Stop i={PAPERS}>
        <div className={s.story}>
          <h2>Certificates</h2>
          <ol className={s.papers}>
            {papers.map(({ name, when, href }, i) => (
              <li key={name} data-on={paper === i}>
                <button
                  type="button"
                  aria-pressed={paper === i}
                  onClick={() => stage.current?.pick(PAPERS, i)}
                >
                  {name}
                </button>
                <span>{when}</span>
                <a href={href} aria-label={`Check ${name}`} {...outside(href!)}>
                  Check it
                </a>
              </li>
            ))}
          </ol>
          <p className={s.told} aria-live="polite">
            {papers[paper].text}
          </p>
          <div className={s.notes}>
            {community.map(({ name, when, text }) => (
              <p key={name}>
                <b>{name}</b>, {when!.replace('Since', 'since')}. {text}
              </p>
            ))}
          </div>
        </div>
      </Stop>

      <Stop i={CONTACT}>
        <div className={s.story}>
          <div>
            <h2>I’m looking for an internship</h2>
            <p className={s.lead}>
              From June 2027, in backend, infra or DevOps. In Bangkok, or remote.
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
