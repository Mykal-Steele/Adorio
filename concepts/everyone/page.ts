import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { certificates, community, jobs, projects, skillNotes, smaller } from '../shared/facts';
import { link, otherVersions, text, type Page } from '../shared/page';
import { tell } from './tell';

const to = (label: string, href: string, kind: string) =>
  `<a class="${kind}" href="${link(href)}">${text(label)}</a>`;
const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map((name) => ({
  name,
  skills: portfolioData.skills.filter((s) => s.group === name),
}));
const mail = to('me@oakar.dev', 'mailto:me@oakar.dev', 'button full');
const resume = to('Resume', '/resume', 'button');
const git = to('GitHub', 'https://github.com/Mykal-Steele', 'button');

const body = `
<header><nav aria-label="Main"><a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a>${to('Resume', '/resume', '')}</nav></header>
<canvas aria-hidden="true"></canvas>
<main>
<div class="deck"><div class="pin">
<section class="card first" id="top">
  <h1>Oakar Oo</h1>
  <div class="hello">
    <p class="lead">I’m Oakar Oo, and I build backends. “I love working on things people actually use.” So here are the people.</p>
    <p>I’m a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m looking for my next internship from June 2027.</p>
    <p class="links">${mail}${resume}${git}</p>
  </div>
  <div class="index" id="projects">
    <ol>${projects.map((p) => `<li><a href="#${p.id}">${text(p.name)}</a></li>`).join('')}</ol>
    <p class="call">Hold the floor and they come to you.</p>
  </div>
</section>
${projects
  .map(
    (p) => `<section class="card part" id="${p.id}"><div class="words">
  <p class="name">${text(p.name)}</p>
  <h2>${text(tell[p.id].who)}</h2>
  ${tell[p.id].text.map((t) => `<p>${text(t)}</p>`).join('')}
  ${to(p.goes!, p.href!, 'button')}
</div></section>`,
  )
  .join('')}
</div></div>
<div class="read">
<section class="lists" id="smaller"><h2>Smaller things</h2>
  <ul>${smaller.map((s) => `<li><h3>${text(s.name)}</h3><p>${text(s.text)}</p>${to(s.goes!, s.href!, 'under')}</li>`).join('')}</ul></section>
<section class="lists" id="work"><h2>Work</h2>
  <ol>${[...jobs, ...community].map((j) => `<li><p class="when">${text(j.when!)}</p><h3>${text(j.name)}</h3><p>${text(j.text)}</p></li>`).join('')}</ol></section>
<section class="lists" id="skills"><h2>Skills</h2>
  ${groups.map((g) => `<h3 class="group">${text(g.name)}</h3><dl>${g.skills.map((s) => `<div><dt>${text(s.name)}</dt><dd>${text(skillNotes[s.id])}</dd></div>`).join('')}</dl>`).join('')}</section>
<section class="lists" id="certificates"><h2>Certificates</h2>
  <ul>${certificates.map((c) => `<li><h3>${text(c.name)}</h3><p>${c.when ? `${text(c.when)}. ` : ''}${text(c.text)}</p>${c.href ? to('Verify', c.href, 'under') : ''}</li>`).join('')}</ul></section>
<section class="part" id="contact"><div class="words">
  <h2>I’m free from June 2027.</h2>
  <p>For an internship in backend, infra or DevOps. A startup where I can learn a lot sounds great, and I don’t mind any country if I can work remote.</p>
  <p class="links">${mail}${resume}${git}${to('LinkedIn', 'https://www.linkedin.com/in/oakaroo', 'button')}${to(otherVersions('everyone'), 'https://concepts.oakar.dev', 'button')}</p>
</div></section>
</div>
</main>`;

const page: Page = {
  title: 'Oakar Oo, and everyone it’s for',
  description:
    'Backend projects by Oakar Oo, and the people who use them, walking through the page.',
  bar: '#b7ddec',
  fonts: ['parkinsans.woff2'],
  body,
};

export default page;
