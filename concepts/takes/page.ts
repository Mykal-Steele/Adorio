import { certificates, community, jobs, projects, skillNotes, smaller } from '../shared/facts';
import { link, otherVersions, text, type Page } from '../shared/page';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { bands, homes, spans, type Band } from './bands';
import { wide } from './time';

const to = (l: { label: string; href: string }, kind = 'button') =>
  `<a class="${kind}" href="${link(l.href)}">${text(l.label)}</a>`;

// About how wide a time is, in letters of normal size, so the long ones shrink to fit a phone
const letters = (b: { time: string; seconds: number }) =>
  (b.time.length * (0.31 + (0.74 * (wide(b.seconds) - 50)) / 100)).toFixed(2);

const time = (b: { time: string; seconds: number }) =>
  `<span class="time" style="--w:${wide(b.seconds)};--n:${letters(b)}">${text(b.time)}</span>`;

const dots = (n: number, name: string) => `<i class="${name}"></i>`.repeat(n);

const demos: Record<string, string> = {
  pay: `<div class="pay"><div class="coins"><b>+100</b><b>+50</b></div><div class="purse"><span>Balance</span><strong><small>฿</small><output>274</output></strong></div><p class="log" aria-live="polite"></p></div>`,
  search: `<div class="search"><canvas aria-hidden="true"></canvas><p class="hits"><span>Lecture, 1:39:19</span><span>Lecture, 1:40:40</span></p></div>`,
  like: `<div class="like"><button type="button" class="heart" aria-label="Like"><svg viewBox="0 0 100 90" aria-hidden="true"><path d="M50 86C20 62 4 46 4 27 4 12 15 3 27 3c10 0 18 5 23 14C55 8 63 3 73 3c12 0 23 9 23 24 0 19-16 35-46 59Z"/></svg></button><p class="count" aria-live="polite"><b>0</b> clicks <b>0</b> requests</p></div>`,
  tap: `<div class="tap"><div class="box"><div class="screen"><b>Ready to Scan</b><span>Tap your NFC card to check in</span></div></div><button type="button" class="card" aria-label="Tap the card on the box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8a6 6 0 0 1 0 8M11 5.5a10 10 0 0 1 0 13M15 3a14 14 0 0 1 0 18"/></svg></button></div>`,
  think: `<div class="think"><p>Stockfish <output>0</output></p><div class="fast" aria-hidden="true">${dots(146, 'f')}</div><p>CogniMax <output>0</output></p><div class="slow" aria-hidden="true"><i></i></div></div>`,
  wake: `<div class="wake"><p class="said" aria-live="off">The code runner is starting up. It takes about 24 seconds, then you can run your code.</p><div class="bar"><i></i></div><p class="note">Counting from when you opened this page: <output>0:00</output></p></div>`,
  check: `<div class="check"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88"/><circle class="go" cx="100" cy="100" r="88" pathLength="300"/></svg><p><output>5:00</output><span>until the next real one</span></p></div>`,
  setup: `<div class="setup"><p class="line"><span>$</span> npm create adorex</p><ul>${['Express', 'TypeScript', 'Prisma', 'SQLite', 'Zod', 'A README'].map((x) => `<li>${x}</li>`).join('')}</ul><p class="done">Good luck! XD</p></div>`,
  views: `<div class="views"><p class="file">oakar.dev/h/<b>this-part</b></p><p><output>0</output> <span>views, all of them yours</span></p></div>`,
  homes: `<ol class="homes">${homes
    .map((h, i) => {
      const end = homes[i + 1]?.from ?? 23;
      return `<li style="--from:${h.from};--long:${end - h.from}"><span>${h.name}</span><em>${h.when}</em><i></i></li>`;
    })
    .join('')}</ol>`,
};

const picture = (p: NonNullable<Band['photo']>) =>
  `<img src="${p.src}" alt="${text(p.alt)}" width="${p.wide}" height="${p.high}" loading="lazy" decoding="async">`;

const band = (b: Band) => `
<section class="band${wide(b.seconds) < 104 ? ' beside' : ''}" id="${b.id}" data-demo="${b.demo}" style="--paper:${b.paper};--ink:${b.ink ?? '#14110b'}">
  <h2>${time(b)} <span class="what">${text(b.what)}</span></h2>
  <div class="both">
    <div class="words">
      <h3>${text(b.name)}</h3>
      ${b.lines.map((l) => `<p>${text(l)}</p>`).join('')}
      <p class="links">${(b.links ?? []).map((l) => to(l, 'button line')).join('')}</p>
    </div>
    <div class="stage">${demos[b.demo] ?? ''}${b.again ? `<button type="button" class="button again">${text(b.again)}</button>` : ''}${b.photo ? picture(b.photo) : ''}</div>
  </div>
</section>`;

const row = (id: string) => {
  const b = bands.find((x) => x.projects?.includes(id))!;
  const p = projects.find((x) => x.id === id)!;
  return `<li><a href="#${b.id}"><b style="--w:${wide(b.seconds)}">${text(b.time)}</b><span>${text(p.name)}</span><em>${text(p.text.split('. ')[0].replace(/\.$/, ''))}.</em></a></li>`;
};

const order = bands.flatMap((b) => b.projects ?? []);
const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map((name) => ({
  name,
  skills: portfolioData.skills.filter((s) => s.group === name),
}));

const body = `
<header>
  <a class="me" href="#top">Oakar Oo</a>
  <nav aria-label="Main">
    <a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a><a href="${link('/resume')}">Resume</a>
  </nav>
  <p class="here">You’ve been here <output>0:00</output></p>
</header>
<main id="top">
<div class="deck"><div class="pin">
<section class="first">
  <div class="hello">
    <h1><span style="--w:85">Oakar</span> <span style="--w:150">Oo</span></h1>
    <p class="lead">I build backends. Here’s my work, sorted by how long it takes.</p>
    <p>I’m a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m looking for my next internship from June 2027, in backend, infra or DevOps.</p>
    <p class="links"><a class="button" href="mailto:me@oakar.dev">me@oakar.dev</a><a class="button line" href="${link('/resume')}">Resume</a><a class="button line" href="https://github.com/Mykal-Steele">GitHub</a></p>
  </div>
  <ol class="list" id="projects">${order.map(row).join('')}</ol>
</section>
${bands.map(band).join('')}
</div></div>
<div class="read">
<section class="plain work" id="work">
  <h2>Work</h2>
  <p class="scale"><span>August 2025</span><span>December 2026</span></p>
  <ol class="jobs">${jobs
    .map((j) => {
      const s = spans[j.name];
      return `<li><h3>${text(j.name)}</h3><p class="when">${text(j.when)}</p><p>${text(j.text)}</p>${s ? `<i style="--from:${s[0]};--long:${s[1] - s[0]}"></i>` : ''}</li>`;
    })
    .join(
      '',
    )}${community.map((c) => `<li><h3>${text(c.name)}</h3><p class="when">${text(c.when!)}</p><p>${text(c.text)}</p></li>`).join('')}</ol>
</section>
<section class="plain" id="smaller">
  <h2>Smaller things</h2>
  <ul class="cards">${smaller.map((s) => `<li><h3>${text(s.name)}</h3><p>${text(s.text)}</p>${to({ label: s.goes!, href: s.href! }, 'more')}</li>`).join('')}</ul>
</section>
<section class="plain" id="skills">
  <h2>What I work with</h2>
  ${groups.map((g) => `<h3>${text(g.name)}</h3><dl>${g.skills.map((s) => `<div><dt>${text(s.name)}</dt><dd>${text(skillNotes[s.id] ?? '')}</dd></div>`).join('')}</dl>`).join('')}
</section>
<section class="plain" id="certificates">
  <h2>Certificates</h2>
  <ul class="cards">${certificates.map((c) => `<li><h3>${text(c.name)}</h3><p>${c.when ? `${text(c.when)}. ` : ''}${text(c.text)}</p>${c.href ? to({ label: 'Verify', href: c.href }, 'more') : ''}</li>`).join('')}</ul>
</section>
<section class="band last" id="contact" data-demo="none" style="--paper:#ffd91f;--ink:#14110b">
  <h2><span class="time" style="--w:120;--n:7.4"><output id="days">June 2027</output></span> <span class="what">until I’m free for an internship</span></h2>
  <div class="both"><div class="words">
    <p>From June 2027, in backend, infra or DevOps. A startup where I can learn a lot sounds great, and I don’t mind any country if I can work remote.</p>
    <p class="links"><a class="button" href="mailto:me@oakar.dev">me@oakar.dev</a><a class="button line" href="${link('/resume')}">Resume</a><a class="button line" href="https://github.com/Mykal-Steele">GitHub</a><a class="button line" href="https://www.linkedin.com/in/oakaroo">LinkedIn</a><a class="button line" href="https://concepts.oakar.dev">${otherVersions('takes')}</a></p>
  </div></div>
</section>
</div>
</main>`;

const page: Page = {
  title: 'Oakar Oo, backend developer',
  description:
    'Backend projects by Oakar Oo, sorted by how long they take: from 0 seconds to 22 months.',
  bar: '#14110b',
  fonts: ['anybody.woff2', 'instrument.woff2'],
  body,
};

export default page;
