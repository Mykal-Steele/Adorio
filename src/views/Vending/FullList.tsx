import { useEffect, useRef } from 'react';
import { certificates, community, jobs, projects, smaller, type Fact } from '../facts/facts';
import { cans, goods } from './goods';
import s from './vending.module.css';

const codeOf = (id: string) => goods.find((good) => good.id === id)?.code;

type Pick = (id: string) => (e: React.MouseEvent) => void;

// Some of the smaller projects have a packet too, the rest have a page of their own
function Rows({ rows, pick }: { rows: Fact[]; pick?: Pick }) {
  return (
    <ul className={s.plain}>
      {rows.map(({ name, text, when, href, goes }) => {
        const good = pick && goods.find((g) => g.name === name);
        const to = good ? `#${good.id}` : href;
        return (
          <li key={name}>
            <h3>
              {to ? (
                <a href={to} onClick={good && pick(good.id)}>
                  {name}
                </a>
              ) : (
                name
              )}
            </h3>
            {when && <span>{when}</span>}
            <p>
              {text} {href && !good && <span>{goes}</span>}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function FullList({ shown, show }: { shown: boolean; show: (id: string) => void }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (shown) box.current?.focus({ preventScroll: true });
  }, [shown]);

  const pick: Pick = (id) => (e) => {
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
          <h2>Projects</h2>
          <ul className={s.coded}>
            {projects.map(({ id, name, text }) => (
              <li key={id}>
                <a href={`#${id}`} onClick={pick(id)}>
                  <span>{codeOf(id)}</span>
                  <strong>{name}</strong>
                  <em>{text}</em>
                </a>
              </li>
            ))}
          </ul>
          <h2>Smaller projects</h2>
          <Rows rows={smaller} pick={pick} />
        </section>

        <section className={s.shelf}>
          <h2>Where I&apos;ve worked and studied</h2>
          <Rows rows={jobs} />
          <h2>Communities</h2>
          <Rows rows={community} />
        </section>

        <section className={s.shelf}>
          <h2>Certificates</h2>
          <Rows rows={certificates} />
          <h2>Skills</h2>
          {cans.map((can) => (
            <div key={can.id} className={s.canRow}>
              <h3>{can.name}</h3>
              <p>
                {can.skills.map((skill) => (
                  <a key={skill.id} href={`#${skill.id}`} onClick={pick(skill.id)}>
                    {skill.name}
                  </a>
                ))}
              </p>
            </div>
          ))}
        </section>
      </div>
    </article>
  );
}
