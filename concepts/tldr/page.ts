import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { certificates, community, jobs, projects, skillNotes, smaller } from '../shared/facts';
import { more } from '../shared/more';
import { link, otherVersions, text, type Page } from '../shared/page';
import { stories } from './stories';
import { parse } from './text';

const to = (label: string, href: string, kind: string) =>
  `<a class="${kind}" href="${link(href)}">${text(label)}</a>`;
const mail = to('me@oakar.dev', 'mailto:me@oakar.dev', 'button full');
const resume = to('Resume', '/resume', 'button');
const git = to('GitHub', 'https://github.com/Mykal-Steele', 'button');

const sizes: Record<string, [number, number]> = {
  'nfc-attendance': [1536, 1024],
  'smartcity-financial': [1600, 874],
  adorio: [1440, 900],
  chronochunk: [2000, 1310],
  'coding-challenges': [1440, 900],
  cognimax: [1600, 876],
  uniloom: [1440, 900],
  'create-adorex': [1440, 1091],
  social: [1440, 900],
};
const inks = ['yellow', 'pink', 'green', 'orange', 'blue'];

// The words of the short version sit in runs, so the marker goes over the spaces between them too
function told(id: string) {
  const words = parse(stories[id]);
  let html = '';
  words.forEach((w, i) => {
    const short = w.level === 1;
    if (short && words[i - 1]?.level !== 1) html += '<span class="run">';
    html += `<span class="w" data-l="${w.level}"${w.ends.some(Boolean) ? ` data-e="${text(w.ends.join('|'))}"` : ''}>${text(w.text)}<i>${text(w.ends[2])}</i></span>`;
    if (short && words[i + 1]?.level !== 1) html += '</span>';
    html += ' ';
  });
  return `<p class="told">${html.trim()}</p>`;
}
function picture(id: string) {
  if (!sizes[id]) return '';
  const image = portfolioData.projects.find((p) => p.id === id)!.image!;
  const [w, h] = sizes[id];
  return `<img src="${image.src}" alt="${text(image.alt)}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
}
const story = (id: string, ink: number, title: string, inside: string, kind = '') =>
  `<section class="story ${inks[ink % inks.length]} ${kind}" id="${id}"><div class="stage">${title}${told(id)}${inside}</div></section>`;

const entry = (name: string, words: string, extra = '', before = '') =>
  `<li>${before}<h3><span class="run">${text(name)}</span></h3><p class="rest">${text(words)}</p>${extra}</li>`;
const list = (id: string, ink: string, title: string, inside: string) =>
  `<section class="list ${ink}" id="${id}"><h2>${title}</h2>${inside}</section>`;

const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map((name) => ({
  name,
  skills: portfolioData.skills.filter((s) => s.group === name),
}));

const body = `<script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('live')</script>
<header><nav aria-label="Main"><a href="#top">Oakar Oo</a><a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a>${to('Resume', '/resume', '')}</nav></header>
<main>
${story('top', 0, '<h1 class="name">Oakar Oo</h1>', `<p class="go">${mail}${resume}${git}</p>`, 'first')}
<div id="projects">
${projects
  .map((p, i) =>
    story(
      p.id,
      i + 1,
      `<h2 class="name">${text(p.name)}<span class="count">${i + 1} of ${projects.length}</span></h2>`,
      `${picture(p.id)}<p class="go">${to(p.goes!, p.href!, 'button')}</p>`,
    ),
  )
  .join('\n')}
</div>
${list('more', 'yellow', 'Smaller things', `<ul>${[...smaller, ...more].map((s) => entry(s.name, s.text, s.href ? to(s.goes!, s.href, 'under') : '')).join('')}</ul>`)}
${list('work', 'pink', 'Work', `<ol>${[...jobs, ...community].map((j) => entry(j.name, j.text, '', `<p class="when">${text(j.when!)}</p>`)).join('')}</ol>`)}
${list('skills', 'green', 'Skills', groups.map((g) => `<h3 class="group">${text(g.name)}</h3><ul>${g.skills.map((s) => entry(s.name, skillNotes[s.id])).join('')}</ul>`).join(''))}
${list('certificates', 'orange', 'Certificates', `<ul>${certificates.map((c) => entry(c.name, `${c.when ? `${c.when}. ` : ''}${c.text}`, c.href ? to('Verify', c.href, 'under') : '')).join('')}</ul>`)}
${story('contact', 4, '<h2 class="name">Contact</h2>', `<p class="go">${mail}${resume}${git}${to('LinkedIn', 'https://www.linkedin.com/in/oakaroo', 'button')}${to(otherVersions('tldr'), 'https://concepts.oakar.dev', 'button')}</p>`, 'last')}
</main>
<button class="length" type="button" aria-label="Short version" hidden>Short<span> version</span></button>`;

const page: Page = {
  title: 'Oakar Oo, short or long',
  description:
    'Backend projects by Oakar Oo. Every story starts as one sentence and gets longer while you scroll.',
  bar: '#ffffff',
  fonts: ['caslon.woff2'],
  share: {
    url: 'https://tldr.oakar.dev/',
    picture: '/img/card.jpg',
    alt: 'A sentence about Oakar Oo with the short version marked in yellow',
  },
  touch: '/img/touch.png',
  body,
};

export default page;
