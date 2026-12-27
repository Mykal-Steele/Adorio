import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { certificates, community, jobs, projects, skillNotes, smaller } from '../shared/facts';
import { link, otherVersions, text, type Page } from '../shared/page';
import { art } from './art';
import { tests, type Test } from './tests';

const to = (label: string, href: string, kind: string) =>
  `<a class="${kind}" href="${link(href)}">${text(label)}</a>`;
const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map((name) => ({
  name,
  skills: portfolioData.skills.filter((s) => s.group === name),
}));
const about = (id: string) => projects.find((p) => p.id === id);
const nameOf = (t: Test) => about(t.id)?.name ?? { stockfish: 'CogniMax', contact: 'Next' }[t.id]!;
const picture = (svg: string) =>
  `<svg class="art" viewBox="0 0 800 800" aria-hidden="true">${svg}</svg>`;

const side = (t: Test, which: 'without' | 'with') => {
  const s = t[which]!;
  const p = about(t.id);
  const first = which === 'without';
  return `<div class="side ${first ? (t.ends === 'waits' ? 'waits' : 'red') : 'green'}">
    <div class="words">
      ${first ? `<p class="name">${text(nameOf(t))}</p><h2>${text(t.should)}</h2>` : `<div aria-hidden="true"><p class="name">${text(nameOf(t))}</p><p class="h2">${text(t.should)}</p></div>`}
      <p class="got">${text(s.got)}</p>
      <p>${text(s.text)}</p>
      ${'more' in s && s.more ? `<p>${text(s.more)}</p>` : ''}
      ${!first && p ? to(p.goes!, p.href!, 'button') : ''}
    </div>
    ${picture(art[t.id][which]!)}
  </div>`;
};
const part = (t: Test) =>
  t.ends === 'passes'
    ? `<section class="test flips" id="${t.id}"><div class="stage">${side(t, 'without')}${side(t, 'with')}</div></section>`
    : `<section class="test" id="${t.id}"><div class="stage">${side(t, 'without')}<p class="stays">Fails</p></div></section>`;

const said = { passes: 'Passes', fails: 'Fails', waits: 'Not run yet' };
const signs = `<svg class="fails" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5L15 15M15 5L5 15"/></svg><svg class="passes" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5L8.5 15L16 5.5"/></svg><svg class="waits" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10H16"/></svg>`;
const next = tests.find((t) => t.ends === 'waits')!;

const body = `
<header><nav aria-label="Main"><a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a>${to('Resume', '/resume', '')}</nav></header>
<nav class="marks" aria-label="Every test"><ol>${tests.map((t) => `<li><a href="#${t.id}" data-now="${t.ends}" aria-label="${text(t.should)} ${said[t.ends]}.">${signs}</a></li>`).join('')}</ol></nav>
<main>
<section class="first" id="top">
  <h1>Oakar Oo</h1>
  <div class="edge" aria-hidden="true"><span>Fails</span><span>Passes</span></div>
  <div class="hello">
    <p class="lead">I build backends. Here’s what each one should do. Red is how it goes without my part, green is with it.</p>
    <p>I’m a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m looking for my next internship from June 2027.</p>
    <p class="links">${to('me@oakar.dev', 'mailto:me@oakar.dev', 'button full')}${to('Resume', '/resume', 'button')}${to('GitHub', 'https://github.com/Mykal-Steele', 'button')}</p>
  </div>
  <ol class="index" id="projects">${projects.map((p) => `<li><a href="#${p.id}">${text(p.name)}</a></li>`).join('')}</ol>
</section>
<div class="deck"><div class="pin">${tests
  .filter((t) => t.ends !== 'waits')
  .map(part)
  .join(
    '',
  )}<button class="edge" type="button" aria-label="Turn the test over"><span>Fails</span><span>Passes</span></button></div></div>
<div class="read"><section class="lists" id="smaller"><h2>Smaller things</h2>
  <ul class="cards">${smaller.map((s) => `<li><h3>${text(s.name)}</h3><p>${text(s.text)}</p>${to(s.goes!, s.href!, 'under')}</li>`).join('')}</ul></section>
<section class="lists" id="work"><h2>Work</h2>
  <ol class="jobs">${[...jobs, ...community].map((j) => `<li><p class="when">${text(j.when!)}</p><h3>${text(j.name)}</h3><p>${text(j.text)}</p></li>`).join('')}</ol></section>
<section class="lists" id="skills"><h2>Skills</h2>
  ${groups.map((g) => `<h3 class="group">${text(g.name)}</h3><dl>${g.skills.map((s) => `<div><dt>${text(s.name)}</dt><dd>${text(skillNotes[s.id])}</dd></div>`).join('')}</dl>`).join('')}</section>
<section class="lists passed" id="certificates"><h2>Certificates</h2>
  <ul class="cards">${certificates.map((c) => `<li><h3>${text(c.name)}</h3><p>${c.when ? `${text(c.when)}. ` : ''}${text(c.text)}</p>${c.href ? to('Verify', c.href, 'under') : ''}</li>`).join('')}</ul></section>
<section class="test" id="contact"><div class="stage"><div class="side waits">
  <div class="words"><h2>${text(next.should)}</h2>
    <p class="got">${text(next.without.got)}</p>
    <p>${text(next.without.text)}</p>
    <p class="links">${to('me@oakar.dev', 'mailto:me@oakar.dev', 'button full')}${to('Resume', '/resume', 'button')}${to('GitHub', 'https://github.com/Mykal-Steele', 'button')}${to('LinkedIn', 'https://www.linkedin.com/in/oakaroo', 'button')}${to(otherVersions('should'), 'https://concepts.oakar.dev', 'button')}</p></div>
  ${picture(art.contact.without)}
</div></div></section></div>
</main>`;

const page: Page = {
  title: 'Oakar Oo, and what it should do',
  description: 'Ten backend projects by Oakar Oo as tests: how each one fails, and how it passes.',
  bar: '#ff5136',
  fonts: ['sofia-x.woff2', 'sofia.woff2'],
  body,
};

export default page;
