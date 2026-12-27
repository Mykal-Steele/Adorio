import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { words } from '../langton/words';
import { certificates, community, jobs, projects, skillNotes, smaller } from '../shared/facts';
import { more } from '../shared/more';
import { link, otherVersions, text, type Page } from '../shared/page';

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

// data-solid says how the water sees something: real letters, a box with its tilt, or words under a small roof
function picture(id: string, i: number) {
  if (!sizes[id]) return '';
  const image = portfolioData.projects.find((p) => p.id === id)!.image!;
  const [w, h] = sizes[id];
  const tilt = i % 2 ? -4 : 4;
  return `<div class="photo" data-solid="box" data-tilt="${tilt}" style="--tilt:${tilt}deg"><img src="${image.src}" alt="${text(image.alt)}" width="${w}" height="${h}" loading="lazy" decoding="async"></div>`;
}
const says = (list: string[]) => `data-says="${text(list.join('|'))}"`;
const stack = (id: string) => portfolioData.projects.find((p) => p.id === id)!.stack;

const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map((name) => ({
  name,
  skills: portfolioData.skills.filter((s) => s.group === name),
}));
const skills = portfolioData.skills.map((s) => s.name);
const title = (words: string, level = 'h2') =>
  `<${level} class="big" data-solid="letters">${text(words)}</${level}>`;

const body = `
<header><nav aria-label="Main"><a href="#top">Oakar Oo</a><a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a>${to('Resume', '/resume', '')}</nav>
<button class="tap" type="button" aria-label="Open the tap" aria-pressed="false" hidden><svg viewBox="0 0 88 78" aria-hidden="true"><path class="pipe" d="M34 0h20v14h8a16 16 0 0 1 16 16v26H58V34H34z" transform="translate(-14 14)"/><path class="pipe" d="M42 64h24v8H42z"/><g class="wheel"><path d="M8 10h52" /><circle cx="34" cy="10" r="7"/></g></svg></button></header>
<main>
<canvas aria-hidden="true"></canvas>
<section id="top" ${says(skills.slice(0, 14))}>
  ${title('Oakar Oo', 'h1')}
  <div class="intro">
    <p class="lead" data-solid="roof">I build backends.</p>
    <div data-solid="roof"><p>I’m a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m looking for my next internship from June 2027.</p>
    <p class="links">${mail}${resume}${git}</p></div>
  </div>
</section>
<section id="tap" ${says(['SELECT', 'FROM', 'WHERE', 'JOIN', 'GROUPBY', 'ORDERBY', 'COMMIT'])}>
  <figure data-solid="roof">
    <blockquote>“It’s always satisfying when you see the result after you press run, like opening a tap and the water just flows out. I know this is a weird comparison, but it’s real haha.”</blockquote>
    <figcaption>Me, about SQL</figcaption>
  </figure>
</section>
<div id="projects">
${projects
  .map(
    (p, i) => `<section class="project${i % 2 ? ' flip' : ''}" id="${p.id}" ${says(stack(p.id))}>
  ${title(p.name)}
  ${picture(p.id, i)}
  <div class="words" data-solid="roof"><p class="line">${text(words[p.id].line)}</p><p>${text(words[p.id].text)}</p>${to(p.goes!, p.href!, 'button')}</div>
</section>`,
  )
  .join('\n')}
</div>
<section class="list" id="more" ${says([...smaller, ...more].map((s) => s.name))}>${title('Smaller things')}
  <ul>${[...smaller, ...more].map((s) => `<li data-solid="roof"><h3>${text(s.name)}</h3><p>${text(s.text)}</p>${s.href ? to(s.goes!, s.href, 'under') : ''}</li>`).join('')}</ul></section>
<section class="list" id="work" ${says(['Java', 'Express', 'SQLite', 'Prisma', 'KMUTT'])}>${title('Work')}
  <ol>${[...jobs, ...community].map((j) => `<li data-solid="roof"><p class="when">${text(j.when!)}</p><h3>${text(j.name)}</h3><p>${text(j.text)}</p></li>`).join('')}</ol></section>
<section class="list" id="skills" ${says(skills)}>${title('Skills')}
  ${groups.map((g) => `<h3 class="group">${text(g.name)}</h3><dl>${g.skills.map((s) => `<div data-solid="roof"><dt>${text(s.name)}</dt><dd>${text(skillNotes[s.id])}</dd></div>`).join('')}</dl>`).join('')}</section>
<section class="list" id="certificates" ${says(['ISC2', 'Google', 'Java', 'Python', 'C2'])}>${title('Certificates')}
  <ul>${certificates.map((c) => `<li data-solid="roof"><h3>${text(c.name)}</h3><p>${c.when ? `${text(c.when)}. ` : ''}${text(c.text)}</p>${c.href ? to('Verify', c.href, 'under') : ''}</li>`).join('')}</ul></section>
<section id="contact" ${says(['me@oakar.dev'])}>
  ${title('Free from June 2027')}
  <div class="end">
    <div data-solid="roof"><p class="lead">For an internship in backend, infra or DevOps.</p>
    <p>A startup where I can learn a lot sounds great, and I don’t mind any country if I can work remote.</p>
    <p class="links">${mail}${resume}${git}${to('LinkedIn', 'https://www.linkedin.com/in/oakaroo', 'button')}${to(otherVersions('water'), 'https://concepts.oakar.dev', 'button')}</p></div>
    <div class="basin" data-solid="cup" aria-hidden="true"></div>
  </div>
</section>
</main>`;

const page: Page = {
  title: 'Oakar Oo, with the tap open',
  description:
    'Backend projects by Oakar Oo. Water made of letters runs down the page and over each one.',
  bar: '#190c3f',
  fonts: ['bagel.woff2', 'onest.woff2'],
  share: {
    url: 'https://water.oakar.dev/',
    picture: '/img/card.jpg',
    alt: 'Oakar Oo in big round letters, with small letters running over them like water from a tap',
  },
  touch: '/img/touch.png',
  body,
};

export default page;
