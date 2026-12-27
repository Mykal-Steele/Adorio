'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { jobs, labels, photos, profiles, skills, smalls, works, type Work } from './content';
import { fontsReady } from './fonts';
import { horse } from './pen';
import { Play } from './play';
import s from './guess.module.css';

const mail = 'me@oakar.dev';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fromAddress = () => works.find((w) => w.id === location.hash.slice(1))?.id ?? null;

// Each letter is its own piece, because the knight's weight pushes them down
function Letters({ children: text }: { children: string }) {
  return (
    <>
      <span className={s.said}>{text}</span>
      <span aria-hidden="true" className={s.letters} data-letters="">
        {[...text].map((letter, i) =>
          letter === ' ' ? (
            <span key={i}> </span>
          ) : (
            <span key={i} data-letter="" className={s.letter}>
              {letter}
            </span>
          ),
        )}
        <i data-line="" className={s.line} />
      </span>
    </>
  );
}

export default function Guess() {
  const root = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const knight = useRef<HTMLDivElement>(null);
  const body = useRef<SVGGElement>(null);
  const pupil = useRef<SVGCircleElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const play = useRef<Play | null>(null);
  const scrolled = useRef(0);
  const [open, setOpen] = useState<string | null>(null);
  const [score, setScore] = useState({ his: 0, all: 0 });
  const [hint, setHint] = useState('');
  const [label, setLabel] = useState(labels[works[0].board]);
  const beaten = score.all > 3 && score.his * 2 < score.all;

  // The words you didn't press leave the board, up from above it and down from below, so nothing
  // crosses the one you did press on its way up to become the title
  const enter = useCallback((id: string) => {
    const page = root.current;
    if (!page) return;
    const word = page.querySelector<HTMLElement>(`[data-word="${id}"] [data-letters]`);
    const from = word?.offsetParent ? word.getBoundingClientRect() : null;
    if (!calm())
      for (const row of page.querySelectorAll<HTMLElement>('[data-row]')) {
        const r = row.getBoundingClientRect();
        if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
        const copy = row.cloneNode(true) as HTMLElement;
        // Only something to look at, so the knight and the board mustn't take it for the real one
        for (const el of [copy, ...copy.querySelectorAll('*')])
          for (const name of ['data-guess', 'data-part', 'data-board']) el.removeAttribute(name);
        copy.querySelector(`[data-word="${id}"]`)?.setAttribute('style', 'visibility:hidden');
        copy.style.setProperty('margin', '0', 'important');
        // It keeps its looks only inside the same kind of list
        let around = copy;
        for (let up = row.parentElement; up && up !== board.current; up = up.parentElement) {
          const shell = up.cloneNode(false) as HTMLElement;
          shell.removeAttribute('id');
          shell.style.setProperty('margin', '0', 'important');
          shell.style.setProperty('padding', '0', 'important');
          shell.append(around);
          around = shell;
        }
        const falling = document.createElement('div');
        falling.className = s.falling;
        falling.setAttribute('aria-hidden', 'true');
        Object.assign(falling.style, {
          left: `${r.left}px`,
          top: `${r.top}px`,
          width: `${r.width}px`,
        });
        falling.append(around);
        page.append(falling);
        const turn = (Math.random() - 0.5) * 30;
        const above = from !== null && r.top < from.top - 8;
        const wait = from && !above ? Math.abs(r.top - from.top) * 0.12 : 0;
        const way = above ? -(r.bottom + 120) : innerHeight - r.top + 120;
        falling
          .animate(
            [{ transform: 'none' }, { transform: `translateY(${way}px) rotate(${turn}deg)` }],
            {
              duration: above ? 260 : 430,
              delay: wait,
              easing: 'cubic-bezier(.5,0,.9,.5)',
              fill: 'both',
            },
          )
          .finished.finally(() => falling.remove());
      }
    flushSync(() => setOpen(id));
    // The second press of a double click would select what's here now
    page.style.userSelect = 'none';
    setTimeout(() => (page.style.userSelect = ''), 500);
    window.scrollTo({ top: 0, behavior: 'instant' });
    play.current?.changed();
    const story = page.querySelector<HTMLElement>(`#${id}`);
    const title = story?.querySelector<HTMLElement>('h2');
    // The new words wait until the old ones are gone
    if (story && !calm())
      for (const part of story.children)
        if (part !== title)
          part.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], 620);
    title?.focus({ preventScroll: true });
    if (title && from && !calm()) {
      const to = title.getBoundingClientRect();
      const size = from.height / to.height;
      title.animate(
        [
          {
            transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${size})`,
          },
          { transform: 'none' },
        ],
        {
          duration: 440,
          delay: 130,
          fill: 'backwards',
          easing: 'cubic-bezier(.3,1.25,.5,1)',
        },
      );
    }
  }, []);

  const leave = useCallback((id: string | null) => {
    flushSync(() => setOpen(null));
    window.scrollTo({ top: scrolled.current, behavior: 'instant' });
    play.current?.changed();
    const page = root.current;
    if (!page) return;
    if (id)
      page
        .querySelector<HTMLElement>(`[data-word="${id}"]`)
        ?.focus({ preventScroll: scrolled.current > 0 });
    if (!calm())
      page.querySelectorAll<HTMLElement>('[data-row]').forEach((row, i) => {
        const r = row.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        row.animate([{ transform: 'translateY(-46px)', opacity: 0 }, { transform: 'none' }], {
          duration: 340,
          delay: i * 26,
          easing: 'cubic-bezier(.3,1.4,.5,1)',
          fill: 'backwards',
        });
      });
  }, []);

  const go = useCallback(
    (e: MouseEvent, id: string) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      if (!open) scrolled.current = window.scrollY;
      // How many steps back the board is
      const deep = open ? (history.state?.guess ?? 0) : 0;
      history.pushState({ ...history.state, guess: open && !deep ? 0 : deep + 1 }, '', `#${id}`);
      enter(id);
    },
    [enter, open],
  );

  const back = useCallback(() => {
    if (history.state?.guess) history.go(-history.state.guess);
    else {
      // Came in on a direct link, so there's nothing to go back to
      history.replaceState({ ...history.state }, '', location.pathname);
      leave(open);
    }
  }, [leave, open]);

  useEffect(() => {
    const parts = [root, knight, body, pupil, canvas, card].map((ref) => ref.current);
    if (parts.some((part) => !part)) return;
    const game = new Play({
      root: root.current!,
      knight: knight.current!,
      body: body.current!,
      pupil: pupil.current!,
      canvas: canvas.current!,
      card: card.current!,
    });
    play.current = game;
    game.onScore = (his, all) => setScore({ his, all });
    game.onHint = setHint;
    game.onShow = (name) => setLabel(labels[name] ?? ['', '']);
    let gone = false;
    void fontsReady()
      .catch(() => {})
      .then(() => {
        if (gone) return;
        const id = fromAddress();
        if (id) enter(id);
        game.start();
      });
    // The other photos wait until the first one is there
    const later = setTimeout(() => game.load(Object.keys(photos)), 2500);
    return () => {
      gone = true;
      clearTimeout(later);
      game.end();
    };
  }, [enter]);

  // So the browser's own history can tell them apart
  const first = useRef('');
  useEffect(() => {
    first.current ||= document.title;
    const work = works.find((w) => w.id === open);
    document.title = work ? `${work.word}, by Oakar Oo` : first.current;
  }, [open]);

  useEffect(() => {
    const moved = () => {
      const id = fromAddress();
      if (id === open) return;
      if (id) enter(id);
      else leave(open);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) back();
    };
    window.addEventListener('popstate', moved);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('popstate', moved);
      window.removeEventListener('keydown', key);
    };
  }, [open, enter, leave, back]);

  return (
    <div className={s.page} ref={root}>
      <noscript>
        <style>{'article[hidden]{display:block!important}'}</style>
      </noscript>
      <main className={s.main}>
        <div className={s.left}>
          <div hidden={open !== null} ref={board}>
            <header className={s.intro} data-row="">
              <h1>I’m Oakar&nbsp;Oo. I&nbsp;build&nbsp;backends.</h1>
              <p>
                Third-year Computer Science at KMUTT in Bangkok, and a software engineer intern at
                Issa&nbsp;Compass. I’m looking for my next internship from June&nbsp;2027.
              </p>
              <p className={s.quick}>
                <a href="/resume">Resume</a>
                <a href={`mailto:${mail}`}>Email</a>
              </p>
              <p className={s.tap}>
                I built a chess engine that guesses your next move. The knight does the same: he
                stands on the name he thinks you’ll tap.
              </p>
            </header>
            <ul className={s.words}>
              {works.map((work) => (
                <li key={work.id} data-row="">
                  <a
                    href={`#${work.id}`}
                    data-guess={work.id}
                    data-word={work.id}
                    data-board={work.board}
                    onClick={(e) => go(e, work.id)}
                  >
                    <Letters>{work.word}</Letters>
                    <span className={s.caption}>
                      {work.caption}
                      <small>{work.tools}</small>
                    </span>
                  </a>
                </li>
              ))}
            </ul>

            <section className={s.jobs} id="work">
              <h2>Where I’ve worked and studied</h2>
              <ul>
                {jobs.map((job) => (
                  <li key={job.what} data-row="" data-part={job.board}>
                    <span>{job.when}</span>
                    <h3>{job.what}</h3>
                    <p>{job.did}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className={s.smalls}>
              <h2>Smaller things</h2>
              <ul>
                {smalls.map((small) => (
                  <li key={small.id} data-row="">
                    <a
                      href={small.href}
                      data-guess={small.id}
                      data-board={small.id}
                      {...outside(small.href)}
                    >
                      <Letters>{small.word}</Letters>
                      <span className={s.caption}>
                        {small.caption} <b>{small.goes}</b>
                        <small>{small.tools}</small>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section className={s.skills} id="skills">
              <h2>What I work with</h2>
              <p>Pick one, and the board says what I’ve done with it.</p>
              {skills.map(({ title, list }) => (
                <div key={title} data-row="">
                  <h3>{title}</h3>
                  <ul>
                    {list.map((skill) => (
                      <li key={skill.id}>
                        <button
                          type="button"
                          data-guess={skill.id}
                          data-board="blank"
                          data-text={skill.story}
                          aria-describedby="skill-story"
                        >
                          {skill.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>

            <section className={s.hi} id="contact">
              <h2>
                {score.all > 3
                  ? `You made ${score.all} moves. The knight saw ${score.his || 'none'} of them coming.`
                  : 'I’m looking for an internship from June 2027.'}
              </h2>
              <p>
                {beaten ? 'So he gives up. ' : ''}
                {score.all > 3
                  ? 'Write me about an internship from June 2027 in backend, infra or DevOps, or tell me how you beat him.'
                  : 'In backend, infra or DevOps. Write me, or tell me how to beat the knight.'}
              </p>
              <a
                className={s.mail}
                href={`mailto:${mail}`}
                data-guess="mail"
                data-likely=""
                data-board="hi"
                data-row=""
              >
                <Letters>{mail}</Letters>
              </a>
              <ul>
                {[{ id: 'resume-end', label: 'Resume', href: '/resume' }, ...profiles].map((p) => (
                  <li key={p.id}>
                    <a href={p.href} data-guess={p.id} {...outside(p.href)}>
                      {p.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {works.map((work, i) => (
            <Story
              key={work.id}
              work={work}
              next={works[(i + 1) % works.length]}
              hidden={open !== work.id}
              go={go}
              back={back}
            />
          ))}
        </div>

        <aside className={s.side} aria-label="The board">
          <div className={s.board}>
            <canvas
              ref={canvas}
              role="img"
              aria-label={hint || label[0] || 'The board'}
              tabIndex={hint ? 0 : -1}
            />
            <div className={s.card} ref={card} id="skill-story" data-on="no">
              <b />
              <p />
            </div>
            <p className={s.label} aria-hidden="true">
              <b>{label[0]}</b> {label[1]}
            </p>
            <div className={s.bar}>
              <p className={s.hint}>
                {hint}
                <span>{hint ? '' : open ? label[1] : count(score, 'taps')}</span>
              </p>
              <a href={`mailto:${mail}`}>Email</a>
            </div>
          </div>
          <div className={s.under}>
            <p>
              {score.all ? count(score, 'moves') : 'The knight guesses where you’re going.'}
              <small>I built a chess engine that does that with moves.</small>
            </p>
            <nav aria-label="Quick links">
              <a href="/resume" data-guess="resume" data-shy="">
                Resume
              </a>
              <a href={`mailto:${mail}`} data-guess="email" data-shy="">
                Email
              </a>
            </nav>
          </div>
        </aside>
      </main>

      <div className={s.air} aria-hidden="true">
        <div className={s.knight} ref={knight} data-eye="open">
          <svg viewBox="-50 -100 100 104" width="74" height="77">
            <g ref={body}>
              <path className={s.body} d={horse} />
              <path className={s.mane} d="M-9 -80 C-20 -74 -26 -62 -26 -48 M-22 -8 H22" />
              <g className={s.eye}>
                <circle cx="13" cy="-68" r="7.5" />
                <circle ref={pupil} cx="13" cy="-68" r="3.9" />
              </g>
              <path className={s.lid} d="M6 -68 Q13 -64 20 -68" />
              <path className={s.brow} d="M3 -80 L22 -72" />
              <circle className={s.nose} cx="36" cy="-49" r="1.9" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}

const count = ({ his, all }: { his: number; all: number }, what: string) => {
  if (!all) return 'The knight guesses what you’ll tap.';
  if (all === 1) return his ? 'He saw that coming.' : 'He didn’t see that coming.';
  return `He saw ${his || 'none'} of your ${all} ${what} coming.`;
};

const outside = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};

function Story({
  work,
  next,
  hidden,
  go,
  back,
}: {
  work: Work;
  next: Work;
  hidden: boolean;
  go: (e: MouseEvent, id: string) => void;
  back: () => void;
}) {
  return (
    <article id={work.id} className={s.story} hidden={hidden}>
      <button type="button" className={s.back} onClick={back} data-guess="back" data-shy="">
        Back to the board
      </button>
      <h2 tabIndex={-1}>{work.word}</h2>
      {work.story.map((part, i) => (
        <div key={i} className={s.part} data-part={part.board}>
          <p>{part.text}</p>
          {photos[part.board] && <span className={s.said}>Photo: {photos[part.board].alt}</span>}
        </div>
      ))}
      <p className={s.tools}>Built with {work.tools}.</p>
      <ul className={s.links}>
        {work.links.map((link) => (
          <li key={link.href}>
            <a href={link.href} data-guess={link.href} {...outside(link.href)}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>
      <p className={s.then}>Next</p>
      <a
        className={s.next}
        href={`#${next.id}`}
        data-guess={`next-${next.id}`}
        data-likely=""
        data-board={next.board}
        onClick={(e) => go(e, next.id)}
      >
        <Letters>{next.word}</Letters>
      </a>
    </article>
  );
}
