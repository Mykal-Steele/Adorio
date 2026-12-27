'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { skillNotes } from '../facts/facts';
import { FlatCard } from './FlatCard';
import { fontsReady } from './fonts';
import { cans, goods, type Good } from './goods';
import { hand, type Hand } from './hand';
import { Reading } from './Reading';
import { Sound } from './sound';
import type { Stage } from './stage';
import { along, big, CANS, SMALL, small, stopOf, stops } from './way';
import s from './vending.module.css';

const ids = stops.map((stop) =>
  stop.kind === 'front'
    ? 'top'
    : stop.kind === 'sealed'
      ? goods[stop.good].id
      : stop.kind === 'open'
        ? `${goods[stop.good].id}-open`
        : stop.kind === 'small'
          ? 'small'
          : 'skills',
);
// The keys under the machine: one for each project, one for the small ones and one for the cans
const keys = [
  ...big.map((i) => ({ code: goods[i].code, name: goods[i].name, id: goods[i].id })),
  { code: 'C', name: 'Small ones', id: 'small' },
  { code: 'D', name: 'Skills', id: 'skills' },
];
const keyOf = (at: number) =>
  at < 1 ? -1 : at >= SMALL ? big.length + at - SMALL : Math.floor((at - 1) / 2);

const outside = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};

function Stop({ i, children, art }: { i: number; children: ReactNode; art?: ReactNode }) {
  return (
    <section id={ids[i]} data-stop className={s.stop} data-kind={stops[i].kind}>
      {art}
      <div className={s.words} data-words>
        {children}
      </div>
    </section>
  );
}

// A packet without the 3D
const Label = ({ good }: { good: Good }) => (
  <div
    className={s.label}
    style={{ '--bg': good.bg, '--ink': good.ink } as CSSProperties}
    aria-hidden="true"
  >
    <b>{good.name}</b>
    <span>{good.net}</span>
  </div>
);

const Links = ({ good }: { good: Good }) => (
  <p className={s.links}>
    {good.links.map((link) => (
      <a key={link.href} href={link.href} {...outside(link.href)}>
        {link.label}
      </a>
    ))}
  </p>
);

const zeros = goods.map(() => 0);
const put = <T,>(list: T[], at: number, value: T) => list.map((old, i) => (i === at ? value : old));

export default function Vending() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDialogElement>(null);
  const stage = useRef<Stage | null>(null);
  const sound = useRef<Sound | null>(null);
  const push = useRef<Hand | null>(null);
  const tops = useRef<number[]>([]);
  // The skill a link asked for, before there was a can to turn
  const wanted = useRef<[number, number] | null>(null);
  const [at, setAt] = useState(0);
  const [cards, setCards] = useState(zeros);
  const [steps, setSteps] = useState(zeros);
  const [ended, setEnded] = useState(-1);
  const [can, setCan] = useState(0);
  const [skill, setSkill] = useState(0);
  const [look, setLook] = useState<{ good: number; card: number } | null>(null);
  const [noisy, setNoisy] = useState(true);
  // 'still' until the machine is drawn, 'flat' where it can't be
  const [mode, setMode] = useState<'still' | 'live' | 'flat'>('still');
  // Goes up when the graphics chip drops the picture, and a new machine is built
  const [life, setLife] = useState(0);
  const flat = mode === 'flat';

  // Straight to a stop, or to a part of the reading
  const go = useCallback((id: string) => {
    const stop = ids.indexOf(id) >= 0 ? ids.indexOf(id) : stopOf(id);
    const el = document.getElementById(stop < 0 ? id : ids[stop]);
    if (!el) return;
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
    const from = Math.round(along(scrollY, tops.current));
    // The menu stays above what you came to read
    const y = el.getBoundingClientRect().top + scrollY - (stop < 0 ? 100 : 0);
    scrollTo({ top: y, behavior: 'instant' });
    push.current?.to(y, 1);
    if (stop >= 0 && stop !== from) stage.current?.jump(stop);
    const which = cans.findIndex((c) => c.id === id || c.skills.some((x) => x.id === id));
    if (which < 0) return;
    setCan(which);
    const index = Math.max(
      0,
      cans[which].skills.findIndex((x) => x.id === id),
    );
    setSkill(index);
    wanted.current = [which, index];
    stage.current?.skill(which, index);
  }, []);
  const onward = useCallback((stop: number, ms: number) => {
    push.current?.to(tops.current[stop], ms);
  }, []);
  const follow = (e: MouseEvent) => {
    const link = (e.target as Element).closest('a');
    const id = link?.getAttribute('href')?.match(/^#(.+)/)?.[1];
    if (!id || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    sound.current?.wake();
    go(id);
  };

  // The page itself: where the stops are, and one push for each
  useEffect(() => {
    const sections = [...root.current!.querySelectorAll<HTMLElement>('[data-stop]')];
    const read = root.current!.querySelector<HTMLElement>('[data-read]')!;
    let end = 0;
    const measure = () => {
      const top = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;
      tops.current = sections.map(top);
      end = top(read);
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(root.current!);
    const seen = () => {
      const y = scrollY;
      setAt(y > end - innerHeight / 2 ? stops.length : Math.round(along(y, tops.current)));
    };
    seen();
    addEventListener('scroll', seen, { passive: true });
    push.current = hand(() => [...tops.current, end], 900);
    const id = decodeURIComponent(location.hash.slice(1));
    if (id && ids.indexOf(id) < 0 && stopOf(id) >= 0) go(id);
    return () => {
      sizes.disconnect();
      removeEventListener('scroll', seen);
      push.current?.stop();
      push.current = null;
    };
  }, [go]);

  // The machine
  useEffect(() => {
    let gone = false;
    let again: ReturnType<typeof setTimeout> | undefined;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const noise = (sound.current ??= new Sound());
    const hour = new URLSearchParams(location.search).get('hour');
    const main = root.current!;
    const blocks = [...main.querySelectorAll<HTMLElement>('[data-words]')];
    const seen: string[] = [];
    void Promise.all([import('./stage'), fontsReady().catch(() => {})]).then(([{ startStage }]) => {
      if (gone || !canvas.current) return;
      try {
        stage.current = startStage(
          canvas.current,
          main,
          {
            onFirstFrame: () => {
              main.dataset.soft = String(along(scrollY, tops.current) < 0.5);
              setMode('live');
            },
            onLost: () => {
              stage.current?.dispose();
              stage.current = null;
              setMode('flat');
              if (life < 3) again = setTimeout(() => setLife(life + 1), 400);
            },
            onWords(words, names) {
              blocks.forEach((el, i) => {
                const key = `${words[i].toFixed(2)} ${names[i]}`;
                if (seen[i] === key) return;
                seen[i] = key;
                el.style.setProperty('--on', words[i].toFixed(2));
                el.style.setProperty('--name', String(names[i]));
                el.dataset.on = String(words[i] > 0.6);
              });
            },
            onTag(name, x, y) {
              const el = tag.current;
              if (!el) return;
              el.style.opacity = name ? '1' : '0';
              if (!name) return;
              if (el.textContent !== name) el.textContent = name;
              const half = el.offsetWidth / 2;
              const left = Math.min(innerWidth - half - 8, Math.max(half + 8, x));
              el.style.transform = `translate(${left - half}px, ${y}px)`;
            },
            onPick: go,
            onLook: (good, card) => setLook({ good, card }),
            onTorn(good) {
              if (small.includes(good)) setTimeout(() => setLook({ good, card: 0 }), 550);
              else onward(stopOf(goods[good].id) + 1, 900);
            },
            onCard: (good, card) => setCards((all) => put(all, good, card)),
            onStep: (good, step) => setSteps((all) => put(all, good, step)),
            onEnd: setEnded,
            onSkill(which, index) {
              setCan(which);
              setSkill(index);
            },
          },
          {
            calm,
            sound: noise,
            hour: hour ? Number(hour) : undefined,
            where: () => along(scrollY, tops.current),
          },
        );
        if (wanted.current) stage.current.skill(...wanted.current);
        if (process.env.NODE_ENV !== 'production')
          (window as unknown as { stage: Stage }).stage = stage.current;
      } catch {
        // The graphics chip may only be restarting, so it gets one more try
        setMode('flat');
        if (life === 0) again = setTimeout(() => setLife(1), 1500);
      }
    });
    return () => {
      gone = true;
      clearTimeout(again);
      stage.current?.dispose();
      stage.current = null;
    };
  }, [life, go, onward]);
  useEffect(() => () => sound.current?.dispose(), []);

  // By keyboard
  useEffect(() => {
    const sections = [...root.current!.querySelectorAll<HTMLElement>('[data-stop]')];
    const focus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      const i = sections.findIndex((section) => section.contains(el));
      if (i < 0 || !el.matches(':focus-visible')) return;
      if (Math.abs(along(scrollY, tops.current) - i) > 0.3) onward(i, 1);
    };
    const key = (e: KeyboardEvent) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!way || e.metaKey || e.ctrlKey || e.altKey || box.current?.open) return;
      const kind = stops[Math.round(along(scrollY, tops.current))]?.kind;
      if (kind === 'open') stage.current?.card(way);
      else if (kind === 'sealed') stage.current?.flip();
    };
    const main = root.current!;
    main.addEventListener('focusin', focus);
    addEventListener('keydown', key);
    return () => {
      main.removeEventListener('focusin', focus);
      removeEventListener('keydown', key);
    };
  }, [onward]);

  // A picture on its own, as large as fits
  useEffect(() => {
    const el = box.current!;
    if (look && !el.open) {
      el.showModal();
      el.focus();
    }
    // The page behind it stays where it is
    const still = (e: WheelEvent) => {
      e.stopPropagation();
      if (el.scrollHeight <= el.clientHeight + 1) e.preventDefault();
    };
    el.addEventListener('wheel', still, { passive: false });
    return () => el.removeEventListener('wheel', still);
  }, [look]);

  const act = (what: () => void) => () => {
    sound.current?.wake();
    what();
  };
  const turnCard = (good: number) => {
    if (stage.current) stage.current.card(1);
    else setCards((all) => put(all, good, (all[good] + 1) % goods[good].inside.length));
  };
  const work = (good: number, count: number) => {
    if (stage.current) stage.current.work();
    else setSteps((all) => put(all, good, (all[good] + 1) % count));
  };
  const pickSkill = (which: number, index: number) => {
    setCan(which);
    setSkill(index);
    stage.current?.skill(which, index);
  };
  const chosen = cans[can].skills[skill];
  const shown = look && {
    ...look,
    thing: goods[look.good],
    picture: goods[look.good].inside[look.card],
  };
  const here = keyOf(at);

  return (
    <main ref={root} className={s.page} data-mode={mode} onClick={follow}>
      <canvas key={life} ref={canvas} className={s.canvas} aria-hidden="true" />

      <header className={s.top} data-over={at === stops.length}>
        <a href="#top" className={s.me} data-on={at > 0}>
          Oakar Oo
        </a>
        <nav aria-label="Main">
          <a href="#about">About</a>
          <a href="/resume">Resume</a>
          <a href="#contact">Contact</a>
        </nav>
        <button
          type="button"
          aria-pressed={noisy}
          aria-label="Sound"
          onClick={() => {
            sound.current?.set(!noisy);
            setNoisy(!noisy);
          }}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor" />
            <path
              d={
                noisy
                  ? 'M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12'
                  : 'M17 9.5l5 5M22 9.5l-5 5'
              }
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </header>

      <Stop i={0} art={<div className={s.poster} aria-hidden="true" />}>
        <h1>Oakar Oo</h1>
        <p className={s.lead}>
          Backend developer in Bangkok, looking for an internship from June 2027.
        </p>
        <p className={s.more}>
          Every packet in this machine is something I made, and the cans are what I made it with.
        </p>
        <div className={s.act}>
          <a href={`#${goods[big[0]].id}`} data-main>
            See the projects
          </a>
          <a href="mailto:me@oakar.dev">me@oakar.dev</a>
          <a href="https://github.com/Mykal-Steele">GitHub</a>
        </div>
      </Stop>

      {big.map((i, k) => {
        const good = goods[i];
        const card = good.inside[cards[i]];
        const step = steps[i];
        const count = good.inside.length;
        const stop = 1 + k * 2;
        return [
          <Stop key={good.id} i={stop} art={<Label good={good} />}>
            <h2>{good.name}</h2>
            <p className={s.lead}>{good.what}</p>
            <div className={s.act}>
              <button type="button" data-main onClick={act(() => onward(stop + 1, 1000))}>
                Tear it open
              </button>
              <button type="button" className={s.live} onClick={act(() => stage.current?.flip())}>
                Turn it over
              </button>
            </div>
            <div className={s.unseen}>
              <p>
                Made with {good.stack.join(', ')}.{' '}
                {good.facts.map(([name, value]) => `${name}: ${value}.`).join(' ')}{' '}
                {good.note && `${good.note.head}: ${good.note.text}`}
              </p>
            </div>
          </Stop>,
          <Stop
            key={`${good.id}-open`}
            i={stop + 1}
            art={flat && <FlatCard key={card.alt} card={card} step={step} />}
          >
            <p className={s.name} aria-hidden="true">
              {good.name}
            </p>
            <div aria-live="polite">
              <p className={s.lead}>{card.told?.[step - 1] || card.text}</p>
              <p className={s.unseen}>Picture: {card.alt}</p>
            </div>
            <div className={s.act}>
              {card.steps && (
                <button type="button" data-main onClick={act(() => work(i, card.steps!.length))}>
                  {card.steps[step]}
                </button>
              )}
              {count > 1 && (
                <button
                  type="button"
                  data-main={card.steps ? undefined : ''}
                  onClick={act(() => turnCard(i))}
                >
                  Next picture, {cards[i] + 1} of {count}
                </button>
              )}
              {ended === i && !flat && (
                <button
                  type="button"
                  onClick={act(() => {
                    setEnded(-1);
                    stage.current?.again();
                  })}
                >
                  Play again
                </button>
              )}
              {card.src && (
                <button type="button" onClick={() => setLook({ good: i, card: cards[i] })}>
                  Make it bigger
                </button>
              )}
              {good.id === 'nfc-attendance' && (
                <button type="button" onClick={act(() => sound.current?.checkedIn())}>
                  Hear the beeps
                </button>
              )}
            </div>
            <Links good={good} />
          </Stop>,
        ];
      })}

      <Stop i={SMALL}>
        <h2 className={s.unseen}>Small ones</h2>
        <ul className={s.four}>
          {small.map((i) => {
            const good = goods[i];
            return (
              <li key={good.id} id={good.id}>
                <Label good={good} />
                <h3>{good.name}</h3>
                <p>{good.what}</p>
                <div>
                  <button
                    type="button"
                    aria-label={`Open ${good.name}`}
                    onClick={act(() =>
                      stage.current ? stage.current.rip(i) : setLook({ good: i, card: 0 }),
                    )}
                  >
                    Open it
                  </button>
                  <Links good={good} />
                </div>
              </li>
            );
          })}
        </ul>
      </Stop>

      <Stop i={CANS}>
        <h2 className={s.unseen}>Skills</h2>
        <div className={s.cans}>
          {cans.map((group, k) => (
            <div key={group.id} data-on={k === can}>
              <h3>
                <button type="button" onClick={() => pickSkill(k, 0)}>
                  {group.name}
                </button>
              </h3>
              <ul>
                {group.skills.map((x, i) => (
                  <li key={x.id}>
                    <button
                      type="button"
                      aria-pressed={k === can && i === skill}
                      onClick={act(() => pickSkill(k, i))}
                    >
                      {x.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className={s.about} aria-live="polite">
          <p className={s.name}>{chosen.name}</p>
          <p className={s.lead}>{skillNotes[chosen.id]}</p>
          {chosen.usedIn.length > 0 && (
            <p className={s.links}>
              {chosen.usedIn.map((good) => (
                <a key={good.id} href={`#${good.id}`}>
                  {good.name}
                </a>
              ))}
            </p>
          )}
        </div>
      </Stop>

      <Reading />

      <nav className={s.keys} aria-label="In the machine" data-on={at > 0 && at < stops.length}>
        {keys.map(({ code, name, id }, i) => (
          <a key={id} href={`#${id}`} aria-current={i === here || undefined}>
            <b aria-hidden="true">{code}</b>
            <span>{name}</span>
          </a>
        ))}
      </nav>
      <div ref={tag} className={s.tag} aria-hidden="true" />

      <dialog
        ref={box}
        className={s.dialog}
        tabIndex={-1}
        aria-label={shown ? shown.thing.name : undefined}
        onClose={() => setLook(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        {shown && (
          <>
            {shown.picture && <FlatCard card={shown.picture} step={0} />}
            <div>
              <h2>{shown.thing.name}</h2>
              <p>{shown.picture?.text ?? shown.thing.empty}</p>
              <Links good={shown.thing} />
            </div>
            <button type="button" onClick={() => box.current?.close()}>
              Close
            </button>
          </>
        )}
      </dialog>
    </main>
  );
}
