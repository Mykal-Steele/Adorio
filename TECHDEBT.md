# Tech debt

What was skipped in the light versions (`concepts/`), and how to fix it.

## Only looked at in Chromium

- Added: 2026-12-27
- Where: every folder in concepts/
- What was skipped: a look in Safari and Firefox, and on a real iPhone
- Why: only Chromium is set up in the hidden test browser
- Risk: scroll-driven animation, mix-blend-mode and text-wrap differ between browsers. The pages have a fallback for scroll timelines, but nobody has seen it run
- Fix: open each page in Firefox and on an iPhone, scroll from top to bottom, press every button once

## These pages aren't part of the main site's checks

- Added: 2026-12-27
- Where: concepts/build.js, **tests**/unit/{takesTime,inksPage,allPage,requestLine,minuteFilm,shouldPage,everyonePage,linesPage,closerPage,panelsPage,panelsDraw,trueStories,hand,tldrText,tldrPage,langtonAnt,langtonGuests,langtonPage,waterFlow,waterPage,versions}.test.js
- What was skipped: a CI job that builds the pages and runs their tests
- Why: the branch isn't merged, and the build runs on Bun while CI's list is made for the main site
- Risk: a change to portfolio.ts can break a page here without anyone noticing
- Fix: add a job that runs `bun concepts/build.js` and `bun test` on these files
