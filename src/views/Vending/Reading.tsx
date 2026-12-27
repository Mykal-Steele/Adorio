import { certificates, community, jobs, smaller, type Fact } from '../facts/facts';
import { goods } from './goods';
import s from './vending.module.css';

const outside = (href: string) =>
  href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {};

function Rows({ rows }: { rows: Fact[] }) {
  return (
    <ul className={s.rows}>
      {rows.map(({ name, text, when, href, goes }) => (
        <li key={name}>
          <h3>{name}</h3>
          {when && <span>{when}</span>}
          <p>{text}</p>
          {href && (
            <a href={href} aria-label={`${goes}, ${name}`} {...outside(href)}>
              {goes}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

// What's under the machine, to read at your own pace
export function Reading() {
  const rest = smaller.filter(({ name }) => !goods.some((good) => good.name === name));
  return (
    <div className={s.read} data-read>
      <section id="about">
        <h2>About me</h2>
        <div className={s.about}>
          <p>
            I&apos;m a third-year Computer Science student at KMUTT in Bangkok, and a software
            engineer intern at Issa Compass. I like backend work: APIs, databases, and the servers
            they run on.
          </p>
          <p>
            I got into programming at 15 through online HTML classes and Scratch, then spent a few
            years on games and small Python bots. At uni, projects kept putting me on the backend,
            and deploying my own stuff got me hooked on how it all runs.
          </p>
          <p>
            When I&apos;m not doing this I&apos;m learning Korean, working out, or playing chess at
            around 1100.
          </p>
        </div>
      </section>
      <section id="work">
        <h2>Work and studies</h2>
        <Rows rows={jobs} />
      </section>
      <section id="more">
        <h2>More projects</h2>
        <Rows rows={rest} />
      </section>
      <section id="certificates">
        <h2>Certificates</h2>
        <Rows rows={certificates} />
      </section>
      <section id="communities">
        <h2>Communities</h2>
        <Rows rows={community} />
      </section>
      <section id="contact" className={s.contact}>
        <h2>I&apos;m looking for an internship from June 2027</h2>
        <p>Backend, infra or DevOps, in Bangkok or remote. Email is the best way to reach me.</p>
        <a className={s.mail} href="mailto:me@oakar.dev">
          me@oakar.dev
        </a>
        <p className={s.links}>
          <a href="/resume">Resume</a>
          <a href="https://github.com/Mykal-Steele">GitHub</a>
          <a href="https://www.linkedin.com/in/oakaroo">LinkedIn</a>
          <a href="https://concepts.oakar.dev">Other versions (v2.1)</a>
        </p>
      </section>
    </div>
  );
}
