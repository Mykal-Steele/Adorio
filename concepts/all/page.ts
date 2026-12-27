import { text, version, type Page } from '../shared/page';
import { CUTS, FIRST } from './cut';
import { groups, sites, type Site } from './sites';

const at = (host: string) => `https://${host}.oakar.dev`;
const named = (host: string) => text(sites.find((s) => s.host === host)?.name ?? host);

const tile = (host: string, i: number) => `
    <li class="c${i}"><a class="tile" href="${at(host)}" data-host="${host}">
      <span class="cut" aria-hidden="true"><i style="background-image:url(/img/${host}-name.webp)"></i></span>
      <span class="from">${named(host)}</span>
    </a></li>`;

const card = (s: Site, first: boolean) => `
      <li data-host="${s.host}"><a href="${at(s.host)}">
        <span class="shots"><img src="/img/${s.host}.webp" alt="" width="1100" height="619"${first ? '' : ' loading="lazy"'} decoding="async"><img class="phone" src="/img/${s.host}-phone.webp" alt="" width="390" height="844" loading="lazy" decoding="async"></span>
        <h3>${text(s.name)}</h3>
        <p>${text(s.line)}</p>
        <p class="where">${s.host}.oakar.dev ${version(s.host)}</p>
      </a></li>`;

const links = `<a href="https://oakar.dev">oakar.dev</a><a href="https://oakar.dev/resume">Resume</a>`;

const body = `
<header id="top">
  <h1 class="heard">Oakar Oo</h1>
  <ul class="tiles">${CUTS.map((_, i) => tile(FIRST[i], i)).join('')}
  </ul>
  <button class="again" type="button" hidden>Shuffle the letters</button>
  <div class="who">
    <p class="big">I build backends, and I’ve made my portfolio ${sites.length} times. Each letter up there is from a different one. They all have the same projects, so open the one you like.</p>
    <div>
      <p>I’m a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m free for my next internship from June 2027.</p>
      <p class="links">${links}<a href="mailto:me@oakar.dev">me@oakar.dev</a><a href="https://github.com/Mykal-Steele">GitHub</a><a href="https://www.linkedin.com/in/oakaroo">LinkedIn</a></p>
    </div>
  </div>
</header>
<div class="bar" hidden>
  <a class="mini" href="#top" aria-label="Back to the top"><i class="first"></i><i class="last"></i></a>
  <p class="links">${links}<a href="mailto:me@oakar.dev">Mail</a></p>
</div>
<main>${groups
  .map(
    (g, n) => `
  <section>
    <h2>${text(g.title)}</h2>
    <ol>${sites
      .filter((s) => s.group === g.key)
      .map((s, i) => card(s, n === 0 && i < 2))
      .join('')}
    </ol>
  </section>`,
  )
  .join('')}
</main>
<footer>concepts.oakar.dev ${version('all')}</footer>`;

const page: Page = {
  title: 'Every version of Oakar Oo’s portfolio',
  description: 'One portfolio, made several ways. Same projects in each, so pick the one you like.',
  bar: '#e9ecef',
  fonts: ['instrument.woff2'],
  share: {
    url: 'https://concepts.oakar.dev/',
    picture: '/img/card.jpg',
    alt: 'Oakar Oo, spelled with a letter from seven versions of my portfolio',
  },
  touch: '/img/touch.png',
  body,
};

export default page;
