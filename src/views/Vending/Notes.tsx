import s from './vending.module.css';

export function About({ up }: { up: () => void }) {
  return (
    <>
      <h2>Got a minute?</h2>
      <p className={s.what}>
        I&apos;m Oakar. I study computer science at KMUTT in Bangkok, and I like the part nobody
        sees: APIs, databases, and the setup that keeps things running all night.
      </p>
      <p>
        I got into programming at 15 through online HTML classes and Scratch, then spent a few years
        on games and small Python bots. At uni, projects kept putting me on the backend, and
        deploying my own stuff got me hooked on how it all runs.
      </p>
      <p>
        Right now I&apos;m an intern at Issa Compass. From June 2027 I&apos;m looking for a software
        engineering internship, in backend, infra or DevOps. I don&apos;t mind any country if I can
        work remote.
      </p>
      <p>
        When I&apos;m not doing this I&apos;m learning Korean, working out, or playing chess at
        around 1100.
      </p>
      <div className={s.act}>
        <button type="button" onClick={up}>
          Get up
        </button>
      </div>
    </>
  );
}

export function SayHi({ down }: { down: () => void }) {
  return (
    <>
      <h2>Say hi</h2>
      <p className={s.what}>
        If the machine ate your money, or you just want to talk, this goes straight to me.
      </p>
      <p className={s.links}>
        <a href="mailto:me@oakar.dev">me@oakar.dev</a>
        <a href="https://github.com/Mykal-Steele">GitHub</a>
        <a href="https://www.linkedin.com/in/oakaroo">LinkedIn</a>
        <a href="/resume">Resume</a>
      </p>
      <div className={s.act}>
        <button type="button" onClick={down}>
          Stick it back
        </button>
      </div>
    </>
  );
}
