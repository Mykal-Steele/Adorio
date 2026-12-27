import { certificates, community, jobs, skillNotes, smaller } from '../shared/facts';
import { link, otherVersions, text, type Page } from '../shared/page';
import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { blank, opening } from './scenes/ends';
import { camera2, core, dots, guide, handsUp, jar, steps, talk } from './scenes/rest';
import { stories, type Cell, type Photo, type Row, type Story } from './stories';

const out = (l: { label: string; href: string }, kind = 'press') =>
  `<a class="${kind}" href="${link(l.href)}">${text(l.label)}</a>`;

// Drawings too wide for a phone come twice. The stylesheet shows one of them.
// The shape lets it keep every drawing small enough to see in one window.
const one = (svg: string, kind = '') => {
  const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/)!;
  return `<div class="art${kind}" style="--shape:${(+w / +h).toFixed(3)}">${svg}</div>`;
};
const drawing = (art: string[]) =>
  art.length > 1 ? one(art[0], ' wide') + one(art[1], ' tall') : one(art[0]);

const photo = (p: Photo) =>
  `<a class="photo" href="${p.src}" aria-label="The picture in full size"><img src="${p.src}" alt="${text(p.alt)}" width="${p.wide}" height="${p.high}" loading="lazy" decoding="async"></a>`;

const paragraphs = (says: string) =>
  says
    .split('\n')
    .map((p) => `<p${p.startsWith('“') ? ' class="his"' : ''}>${text(p)}</p>`)
    .join('');

const cell = (c: Cell) => {
  const kind = [
    c.beside && 'beside',
    c.spills && 'spills',
    !c.art && !c.photo && !c.list && 'only',
    c.list && 'listed',
  ];
  const list = c.list
    ? `<ol class="homes">${c.list.map(([a, b]) => `<li><b>${text(a)}</b> <span>${text(b)}</span></li>`).join('')}</ol>`
    : '';
  return `<figure class="${['cell', ...kind].filter(Boolean).join(' ')}" style="--from:${c.at[0]};--to:${c.at[1]};--drop:${c.drop ?? 0}">${
    c.art ? drawing(c.art) : ''
  }${c.photo ? photo(c.photo) : ''}${list}${c.says ? `<figcaption>${paragraphs(c.says)}</figcaption>` : ''}</figure>`;
};

const row = (r: Row) =>
  `<div class="row${r.dark ? ' dark' : ''}">${r.cells.map(cell).join('')}</div>`;

const story = (s: Story, i: number) => {
  const next = stories[i + 1];
  return `
<section class="story${s.rows.length === 1 && s.rows[0].cells.length === 1 ? ' short' : ''}" id="${s.id}" data-name="${text(s.name)}">
  <header>
    <div>
      <h3 class="title">${text(s.name)}</h3>
      <p class="what">${text(s.what)}</p>
      <p class="links">${s.links.map((l) => out(l)).join('')}<a class="quiet" href="#${next ? next.id : 'smaller'}">Next: ${next ? text(next.name) : 'smaller projects'}</a></p>
    </div>
    <dl>
      <dt>My part</dt><dd>${text(s.part)}</dd>
      <dt>Made with</dt><dd>${s.made.map(text).join(', ')}</dd>
    </dl>
  </header>
  ${s.rows.map(row).join('')}
</section>`;
};

const minis = [talk, camera2, dots, steps, core, jar, guide];
const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'];

const body = `
<a class="skip" href="#projects">Projects</a>
<header class="top">
  <a class="name title" href="#top">Oakar Oo</a>
  <nav aria-label="Parts of the page">
    <a href="#projects">Projects<span class="where" hidden></span></a>
    <a href="#work">Work</a>
    <a href="#skills">Skills</a>
    <a href="#contact">Contact</a>
    <a href="${link('/resume')}">Resume</a>
  </nav>
</header>
<main>
<section class="first" id="top">
  <div class="hello">
    <h1 class="title">Oakar Oo</h1>
    <p>I’m a backend developer in Bangkok, in my third year of Computer Science at KMUTT.</p>
    <p>Right now I’m an intern at Issa Compass. I’m free for the next internship from June 2027.</p>
    <p class="links">
      <a class="press full" href="mailto:me@oakar.dev">me@oakar.dev</a>${out({ label: 'Resume', href: '/resume' })}<a class="press" href="#projects">Projects</a>
    </p>
  </div>
  ${drawing([opening(), opening(true)])}
</section>
<section class="index" id="projects">
  <h2 class="title">Projects</h2>
  <p>In the first six something went wrong, so I drew what happened. What each one is comes first, next to its name.</p>
  <ol>${stories
    .map(
      (s) => `<li><a href="#${s.id}"><b>${text(s.name)}</b> <span>${text(s.short)}</span></a></li>`,
    )
    .join('')}</ol>
</section>
${stories.map(story).join('')}
<section class="smaller" id="smaller">
  <h2 class="title">Smaller projects</h2>
  <ul>${smaller
    .map(
      (p, i) =>
        `<li>${minis[i]()}<div><h3>${text(p.name)}</h3><p>${text(p.text)}</p><p class="links">${out({ label: p.goes!, href: p.href! })}</p></div></li>`,
    )
    .join('')}</ul>
</section>
<section class="work" id="work">
  <h2 class="title">Work</h2>
  <ol class="jobs">${jobs
    .map(
      (j) =>
        `<li><h3>${text(j.name)}</h3><p class="when">${text(j.when)}</p><p>${text(j.text)}</p></li>`,
    )
    .join(
      '',
    )}<li class="class">${one(handsUp())}<p>The 18 first-years I mentored in Java.</p></li></ol>
  <div class="groups">${community
    .map(
      (c) =>
        `<div><h3>${text(c.name)}</h3><p class="when">${text(c.when!)}</p><p>${text(c.text)}</p></div>`,
    )
    .join('')}</div>
</section>
<section class="skills" id="skills">
  <h2 class="title">Skills</h2>
  ${groups
    .map(
      (g) =>
        `<div class="group"><h3 class="title">${text(g)}</h3><dl>${portfolioData.skills
          .filter((s) => s.group === g)
          .map((s) => `<div><dt>${text(s.name)}</dt><dd>${text(skillNotes[s.id])}</dd></div>`)
          .join('')}</dl></div>`,
    )
    .join('')}
</section>
<section class="certificates" id="certificates">
  <h2 class="title">Certificates</h2>
  <ul>${certificates
    .map(
      (c) =>
        `<li><h3>${text(c.name)}</h3>${c.when ? `<p class="when">${text(c.when)}</p>` : ''}<p>${text(c.text)}</p>${
          c.href
            ? `<p class="links">${out({ label: c.goes!, href: c.href }, 'press small')}</p>`
            : ''
        }</li>`,
    )
    .join('')}</ul>
</section>
<section class="last" id="contact">
  ${drawing([blank(), blank(true)])}
  <div>
    <h2 class="title">June 2027</h2>
    <p>That’s when I’m free for a software engineering internship. Backend, infra or DevOps, in any country if I can work remote.</p>
    <p class="links"><a class="press full" href="mailto:me@oakar.dev">me@oakar.dev</a>${out({ label: 'Resume', href: '/resume' })}</p>
    <p class="links more">${[
      { label: 'GitHub', href: 'https://github.com/Mykal-Steele' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/oakaroo' },
      { label: otherVersions('panels'), href: 'https://concepts.oakar.dev' },
    ]
      .map((l) => out(l, 'quiet'))
      .join('')}</p>
  </div>
</section>
</main>`;

const page: Page = {
  title: 'Oakar Oo, backend developer in Bangkok',
  description:
    'My projects as short comics: a check-in box, a class bot, a code runner, a backup server, a wallet and a chess engine.',
  bar: '#ffd3de',
  fonts: ['potta.woff2', 'itim.woff2'],
  body,
};

export default page;
