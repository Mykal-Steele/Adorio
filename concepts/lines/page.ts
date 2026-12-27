import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { certificates, community, jobs, skillNotes, smaller } from '../shared/facts';
import { link, otherVersions, text, type Page } from '../shared/page';
import { cat } from './cat';
import { words } from './letters';
import { lines, messages, type Line, type Message } from './lines';
import { bands, pictures } from './pictures';

const widest = (rows: string[]) => Math.max(...rows.map((r) => words(r).w));

const button = (label: string, href: string, more = '') =>
  `<a class="button${more}" href="${text(link(href))}"><i></i>${text(label)}</a>`;

// Words that get sewn. Without scripts they stay ordinary large letters.
const sew = (line: string, thread: string, more = '') =>
  `<span class="sew" data-thread="${thread}"${more} style="--w:${words(line).w};--h:12;color:var(--${thread})">${text(line)}</span>`;

const edge = (id: string) => (bands[id] ? `<div class="edge" data-band="${id}"></div>` : '');

const row = (r: { text: string; means: string } | undefined, thread: string) =>
  r
    ? `<li>${sew(r.text, thread)}<i class="lead-to"></i><span class="means">${text(r.means)}</span></li>`
    : `<li class="spare"><span class="sew" data-thread="${thread}" style="--w:1;--h:12"></span><i class="lead-to"></i><span class="means"></span></li>`;

const picture = (id: string) => {
  const all = pictures[id];
  if (!all) return '';
  const w = Math.max(...all.map((p) => p.w));
  const h = Math.max(...all.map((p) => p.h));
  return `<div class="hoop" style="--w:${w};--h:${h}"><div class="picture" data-picture="${id}" style="--w:${w};--h:${h}"></div></div>`;
};

const choices = (l: Line) =>
  l.choices
    ? `<div class="choices" role="group" aria-label="${text(l.name)}">${l.choices
        .map(
          (c, i) =>
            `<button type="button" class="button"${l.choices!.length > 1 ? ` aria-pressed="${!i}"` : ''}><i></i>${text(c.label)}</button>`,
        )
        .join('')}</div>`
    : '';

const field = (l: Line) =>
  l.field
    ? `<form class="field"><label>${text(l.field.label)}<input name="word" value="${text(l.field.value)}" maxlength="${l.field.max}" autocomplete="off" autocapitalize="off" spellcheck="false"${l.id === 'chronochunk' ? ' inputmode="numeric"' : ''}></label><button class="button"><i></i>${text(l.field.press)}</button></form>`
    : '';

const project = (l: Line, i: number) => {
  const every = [l.rows, ...(l.choices ?? []).map((c) => c.rows ?? [])];
  const most = Math.max(...every.map((r) => r.length));
  const wide = widest(every.flat().map((r) => r.text));
  const photo = l.photo
    ? `<img class="photo ${l.photo.wide > l.photo.high ? 'flat' : 'tall'}" src="${l.photo.src}" alt="${text(l.photo.alt)}" width="${l.photo.wide}" height="${l.photo.high}" loading="lazy" decoding="async">`
    : '';
  const turn = (label: string, more = '') =>
    `<button type="button" class="button turn-over${more}" data-turn><i></i>${label}</button>`;
  return `
<section class="line${pictures[l.id] ? '' : ' alone'}" id="${l.id}" data-card="${l.id}" style="--k:${i + 1};--ink:var(--${l.thread})"><div class="turn">
  <div class="face front">
    ${edge(l.id)}
    <header><h2>${text(l.name)}</h2><p class="what">${text(l.what)}</p></header>
    <ul class="verse" style="--wide:${wide};--rows:${l.rows.length}">${Array.from({ length: most }, (_, n) => row(l.rows[n], l.thread)).join('')}</ul>
    <div class="try">${choices(l)}${field(l)}${picture(l.id)}<p class="says" aria-live="polite">${text(l.choices?.[0].says ?? '')}</p></div>
    <p class="quick">${turn('Story on the back')}${button(l.links[0].label, l.links[0].href)}</p>
  </div>
  <div class="face back">
    <div class="wrong" aria-hidden="true"></div>
    <div class="tale"><h3 class="again">${text(l.name)}</h3>${l.tale.map((t) => `<p>${text(t)}</p>`).join('')}
      <p class="made">${text(l.made)}</p>
      <p class="links">${turn('Back to the line', ' home')}${l.links.map((x) => button(x.label, x.href)).join('')}</p>
    </div>
    ${photo}
  </div>
</div></section>`;
};

const message = (m: Message) =>
  `<li><p class="when">${text(m.when)}</p><div class="verse" style="--wide:${widest(m.rows)}">${m.rows.map((r) => sew(r, m.thread)).join(' ')}</div>${m.note ? `<p class="note">${text(m.note)}</p>` : ''}</li>`;

const groups: Record<string, [string, string]> = {
  Languages: ['Languages', 'red'],
  'Web & Backend': ['Web and backend', 'navy'],
  Databases: ['Databases', 'green'],
  'Tools & Infra': ['Tools and hosting', 'violet'],
};
const skills = [...portfolioData.skills].sort((a, b) => a.name.localeCompare(b.name));

const body = `
<script>document.documentElement.classList.add('js')</script>
<div class="edgeline" aria-hidden="true"><i class="printed"></i><i class="sewn"></i><i class="point"></i></div>
<header class="top">
  <a class="me" href="#top">Oakar Oo</a>
  <nav aria-label="Main"><a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a><a href="${link('/resume')}">Resume</a></nav>
</header>
<main id="top">
<div class="deck"><div class="pin">
<section class="first" data-card="top" style="--k:0">
  <h1 class="verse" style="--both:${words('Oakar Oo').w};--one:${words('Oakar').w}">${sew('Oakar', 'red')} ${sew('Oo', 'red')}</h1>
  <div class="hello">
    <p class="lead">I’m Oakar Oo, and I build backends. You can’t see that kind of work, so here’s one line from each project and what it does.</p>
    <div>
      <p>I’m a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m free for my next internship from June 2027, in backend, infra or DevOps.</p>
      <p class="links">${button('Resume', '/resume')}${button('me@oakar.dev', 'mailto:me@oakar.dev')}${button('GitHub', 'https://github.com/Mykal-Steele')}</p>
    </div>
  </div>
  <ol class="list" id="projects">${lines.map((l) => `<li><a class="button wide" href="#${l.id}"><i style="--thread:var(--${l.thread})"></i>${text(l.name)}</a></li>`).join('')}</ol>
</section>
${lines.map(project).join('')}
</div></div>
<div class="read">
<section class="messages" id="messages">
  ${edge('messages')}
  <header><h2>Commit messages</h2><p class="what">Each time you save your work in Git you write a line about it. These are mine, spelled the way I left them.</p></header>
  <ol>${messages.map(message).join('')}</ol>
</section>
<section class="plain" id="smaller">
  ${edge('smaller')}
  <h2>Smaller things</h2>
  <ul class="columns">${smaller.map((s) => `<li><h3>${text(s.name)}</h3><p>${text(s.text)}</p>${button(s.goes!, s.href!)}</li>`).join('')}</ul>
</section>
<section class="plain" id="work">
  ${edge('work')}
  <h2>Work and studies</h2>
  <ol class="jobs">${[...jobs, ...community].map((j) => `<li><p class="when">${text(j.when!)}</p><div><h3>${text(j.name)}</h3><p>${text(j.text)}</p></div></li>`).join('')}</ol>
</section>
<section class="plain" id="skills">
  ${edge('skills')}
  <h2>What I work with</h2>
  <p class="key">${Object.values(groups)
    .map(([name, thread]) => `<span style="--thread:var(--${thread})"><i></i>${name}</span>`)
    .join('')}</p>
  <ul class="letters">${skills
    .map((s) => {
      const thread = groups[s.group][1];
      return `<li style="--thread:var(--${thread})">${sew(s.name[0].toUpperCase(), thread, ' aria-hidden="true"')}<div><h3>${text(s.name)}</h3><p>${text(skillNotes[s.id] ?? '')}</p></div></li>`;
    })
    .join('')}</ul>
</section>
<section class="plain" id="certificates">
  ${edge('certificates')}
  <h2>Certificates</h2>
  <ul class="columns">${certificates.map((c) => `<li><h3>${text(c.name)}</h3><p>${c.when ? `${text(c.when)}. ` : ''}${text(c.text)}</p>${c.href ? button('Verify', c.href) : ''}</li>`).join('')}</ul>
</section>
<section class="last" id="contact">
  ${edge('contact')}
  <div class="next"><div class="verse" style="--wide:${widest(['June 2027'])}"><span class="sew" data-print data-thread="red" style="--w:${words('June 2027').w};--h:12">June 2027</span></div>
  <button type="button" class="cat" aria-label="Pet the cat" style="--w:${cat.w};--h:${cat.h}"></button></div>
  <div class="hello">
    <p class="lead">The next line isn’t sewn yet. I’m free for an internship from June 2027.</p>
    <div>
      <p>Backend, infra or DevOps. A startup where I can learn a lot sounds great, and I don’t mind any country if I can work remote.</p>
      <p class="links">${button('me@oakar.dev', 'mailto:me@oakar.dev')}${button('Resume', '/resume')}${button('GitHub', 'https://github.com/Mykal-Steele')}${button('LinkedIn', 'https://www.linkedin.com/in/oakaroo')}${button(otherVersions('lines'), 'https://concepts.oakar.dev')}</p>
    </div>
  </div>
</section>
</div>
</main>`;

const page: Page = {
  title: 'Oakar Oo, backend developer',
  description:
    'Ten projects by Oakar Oo, each shown as the one line of code that mattered most, with what it does in plain words.',
  bar: '#f4f1f4',
  fonts: ['besley.woff2'],
  body,
};

export default page;
