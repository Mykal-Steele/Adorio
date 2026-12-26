import { useEffect, useRef } from 'react';
import { portfolioData } from '@/views/Portfolio/data/portfolio';
import { cans, goods, small } from './goods';
import s from './vending.module.css';

// One line each, for reading down the list
const short: Record<string, string> = {
  adorio: 'Start here. My own platform, and the spare that ran it all',
  chronochunk: 'A Discord bot that answers from our lectures',
  'nfc-attendance': 'Tap a card to check in, 2nd place at a hackathon',
  cognimax: 'A chess engine that guesses what you will play next',
  'smartcity-financial': 'Wallets and real PromptPay for a class of 50',
  'coding-challenges': 'Practice problems that check your code',
  'create-adorex': 'One command, one backend',
  uniloom: 'A work tracker for people and coding agents',
  social: 'A feed for me and my classmates',
  hosting: 'Drop a file, get a link',
  cozytalk: 'Our first mobile app',
  mistbound: 'A game I never finished',
};

export function FullList({
  shown,
  seen,
  show,
}: {
  shown: boolean;
  seen: string[];
  show: (id: string) => void;
}) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (shown) box.current?.focus({ preventScroll: true });
  }, [shown]);

  const pick = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    show(id);
  };

  return (
    <article
      ref={box}
      className={s.list}
      data-on={shown ? '' : undefined}
      inert={!shown}
      tabIndex={-1}
      aria-label="Full list"
    >
      <div className={s.listInside}>
        <section className={s.shelf}>
          <h2>In the machine</h2>
          <ul>
            {goods.map((good) => (
              <li key={good.id}>
                <a href={`#${good.id}`} onClick={pick(good.id)}>
                  <span>{good.code}</span>
                  <strong>{good.name}</strong>
                  <em>{seen.includes(good.id) ? 'Opened' : short[good.id]}</em>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.shelf}>
          <h2>In the cans</h2>
          {cans.map((can) => (
            <div key={can.id} className={s.canRow}>
              <h3>
                <span>{can.code}</span> {can.name}
              </h3>
              <p>
                {can.skills.map((skill) => (
                  <a key={skill.id} href={`#${skill.id}`} onClick={pick(skill.id)}>
                    {skill.name}
                  </a>
                ))}
              </p>
            </div>
          ))}
          <h2>Too small for a packet</h2>
          <ul className={s.plain}>
            {small.map((thing) => (
              <li key={thing.name}>
                <a href={thing.href}>{thing.name}</a> {thing.detail}
              </li>
            ))}
          </ul>
        </section>

        <section className={s.shelf}>
          <h2>Where I&apos;ve worked</h2>
          <ul className={s.plain}>
            {portfolioData.experience.map((job) => (
              <li key={job.role + job.org}>
                <strong>{job.role}</strong> {job.org}, {job.period}
              </li>
            ))}
          </ul>
          <h2>Certificates</h2>
          <ul className={s.plain}>
            {portfolioData.certificates.map((paper) => (
              <li key={paper.id}>
                {paper.verifyUrl ? <a href={paper.verifyUrl}>{paper.name}</a> : paper.name}{' '}
                {paper.issuer}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </article>
  );
}
