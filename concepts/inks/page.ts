import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { certificates, community, jobs, projects, skillNotes, smaller } from '../shared/facts';
import { link, otherVersions, text, type Page } from '../shared/page';
import { plate, screens } from './draw';
import { sides } from './sides';

const a = (label: string, href: string, kind: string) =>
  `<a class="${kind}" href="${link(href)}">${text(label)}</a>`;

const sheet = (id: string) => `<div class="sheet">${plate(id, 'pink')}${plate(id, 'blue')}</div>`;

const photo = (p: { name: string; alt: string; wide: number; high: number }, more = '') =>
  `<div class="sheet photo ${more}" role="img" aria-label="${text(p.alt)}">${['pink', 'blue'].map((ink) => `<img class="plate ${ink}" src="/img/${p.name}-${ink}.webp" alt="" width="${p.wide}" height="${p.high}" loading="lazy" decoding="async">`).join('')}</div>`;

const switches = `<div class="switch" role="group" aria-label="Which ink to print">
  <button type="button" data-ink="pink" aria-pressed="false">What you see</button><button type="button" data-ink="both" aria-pressed="true">Both</button><button type="button" data-ink="blue" aria-pressed="false">What I build</button>
</div>`;

const spread = (p: (typeof projects)[number], i: number) => {
  const s = sides[p.id];
  return `
<section class="spread${i % 2 ? ' turned' : ''}" id="${p.id}" data-card="${p.id}">
  <div class="art">${sheet(p.id)}</div>
  <div class="words">
    <h2>${text(p.name)}</h2>
    <div class="half seen"><p class="see"><b>What you see</b>${text(s.see)}</p>${s.more ? `<p class="more">${text(s.more)}</p>` : ''}</div>
    <div class="half built"><p class="build"><b>What I build</b>${text(s.build)}</p>
    <p class="links">${a(p.goes!, p.href!, 'button')}</p></div>
  </div>
</section>`;
};

const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map((name) => ({
  name,
  skills: portfolioData.skills.filter((s) => s.group === name),
}));

const reach = [
  ['me@oakar.dev', 'mailto:me@oakar.dev', 'button full'],
  ['Resume', '/resume', 'button'],
  ['GitHub', 'https://github.com/Mykal-Steele', 'button'],
  ['LinkedIn', 'https://www.linkedin.com/in/oakaroo', 'button'],
  [otherVersions('inks'), 'https://concepts.oakar.dev', 'button'],
];

const box = [
  {
    name: 'breadboard-build',
    alt: 'The first build on a table: a red screen board, loose wires and a power bank',
    wide: 800,
    high: 1062,
  },
  {
    name: 'inside-case',
    alt: 'Inside the box: a tangle of wires, two breadboards and a cable',
    wide: 800,
    high: 1062,
  },
  {
    name: 'finished-box',
    alt: 'The finished box from above, with its screen, its buzzer and pencil notes on the lid',
    wide: 800,
    high: 1067,
  },
];

const [first, ...others] = projects;

const body = `${screens}
<header><nav aria-label="Main"><a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a><a href="${link('/resume')}">Resume</a></nav></header>
<main>
<div class="deck"><div class="pin">
<section class="first" id="top" data-card="top">
  <h1 aria-label="Oakar Oo"><span class="plate pink" aria-hidden="true">Oakar Oo</span><span class="plate blue" aria-hidden="true">Oakar Oo</span></h1>
  <div class="intro half seen">
    <p class="lead"><span class="pinkish">Pink is what you see.</span> <span class="bluish">Blue is what I build behind it.</span></p>
    <p>I’m a backend developer, a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m looking for my next internship from June 2027, in backend, infra or DevOps.</p>
    <p class="links">${reach
      .slice(0, 3)
      .map(([l, h, k]) => a(l, h, k))
      .join('')}</p>
  </div>
  <ol class="index half built" id="projects">${projects.map((p) => `<li><a href="#${p.id}">${sheet(p.id)}<span>${text(p.name)}</span></a></li>`).join('')}</ol>
</section>
${spread(first, 0)}
<section class="strip" id="box" data-card="box"><div class="prints">${box.map((p) => photo(p)).join('')}</div><p class="half seen">The box, from loose wires to finished</p></section>
${others.map((p, i) => spread(p, i + 1)).join('')}
</div></div>
<div class="read">
<section class="lists" id="smaller"><h2>Smaller things</h2>
  <ul class="cards">${smaller.map((s) => `<li><h3>${text(s.name)}</h3><p>${text(s.text)}</p>${a(s.goes!, s.href!, 'under')}</li>`).join('')}</ul></section>
<section class="lists" id="work"><h2>Work</h2>
  <ol class="jobs">${[...jobs, ...community].map((j) => `<li><p class="when">${text(j.when!)}</p><div><h3>${text(j.name)}</h3><p>${text(j.text)}</p></div></li>`).join('')}</ol></section>
<section class="lists" id="skills"><h2>Skills</h2>
  ${groups.map((g) => `<div class="group"><h3>${text(g.name)}</h3><dl>${g.skills.map((s) => `<div><dt>${text(s.name)}</dt><dd>${text(skillNotes[s.id])}</dd></div>`).join('')}</dl></div>`).join('')}</section>
<section class="lists" id="certificates"><h2>Certificates</h2>
  <ul class="cards">${certificates.map((c) => `<li><h3>${text(c.name)}</h3><p>${c.when ? `${text(c.when)}. ` : ''}${text(c.text)}</p>${c.href ? a('Verify', c.href, 'under') : ''}</li>`).join('')}</ul></section>
<section class="last" id="contact">
  <h2>I’m free from June&nbsp;2027</h2>
  <p>In backend, infra or DevOps. A startup where I can learn a lot sounds great, and I don’t mind any country if I can work remote.</p>
  <p class="links">${reach.map(([l, h, k]) => a(l, h, k)).join('')}</p>
</section>
</div>
</main>
${switches}`;

const page: Page = {
  title: 'Oakar Oo, backend developer',
  description:
    'Ten projects by Oakar Oo, printed in two inks: what you see, and what he builds behind it.',
  bar: '#fbf6ea',
  fonts: ['dela.woff2', 'zen500.woff2'],
  html: 'data-ink="both"',
  body,
};

export default page;
