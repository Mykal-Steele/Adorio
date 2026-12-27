import { portfolioData } from '../../src/views/Portfolio/data/portfolio';
import { certificates, community, jobs, projects, skillNotes, smaller } from '../shared/facts';
import { more } from '../shared/more';
import { link, otherVersions, text, type Page } from '../shared/page';
import { NARROW, tall, WIDE } from './layout';
import { shapes } from './shapes';
import { words } from './words';

const to = (label: string, href: string, kind: string) =>
  `<a class="${kind}" href="${link(href)}">${text(label)}</a>`;
const mail = to('me@oakar.dev', 'mailto:me@oakar.dev', 'button full');
const resume = to('Resume', '/resume', 'button');
const git = to('GitHub', 'https://github.com/Mykal-Steele', 'button');

// The whole picture of a project. The ones that aren't here are drawn in tiles, see shapes.ts
const sizes: Record<string, [number, number]> = {
  'nfc-attendance': [1536, 1024],
  'smartcity-financial': [1600, 874],
  adorio: [1440, 900],
  chronochunk: [2000, 1310],
  'coding-challenges': [1440, 900],
  uniloom: [1440, 900],
  'create-adorex': [1440, 1091],
  social: [1440, 900],
};
const rows = (wide: number, narrow: number) => `style="--rw:${wide};--rn:${narrow}"`;

function board(id: string) {
  if (!sizes[id]) {
    const shape = id === 'cognimax' ? 'chess' : 'sheet';
    return `<div class="board" data-shape="${shape}" ${rows(shapes[`${shape}Wide`].length, shapes[shape].length)}></div>`;
  }
  const image = portfolioData.projects.find((p) => p.id === id)!.image!;
  const [w, h] = sizes[id];
  return `<div class="board" ${rows(tall(w, h, WIDE.board), tall(w, h, NARROW.board))}><img src="${image.src}" alt="${text(image.alt)}" width="${w}" height="${h}" loading="lazy"></div>`;
}

const ant =
  '<path d="M-6-5-13-11M6-5 13-11M-6 0H-14M6 0H14M-6 5-13 12M6 5 13 12M-2-13-6-19M2-13 6-19" stroke="#6fe0ae" stroke-width="2" stroke-linecap="round" fill="none"/><ellipse cy="-11" rx="4" ry="4.4"/><ellipse cy="-3" rx="4" ry="5"/><ellipse cy="8.5" rx="6" ry="8"/>';
// Nine tiles before and after one step
function step(light: boolean) {
  const nine = (x0: number, now: boolean, col: number, turn: number) =>
    [...Array(9)]
      .map(
        (_, i) =>
          `<rect x="${x0 + (i % 3) * 38}" y="${Math.floor(i / 3) * 38}" width="35" height="35" rx="3" fill="${i === 4 && now ? '#dbd6c7' : '#24282b'}"/>`,
      )
      .join('') +
    `<g fill="#6fe0ae" transform="translate(${x0 + col * 38 + 17.5} 55.5) rotate(${turn})">${ant}</g>`;
  return `<svg viewBox="0 0 294 111" aria-hidden="true">${nine(0, light, 1, 0)}<path d="M132 55.5h26m-9-9 9 9-9 9" stroke="#b9b8b1" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${nine(183, !light, light ? 0 : 2, light ? -90 : 90)}</svg>`;
}

const groups = ['Languages', 'Web & Backend', 'Databases', 'Tools & Infra'].map((name) => ({
  name,
  skills: portfolioData.skills.filter((s) => s.group === name),
}));

const body = `
<script>document.documentElement.classList.add('live')</script>
<header><nav aria-label="Main"><a href="#top">Oakar Oo</a><a href="#projects">Projects</a><a href="#work">Work</a><a href="#skills">Skills</a><a href="#contact">Contact</a>${to('Resume', '/resume', '')}</nav></header>
<main>
<canvas aria-hidden="true"></canvas>
<section id="top">
  <h1 class="tiles name">Oakar Oo</h1>
  <div class="intro">
    <p class="lead">I build backends.</p>
    <div><p>I’m a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m looking for my next internship from June 2027.</p>
    <p class="links">${mail}${resume}${git}</p></div>
  </div>
</section>
<section id="rule">
  <div class="board" data-run ${rows(49, 49)}></div>
  <div class="words">
    <h2>Ants made this page</h2>
    <p>They only know one rule.</p>
    <figure>${step(false)}<figcaption>On a black tile, the ant turns it white and goes right.</figcaption></figure>
    <figure>${step(true)}<figcaption>On a white tile, it turns it black and goes left.</figcaption></figure>
    <p>That’s Langton’s Ant. On an empty wall it makes a mess for about 10,000 steps, and then it starts to build a bridge.</p>
    <p>I once wrote about React: “The concepts are really simple, yet you can use them to make complicated structures. I’d say it’s just like Langton’s Ant.”</p>
    <p class="play"><button class="button" type="button" hidden>Put down an ant</button><span class="count"></span></p>
    <p class="more" hidden>Or press the wall or a picture, as often as you like. They all walk on the same tiles, so they get in each other’s way.</p>
  </div>
</section>
<div id="projects">
${projects
  .map(
    (p) => `<section class="project" id="${p.id}">
  ${board(p.id)}
  <div class="words"><h2>${text(p.name)}</h2><p class="line">${text(words[p.id].line)}</p><p>${text(words[p.id].text)}</p>${to(p.goes!, p.href!, 'button')}</div>
</section>`,
  )
  .join('\n')}
</div>
<section class="list read" id="more"><h2>Smaller things I made</h2>
  <ul>${[...smaller, ...more].map((s) => `<li><h3>${text(s.name)}</h3><p>${text(s.text)}</p>${s.href ? to(s.goes!, s.href, 'under') : ''}</li>`).join('')}</ul></section>
<section class="list" id="work"><h2>Work</h2>
  <ol>${[...jobs, ...community].map((j) => `<li><p class="when">${text(j.when!)}</p><div><h3>${text(j.name)}</h3><p>${text(j.text)}</p></div></li>`).join('')}</ol></section>
<section class="list" id="skills"><h2>Skills</h2>
  ${groups.map((g) => `<h3 class="group">${text(g.name)}</h3><dl>${g.skills.map((s) => `<div><dt>${text(s.name)}</dt><dd>${text(skillNotes[s.id])}</dd></div>`).join('')}</dl>`).join('')}</section>
<section class="list" id="certificates"><h2>Certificates</h2>
  <ul>${certificates.map((c) => `<li><h3>${text(c.name)}</h3><p>${c.when ? `${text(c.when)}. ` : ''}${text(c.text)}</p>${c.href ? to('Verify', c.href, 'under') : ''}</li>`).join('')}</ul></section>
<section id="contact">
  <h2><span>I’m free from </span><span class="tiles when">June 2027</span></h2>
  <div class="intro">
    <p class="lead">For an internship in backend, infra or DevOps.</p>
    <div><p>A startup where I can learn a lot sounds great, and I don’t mind any country if I can work remote.</p>
    <p class="links">${mail}${resume}${git}${to('LinkedIn', 'https://www.linkedin.com/in/oakaroo', 'button')}${to(otherVersions('langton'), 'https://concepts.oakar.dev', 'button')}</p></div>
  </div>
</section>
</main>
<div class="guests" hidden><span></span><button type="button">Walk them back</button></div>`;

const page: Page = {
  title: 'Oakar Oo, put together by ants',
  description:
    'Backend projects by Oakar Oo, on a wall of tiles that ants turn over by one small rule.',
  bar: '#060708',
  fonts: ['k400.woff2', 'k600.woff2'],
  body,
};

export default page;
