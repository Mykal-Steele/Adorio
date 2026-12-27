import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { certificates, community, jobs, projects, skillNotes, smaller } from '../shared/facts';
import { link, otherVersions, text, type Page } from '../shared/page';
import { asks, says, start } from './ask';
import { tell } from './tell';

const to = (label: string, href: string, kind: string) =>
  `<a class="${kind}" href="${link(href)}">${text(label)}</a>`;

// What you can send through it yourself
const ask = (id: string, name: string) => {
  const { kind, options, most } = asks[id];
  const s = start(id);
  const buttons = options
    .map(([what, label]) =>
      kind === 'slide'
        ? `<label>${text(label)}<input type="range" min="0" max="${most}" value="${s.n}" data-do="${what}"></label>`
        : `<button type="button" data-do="${what}"${kind === 'choice' ? ` aria-pressed="${what === s.pick}"` : ''}>${text(label)}</button>`,
    )
    .join('');
  return `<div class="ask" role="group" aria-label="Try ${text(name)}">${buttons}<output>${text(says(id, s))}</output></div>`;
};

const part = (p: (typeof projects)[number]) => {
  const t = tell[p.id];
  return `
<section class="station part" id="${p.id}">
  <div class="stage" aria-hidden="true"></div>
  <div class="words">
    <h2>${text(p.name)}</h2>
    <p class="head">${text(t.head)}</p>
    <p>${text(t.text)}</p>
    ${t.more ? `<p>${text(t.more)}</p>` : ''}
    ${ask(p.id, p.name)}
    ${to(p.goes!, p.href!, 'goes')}
  </div>
</section>`;
};

const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map((name) => ({
  name,
  skills: portfolioData.skills.filter((s) => s.group === name),
}));

const reach = `${to('Resume', '/resume', 'button')}${to('GitHub', 'https://github.com/Mykal-Steele', 'button')}${to('LinkedIn', 'https://www.linkedin.com/in/oakaroo', 'button')}`;

const body = `
<header><nav aria-label="Main"><a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a>${to('Resume', '/resume', '')}</nav></header>
<main>
<div class="deck"><div class="pin">
<section class="station first" id="top">
  <h1>Oakar Oo</h1>
  <div class="hello">
    <p class="lead">I build the part you don’t see. This line is your request, and it goes through everything I’ve made.</p>
    <p>I’m a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m looking for my next internship from June 2027, in backend, infra or DevOps.</p>
    <p class="links">${to('me@oakar.dev', 'mailto:me@oakar.dev', 'button full')}${to('Resume', '/resume', 'button')}${to('GitHub', 'https://github.com/Mykal-Steele', 'button')}</p>
  </div>
  <p class="asked"><output>You asked for this page, and here it is.</output></p>
</section>
<section class="station map" id="projects">
  <h2>Projects</h2>
  <ol>${projects.map((p) => `<li><a href="#${p.id}"><b>${text(p.name)}</b> <span>${text(tell[p.id].head)}</span></a></li>`).join('')}</ol>
</section>
${projects.map(part).join('')}
</div></div>
<div class="read">
<section class="lists" id="smaller"><h2>Smaller things</h2>
  <ul class="cards">${smaller.map((s) => `<li><h3>${text(s.name)}</h3><p>${text(s.text)}</p>${to(s.goes!, s.href!, 'under')}</li>`).join('')}</ul></section>
<section class="lists" id="work"><h2>Work</h2>
  <ol class="jobs">${[...jobs, ...community].map((j) => `<li><p class="when">${text(j.when!)}</p><h3>${text(j.name)}</h3><p>${text(j.text)}</p></li>`).join('')}</ol></section>
<section class="lists" id="skills"><h2>Skills</h2>
  ${groups.map((g) => `<h3 class="group">${text(g.name)}</h3><dl>${g.skills.map((s) => `<div><dt>${text(s.name)}</dt><dd>${text(skillNotes[s.id])}</dd></div>`).join('')}</dl>`).join('')}</section>
<section class="lists" id="certificates"><h2>Certificates</h2>
  <ul class="cards">${certificates.map((c) => `<li><h3>${text(c.name)}</h3><p>${c.when ? `${text(c.when)}. ` : ''}${text(c.text)}</p>${c.href ? to('Verify', c.href, 'under') : ''}</li>`).join('')}</ul></section>
<section class="last" id="contact">
  <h2>Send one back.</h2>
  <p class="lead">I’m free from June 2027, for an internship in backend, infra or DevOps. A startup where I can learn a lot sounds great, and I don’t mind any country if I can work remote.</p>
  <a class="mail" href="mailto:me@oakar.dev">me@oakar.dev</a>
  <p class="links">${reach}${to(otherVersions('request'), 'https://concepts.oakar.dev', 'button')}</p>
</section>
</div>
</main>`;

const page: Page = {
  title: 'Oakar Oo, backend developer',
  description: 'Follow your own request through ten backend projects by Oakar Oo.',
  bar: '#1a2fd6',
  fonts: ['display.woff2', 'sans.woff2'],
  body,
};

export default page;
