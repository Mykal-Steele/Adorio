import { text, type Page } from '../shared/page';
import { sites } from './sites';

const body = `
<header>
  <h1>Oakar Oo</h1>
  <div>
    <p>I build backends, and I’ve made my portfolio more than once. Every version has the same projects, so open the one you like.</p>
    <p>I’m a third-year Computer Science student at KMUTT in Bangkok and a software engineer intern at Issa Compass. I’m free for my next internship from June 2027.</p>
    <p class="links"><a href="https://oakar.dev">oakar.dev</a><a href="https://oakar.dev/resume">Resume</a><a href="mailto:me@oakar.dev">me@oakar.dev</a></p>
  </div>
</header>
<main>
  <ol>${sites
    .map(
      (s, i) => `
    <li><a href="https://${s.host}.oakar.dev">
      <span class="shots"><img src="/img/${s.host}.webp" alt="" width="1100" height="619"${i > 1 ? ' loading="lazy"' : ''} decoding="async"><img class="phone" src="/img/${s.host}-phone.webp" alt="" width="390" height="844" loading="lazy" decoding="async"></span>
      <h2>${text(s.name)}</h2>
      <p>${text(s.line)}</p>
      <p class="where">${s.host}.oakar.dev${s.heavy ? ' <span class="heavy">3D, best on a laptop</span>' : ''}</p>
    </a></li>`,
    )
    .join('')}
  </ol>
</main>`;

const page: Page = {
  title: 'Every version of Oakar Oo’s portfolio',
  description: 'One portfolio, made several ways. Same projects in each, so pick the one you like.',
  bar: '#e9ecef',
  fonts: ['instrument.woff2'],
  body,
};

export default page;
