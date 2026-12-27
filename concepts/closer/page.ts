import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { certificates, community, jobs, projects, skillNotes, smaller } from '../shared/facts';
import { link, otherVersions, text, type Page } from '../shared/page';
import { pictures, shots } from './pictures';
import { stops, tell } from './tell';

const to = (label: string, href: string, kind: string) =>
  `<a class="${kind}" href="${link(href)}">${text(label)}</a>`;
const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map((name) => ({
  name,
  skills: portfolioData.skills.filter((s) => s.group === name),
}));
const mail = to('me@oakar.dev', 'mailto:me@oakar.dev', 'button full');
const resume = to('Resume', '/resume', 'button');
const git = to('GitHub', 'https://github.com/Mykal-Steele', 'button');
const hosting = projects.find((p) => p.id === 'hosting')!;
const shown = projects.filter((p) => pictures[p.id]);

const colours = (id: string) => {
  const { paper, ink } = stops.find((s) => s.id === id)!;
  return `style="--paper:${paper};--ink:${ink}"`;
};
const pic = (id: string) => {
  const p = pictures[id];
  const look = (p.look ?? [0.5, 0.5]).map((n) => `${n * 100}%`).join(' ');
  return `<div class="pic" style="background:linear-gradient(${p.fill[0]} 50%,${p.fill[1]} 50%)"><img src="${p.src}" alt="${text(p.alt)}" width="${p.w}" height="${p.h}" data-id="${id}" ${id === 'top' ? 'fetchpriority="high"' : 'loading="lazy"'} style="object-fit:${p.photo ? 'cover' : 'contain'};object-position:${look}"></div>`;
};
const pictureList = (id: string) => {
  const all = shots(id);
  return `<ul class="shots" aria-label="Pictures">${all
    .map(
      (s) =>
        `<li><a class="shot" href="${s.src}"><img src="/img/${s.src.split('/').slice(2).join('-')}" alt="${text(s.says)}" width="96" height="72" loading="lazy"></a></li>`,
    )
    .join('')}</ul>`;
};

const body = `
<header><nav aria-label="Main"><a href="#top">Oakar Oo</a><a href="#nfc-attendance">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a>${to('Resume', '/resume', '')}</nav></header>
<div class="stage"><canvas aria-hidden="true"></canvas><a class="into" href="#nfc-attendance" hidden><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 20 20M7.5 10.5h6M10.5 7.5v6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span></span></a></div>
<nav class="strip" aria-label="All projects">${shown
  .map(
    (p) =>
      `<a href="#${p.id}" title="${text(p.name)}"><img src="/img/${p.id}.webp" alt="${text(p.name)}" width="96" height="72"></a>`,
  )
  .join('')}<a href="#hosting" title="Hosting"><span>Hosting</span></a></nav>
<main>
<section class="stop" id="top" ${colours('top')}>${pic('top')}<div class="words">
  <h1>Oakar Oo</h1>
  <p class="lead">I build backends. “I love working on things people actually use.”</p>
  <p>I’m a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m looking for my next internship from June 2027.</p>
  <p class="links">${mail}${resume}${git}</p>
</div></section>
${shown
  .map(
    (p) => `<section class="stop" id="${p.id}" ${colours(p.id)}>${pic(p.id)}<div class="words">
  <h2>${text(p.name)}</h2>
  <p class="lead">${text(tell[p.id].line)}</p>
  ${tell[p.id].text.map((t) => `<p>${text(t)}</p>`).join('')}
  ${pictureList(p.id)}
  ${to(p.goes!, p.href!, 'button')}
</div></section>`,
  )
  .join('')}
<div class="after">
<div class="rest">
<section id="more"><h2>More things I made</h2>
  <ul>${[{ ...hosting, text: 'Drop in a file and get a short link to it. Each file counts how often it’s opened. It’s been up since June 2026.' }, ...smaller].map((s) => `<li${s.name === 'Hosting' ? ' id="hosting"' : ''}><h3>${text(s.name)}</h3><p>${text(s.text)}</p>${to(s.goes!, s.href!, 'under')}</li>`).join('')}</ul></section>
<section id="work"><h2>Work</h2>
  <ol>${[...jobs, ...community].map((j) => `<li><p class="when">${text(j.when!)}</p><h3>${text(j.name)}</h3><p>${text(j.text)}</p></li>`).join('')}</ol></section>
<section id="skills"><h2>Skills</h2>
  ${groups.map((g) => `<h3 class="group">${text(g.name)}</h3><dl>${g.skills.map((s) => `<div><dt>${text(s.name)}</dt><dd>${text(skillNotes[s.id])}</dd></div>`).join('')}</dl>`).join('')}</section>
<section id="certificates"><h2>Certificates</h2>
  <ul>${certificates.map((c) => `<li><h3>${text(c.name)}</h3><p>${c.when ? `${text(c.when)}. ` : ''}${text(c.text)}</p>${c.href ? to('Verify', c.href, 'under') : ''}</li>`).join('')}</ul></section>
</div>
<section class="stop" id="contact" ${colours('top')}><div class="pic"></div><div class="words">
  <h2>I’m free from June 2027.</h2>
  <p class="lead">For an internship in backend, infra or DevOps.</p>
  <p>A startup where I can learn a lot sounds great, and I don’t mind any country if I can work remote.</p>
  <p class="links">${mail}${resume}${git}${to('LinkedIn', 'https://www.linkedin.com/in/oakaroo', 'button')}${to(otherVersions('closer'), 'https://concepts.oakar.dev', 'button')}</p>
</div></section>
</div>
</main>
<dialog aria-label="Picture"><img alt=""><p></p><button type="button">Close</button></dialog>`;

const page: Page = {
  title: 'Oakar Oo, up close',
  description: 'Backend projects by Oakar Oo. Every picture has the next project inside it.',
  bar: '#2445b8',
  fonts: ['schibsted.woff2'],
  body,
};

export default page;
