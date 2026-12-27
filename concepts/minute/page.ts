import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { certificates, community, jobs, projects, skillNotes, smaller } from '../shared/facts';
import { link, otherVersions, text, type Page } from '../shared/page';
import { clock, LONG, scenes } from './film';

const to = (label: string, href: string, kind: string) =>
  `<a class="${kind}" href="${link(href)}">${text(label)}</a>`;
const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map((name) => ({
  name,
  skills: portfolioData.skills.filter((s) => s.group === name),
}));
const reach = [
  ['me@oakar.dev', 'mailto:me@oakar.dev', 'button full'],
  ['Resume', '/resume', 'button'],
  ['GitHub', 'https://github.com/Mykal-Steele', 'button'],
  ['LinkedIn', 'https://www.linkedin.com/in/oakaroo', 'button'],
  [otherVersions('minute'), 'https://concepts.oakar.dev', 'button'],
].map(([l, h, k]) => to(l, h, k));
const start = (id: string) => scenes.find((s) => s.id === id)!.from;
const [first] = scenes;

const body = `
<header><nav aria-label="Main"><a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a>${to('Resume', '/resume', '')}</nav></header>
<main>
<section class="film deck" id="film" aria-label="The one-minute version">
  <div class="stage pin" style="--ground:${first.ground};--words:${first.words}">
    <svg class="art" viewBox="0 0 1000 800" aria-hidden="true"></svg>
    <div class="caption"><h1>${text(first.title)}</h1><p>${text(first.line)}</p></div>
    <div class="next" hidden></div>
    <div class="player">
      <button type="button" id="play">Play</button>
      <output>0:00</output>
      <ol>${scenes.map((s) => `<li style="flex-grow:${s.long}"><button type="button" data-from="${s.from}" aria-label="${text(s.title)}, ${clock(s.from)}"><i></i></button></li>`).join('')}</ol>
      <span>${clock(LONG)}</span>
    </div>
  </div>
</section>
<div class="read">
<section class="sheet" id="projects">
  <h2>Projects</h2>
  <ol class="rows">${projects.map((p) => `<li><h3>${text(p.name)}</h3><p>${text(p.text)}</p><p class="links">${to(p.goes!, p.href!, 'under')}<button type="button" class="under" data-from="${start(p.id)}" aria-label="Watch ${text(p.name)}">Watch at ${clock(start(p.id))}</button></p></li>`).join('')}</ol>
  <h2 class="less">Smaller things</h2>
  <ul class="cards">${smaller.map((s) => `<li><h3>${text(s.name)}</h3><p>${text(s.text)}</p>${to(s.goes!, s.href!, 'under')}</li>`).join('')}</ul>
</section>
<section class="sheet" id="work"><h2>Work</h2>
  <ol class="rows jobs">${[...jobs, ...community].map((j) => `<li><h3>${text(j.name)}</h3><p>${text(j.text)}</p><p class="when">${text(j.when!)}</p></li>`).join('')}</ol></section>
<section class="sheet" id="skills"><h2>Skills</h2>
  ${groups.map((g) => `<h3 class="group">${text(g.name)}</h3><dl>${g.skills.map((s) => `<div><dt>${text(s.name)}</dt><dd>${text(skillNotes[s.id])}</dd></div>`).join('')}</dl>`).join('')}</section>
<section class="sheet" id="certificates"><h2>Certificates</h2>
  <ul class="cards">${certificates.map((c) => `<li><h3>${text(c.name)}</h3><p>${c.when ? `${text(c.when)}. ` : ''}${text(c.text)}</p>${c.href ? to('Verify', c.href, 'under') : ''}</li>`).join('')}</ul></section>
<section class="last" id="contact">
  <h2>Got another minute?</h2>
  <p>I’m free from June 2027, for an internship in backend, infra or DevOps. A startup where I can learn a lot sounds great, and I don’t mind any country if I can work remote.</p>
  <p>I’m a third-year Computer Science student at KMUTT in Bangkok.</p>
  <p class="links">${reach.join('')}</p>
</section>
</div>
</main>`;

const page: Page = {
  title: 'Oakar Oo, in one minute',
  description: 'Ten backend projects by Oakar Oo as a one-minute film cut out of paper.',
  bar: first.ground,
  fonts: ['londrina.woff2', 'hanken.woff2'],
  body,
};

export default page;
