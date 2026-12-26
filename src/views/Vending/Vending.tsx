'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { goods, cans, stock, goodById, type Can, type Good } from './goods';
import { fontsReady, poster } from './fonts';
import { FlatCard } from './FlatCard';
import { FullList } from './FullList';
import { About, SayHi } from './Notes';
import type { Place, RunningMachine } from './scene';
import { Sound } from './sound';
import s from './vending.module.css';

type View = { held: string | null; list: boolean; place: Place };

const known = (id: string) => id === 'say-hi' || id === 'about' || id === 'list' || !!goodById(id);

// Which can a skill is on, so links to one skill can open the right can
const canOf = (skill: string) => cans.find((can) => can.skills.some((x) => x.id === skill));

function Packet({
  good,
  open,
  index,
  step,
  zoom,
  act,
}: {
  good: Good;
  open: boolean;
  index: number;
  step: number;
  zoom: boolean;
  act: {
    open: () => void;
    turn: () => void;
    down: () => void;
    next: () => void;
    beep: () => void;
    work: () => void;
  };
}) {
  const count = good.inside.length;
  const steps = open ? good.inside[index]?.steps : undefined;
  const off = (is: boolean) => (is ? '' : undefined);
  return (
    <>
      <h2>{good.name}</h2>
      <div className={`${s.words} ${s.stack}`}>
        <p className={s.what} data-off={off(open)}>
          {good.what}
        </p>
        {good.empty && (
          <p className={s.what} data-off={off(!open)}>
            {good.empty}
          </p>
        )}
        {good.inside.map((card, i) => (
          <p key={card.alt} className={s.what} data-off={off(!open || i !== index)}>
            {(i === index && card.told?.[step - 1]) || card.text}
          </p>
        ))}
      </div>
      <div className={s.act}>
        {!open && (
          <>
            <button type="button" data-main onClick={act.open}>
              Tear it open
            </button>
            <button type="button" onClick={act.turn}>
              Turn it over
            </button>
          </>
        )}
        {steps && (
          <button type="button" data-main onClick={act.work}>
            {steps[step]}
          </button>
        )}
        {open && count > 1 && (
          <button type="button" data-main={steps ? undefined : ''} onClick={act.next}>
            {index + 1 < count ? 'Next one' : 'Back to the first'}
          </button>
        )}
        {open && good.id === 'nfc-attendance' && (
          <button type="button" onClick={act.beep}>
            Hear the beeps
          </button>
        )}
        <button type="button" onClick={act.down}>
          Put it down
        </button>
      </div>
      <p className={s.links} hidden={!open}>
        {good.links.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </p>
      <div className={s.unseen}>
        {open && !zoom && good.inside[index] && <p>Picture: {good.inside[index].alt}</p>}
        <p>
          Made with {good.stack.join(', ')}.{' '}
          {good.facts.map(([name, value]) => `${name}: ${value}.`).join(' ')}{' '}
          {good.note && `${good.note.head}: ${good.note.text}`}
        </p>
      </div>
    </>
  );
}

function CanWords({
  can,
  index,
  pick,
  down,
  show,
}: {
  can: Can;
  index: number;
  pick: (i: number) => void;
  down: () => void;
  show: (id: string) => void;
}) {
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [index]);
  return (
    <>
      <h2 className={s.canName}>{can.name}</h2>
      <div className={s.words}>
        <div className={s.skills}>
          {can.skills.map((skill, i) => (
            <button key={skill.id} type="button" aria-pressed={i === index} onClick={() => pick(i)}>
              {skill.name}
            </button>
          ))}
        </div>
        {can.skills.map((skill, i) => {
          const [start, ...rest] = skill.story.split('\n\n');
          const here = i === index;
          return (
            <div key={skill.id} hidden={!here}>
              <p className={s.what}>{start}</p>
              <div hidden={!all}>
                {rest.map((part) => (
                  <p key={part}>{part}</p>
                ))}
                {skill.usedIn.length > 0 && (
                  <p className={s.used}>
                    It&apos;s in{' '}
                    {skill.usedIn.map((good) => (
                      <button key={good.id} type="button" onClick={() => show(good.id)}>
                        {good.name}
                      </button>
                    ))}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className={s.act}>
        {!all && (
          <button type="button" data-main onClick={() => setAll(true)}>
            Read the rest
          </button>
        )}
        <button type="button" onClick={down}>
          Put it down
        </button>
      </div>
    </>
  );
}

export default function Vending() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const machine = useRef<RunningMachine | null>(null);
  const sound = useRef<Sound | null>(null);
  const tag = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLElement>(null);
  const byKey = useRef(false);
  const cameFrom = useRef<string | null>(null);
  const [view, setView] = useState<View>({ held: null, list: false, place: 'street' });
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [skill, setSkill] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [noisy, setNoisy] = useState(true);
  const [seen, setSeen] = useState<string[]>([]);
  const [drawn, setDrawn] = useState(false);
  const [flat, setFlat] = useState(false);
  // Goes up when the graphics card drops the picture, and a new machine is built
  const [life, setLife] = useState(0);

  const { held, list, place } = view;

  // Each thing has its own address, so Back puts it down again
  const visit = useCallback((id: string | null) => {
    const now = location.hash.slice(1);
    if ((id ?? '') === now) return;
    const url = id ? `#${id}` : location.pathname + location.search;
    if (id && now) history.replaceState(history.state, '', url);
    else if (id) history.pushState({ ...history.state, machine: true }, '', url);
    else if (history.state?.machine) history.back();
    else history.replaceState(history.state, '', url);
  }, []);

  const follow = useCallback(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    const m = machine.current;
    const can = canOf(id);
    if (!id || (!known(id) && !can)) {
      setView((v) => ({ ...v, list: false }));
      m?.stand();
      m?.putDown();
      if (!m) setView({ held: null, list: false, place: 'street' });
      return;
    }
    const thing = can?.id ?? id;
    setView((v) => ({ ...v, list: id === 'list' }));
    if (id === 'list') {
      m?.stand();
      m?.putDown();
      return;
    }
    if (id === 'about') {
      if (m) m.sitDown();
      else setView({ held: null, list: false, place: 'stool' });
      return;
    }
    m?.stand();
    if (m) {
      m.show(thing);
      if (can) m.skill(can.skills.findIndex((x) => x.id === id));
    } else {
      setOpen(false);
      setIndex(0);
      setStep(0);
      setView({ held: thing, list: false, place: 'street' });
    }
  }, []);

  const goTo = useCallback(
    (id: string | null) => {
      visit(id);
      // Going back in history puts things down by itself, once the address has changed
      if (location.hash.slice(1) === (id ?? '')) follow();
    },
    [follow, visit],
  );

  useEffect(() => {
    let gone = false;
    let again: ReturnType<typeof setTimeout> | undefined;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    sound.current ??= new Sound();
    const hour = new URLSearchParams(location.search).get('hour');
    // Building the machine keeps the browser busy, so the still picture has to be up first
    const picture = new Image();
    picture.src = poster(innerWidth < 760);
    const painted = Promise.race([picture.decode(), new Promise((r) => setTimeout(r, 2500))])
      .catch(() => {})
      .then(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30))));
    void Promise.all([import('./scene'), fontsReady().catch(() => {}), painted]).then(
      ([{ startMachine }]) => {
        if (gone || !canvas.current || !sound.current) return;
        try {
          machine.current = startMachine(
            canvas.current,
            {
              onHold: (id) => {
                setOpen(false);
                setZoom(false);
                setIndex(0);
                setStep(0);
                setSkill(0);
                setView((v) => ({ ...v, held: id, list: id ? false : v.list }));
                if (id) visit(id);
                else if (
                  known(location.hash.slice(1)) &&
                  !['list', 'about'].includes(location.hash.slice(1))
                )
                  visit(null);
              },
              onOpen: (is) => {
                setOpen(is);
                const id = location.hash.slice(1);
                setSeen((all) => (all.includes(id) ? all : [...all, id]));
              },
              onCard: (i) => {
                setIndex(i);
                setStep(0);
              },
              onStep: setStep,
              onSkill: setSkill,
              onZoom: setZoom,
              onDrop: setDropping,
              onPlace: (now) => {
                setView((v) => ({ ...v, place: now }));
                if (now === 'stool') visit('about');
                else if (location.hash === '#about') visit(null);
              },
              onDisplay: () => goTo('list'),
              onTag: (name, x, y) => {
                const el = tag.current;
                if (!el) return;
                el.style.opacity = name ? '1' : '0';
                if (!name) return;
                if (el.textContent !== name) el.textContent = name;
                const half = el.offsetWidth / 2;
                const left = Math.min(innerWidth - half - 8, Math.max(half + 8, x));
                el.style.transform = `translate(${left - half}px, ${y - 34}px)`;
              },
              onFirstFrame: () => setDrawn(true),
              onLost: () => {
                machine.current?.dispose();
                machine.current = null;
                setDrawn(false);
                if (life < 3) setTimeout(() => setLife(life + 1), 400);
                else setFlat(true);
              },
            },
            { calm, sound: sound.current, hour: hour ? Number(hour) : undefined },
          );
          if (process.env.NODE_ENV !== 'production')
            (window as unknown as { machine: RunningMachine }).machine = machine.current;
        } catch {
          // The graphics card may only be restarting, so try once more. After that there's no
          // 3D here, and the picture and the list still sell everything.
          if (life === 0) again = setTimeout(() => setLife(1), 1500);
          else setFlat(true);
        }
        follow();
      },
    );
    addEventListener('popstate', follow);
    return () => {
      gone = true;
      clearTimeout(again);
      removeEventListener('popstate', follow);
      machine.current?.dispose();
      machine.current = null;
    };
  }, [life, follow, goTo, visit]);

  useEffect(() => () => sound.current?.dispose(), []);

  useEffect(() => {
    machine.current?.pause(list);
  }, [list]);

  // By keyboard, the focus goes into what you just picked up and back to where it was
  useEffect(() => {
    if (!byKey.current) return;
    if (held || place === 'stool')
      hand.current?.querySelector<HTMLElement>('section:not([hidden]) button')?.focus();
    else if (cameFrom.current)
      document.querySelector<HTMLElement>(`[data-thing="${cameFrom.current}"]`)?.focus();
    if (held) cameFrom.current = held;
  }, [held, place, open]);

  useEffect(() => {
    if (hand.current) hand.current.scrollTop = 0;
  }, [held, index, skill, open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      byKey.current = true;
      sound.current?.wake();
      const m = machine.current;
      if (e.key === 'Escape') {
        if (zoom) m?.zoom(false);
        else if (!held && m?.jammed) m.shove();
        else goTo(null);
        return;
      }
      if (list) return;
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (held) {
        if (!way) return;
        if (open) m?.card(way);
        else m?.turn(way);
        return;
      }
      if (place === 'stool') return;
      if (e.key.length === 1 && m?.press(e.key.toUpperCase())) return;
      const move = way ?? { ArrowUp: -4, ArrowDown: 4 }[e.key];
      if (move) {
        e.preventDefault();
        const all = [...document.querySelectorAll<HTMLElement>('[data-thing]')];
        const at = all.indexOf(document.activeElement as HTMLElement);
        all[at < 0 ? 0 : Math.min(all.length - 1, Math.max(0, at + move))].focus();
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && m?.nudge()) e.preventDefault();
      else if (e.key === ' ' && document.activeElement === document.body) m?.shove();
    };
    const onPoint = () => {
      byKey.current = false;
    };
    addEventListener('keydown', onKey);
    addEventListener('pointerdown', onPoint);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('pointerdown', onPoint);
    };
  }, [goTo, held, list, open, place, zoom]);

  const buy = (id: string, code: string) => {
    if (machine.current) machine.current.order(code);
    else goTo(id);
  };

  const flatOpen = flat && held !== null;
  const act = {
    open: () => (machine.current ? machine.current.open() : setOpen(true)),
    turn: () => machine.current?.turn(),
    down: () => (machine.current ? machine.current.putDown() : goTo(null)),
    next: () => {
      const good = goods.find((g) => g.id === held);
      if (machine.current) machine.current.card(1);
      else if (good) {
        setIndex((i) => (i + 1) % good.inside.length);
        setStep(0);
      }
    },
    work: () => {
      const steps = goods.find((g) => g.id === held)?.inside[index]?.steps;
      if (machine.current) machine.current.work();
      else if (steps) setStep((n) => (n + 1) % steps.length);
    },
    beep: () => {
      sound.current?.wake();
      sound.current?.checkedIn();
    },
  };
  const flatCard = flatOpen && open ? goods.find((g) => g.id === held)?.inside[index] : null;

  return (
    <div
      className={s.page}
      data-held={held ? '' : undefined}
      data-zoom={zoom ? '' : undefined}
      data-flat={flat ? '' : undefined}
      data-list={list ? '' : undefined}
      data-drop={dropping ? '' : undefined}
      data-place={place}
    >
      <h1 className={s.unseen}>Oakar Oo, backend developer in Bangkok</h1>
      <div
        className={s.poster}
        data-gone={drawn ? '' : undefined}
        aria-hidden="true"
        onClick={() => flat && goTo(held ? null : 'list')}
      />
      <canvas
        key={life}
        ref={canvas}
        className={s.canvas}
        data-on={drawn ? '' : undefined}
        aria-hidden="true"
      />

      <nav className={s.top} aria-label="Main">
        <button type="button" aria-expanded={list} onClick={() => goTo(list ? null : 'list')}>
          {list ? 'Close' : 'Full list'}
        </button>
        <button
          type="button"
          aria-current={place === 'stool' || undefined}
          onClick={() => goTo(place === 'stool' ? null : 'about')}
        >
          About me
        </button>
        <a href="/resume">Resume</a>
        <button type="button" onClick={() => goTo('say-hi')}>
          Say hi
        </button>
      </nav>

      <nav className={s.unseen} aria-label="In the machine">
        {stock.map((thing) => (
          <button
            key={thing.id}
            type="button"
            data-thing={thing.id}
            tabIndex={held || list || place === 'stool' ? -1 : 0}
            onClick={() => buy(thing.id, thing.code)}
            onFocus={() => byKey.current && machine.current?.point(thing.code)}
            onBlur={() => machine.current?.point(null)}
          >
            {`${thing.code}, ${thing.name}`}
          </button>
        ))}
      </nav>

      <div ref={tag} className={s.tag} aria-hidden="true" />
      <p className={s.under}>
        Backend developer, Bangkok
        <br />
        Internship from June 2027
      </p>

      {flatCard && <FlatCard key={flatCard.alt} card={flatCard} step={step} />}

      <main ref={hand} className={s.hand} data-on={held || place === 'stool' ? '' : undefined}>
        {goods.map((good) => (
          <section key={good.id} hidden={held !== good.id} aria-label={good.name}>
            <Packet
              good={good}
              open={open && held === good.id}
              index={index}
              step={step}
              zoom={zoom}
              act={act}
            />
          </section>
        ))}
        {cans.map((can) => (
          <section key={can.id} hidden={held !== can.id} aria-label={can.name}>
            <CanWords
              can={can}
              index={held === can.id ? skill : 0}
              pick={(i) => (machine.current ? machine.current.skill(i) : setSkill(i))}
              down={act.down}
              show={goTo}
            />
          </section>
        ))}
        <section hidden={held !== 'say-hi'} aria-label="Say hi">
          <SayHi down={act.down} />
        </section>
        <section hidden={held !== null || place !== 'stool'} aria-label="About me">
          <About up={() => goTo(null)} />
        </section>
      </main>

      {zoom && (
        <button type="button" className={s.smaller} onClick={() => machine.current?.zoom(false)}>
          Back to the words
        </button>
      )}

      <FullList shown={list} seen={seen} show={goTo} />

      <button
        type="button"
        className={s.sound}
        aria-pressed={noisy}
        onClick={() => {
          sound.current?.set(!noisy);
          setNoisy(!noisy);
        }}
      >
        {noisy ? 'Sound on' : 'Sound off'}
      </button>
    </div>
  );
}
