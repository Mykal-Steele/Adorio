import s from './vending.module.css';

export function About({ up }: { up: () => void }) {
  return (
    <>
      <h2>Hi, I&apos;m Oakar</h2>
      <div className={s.words}>
        <p className={s.what}>
          I&apos;m a third-year Computer Science student at KMUTT in Bangkok, and a software
          engineer intern at Issa Compass. I like backend work: APIs, databases, and the servers
          they run on.
        </p>
        <p>
          I got into programming at 15 through online HTML classes and Scratch, then spent a few
          years on games and small Python bots. At uni, projects kept putting me on the backend, and
          deploying my own stuff got me hooked on how it all runs.
        </p>
        <p>
          I&apos;m looking for my next internship from June 2027, in backend, infra or DevOps. I
          don&apos;t mind any country if I can work remote.
        </p>
        <p>
          When I&apos;m not doing this I&apos;m learning Korean, working out, or playing chess at
          around 1100.
        </p>
      </div>
      <div className={s.act}>
        <button type="button" onClick={up}>
          Back
        </button>
      </div>
    </>
  );
}

export function Contact({ down }: { down: () => void }) {
  return (
    <>
      <h2>Contact</h2>
      <div className={s.words}>
        <p className={s.what}>
          I&apos;m looking for a software engineering internship from June 2027.
        </p>
        <p>Email is the best way to reach me.</p>
        <p className={s.links}>
          <a href="mailto:me@oakar.dev">me@oakar.dev</a>
          <a href="https://github.com/Mykal-Steele">GitHub</a>
          <a href="https://www.linkedin.com/in/oakaroo">LinkedIn</a>
          <a href="/resume">Resume</a>
          <a href="https://concepts.oakar.dev">Other versions (v1.2)</a>
        </p>
      </div>
      <div className={s.act}>
        <button type="button" onClick={down}>
          Back
        </button>
      </div>
    </>
  );
}
