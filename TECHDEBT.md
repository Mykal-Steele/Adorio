# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## The first two seconds are stuck

- Added: 2026-12-27
- Where: `src/views/Break/scene.ts`
- What was skipped: splitting up the work done at the start
- Why: new concepts come first, this one gets it when it's picked
- Risk: the page doesn't answer for about 1.8 seconds after the words show
- Fix: build only the machine that's on screen, make the others one at a time when the page is idle, and compile the materials with `compileAsync`

## Scrolling alone hasn't been checked

- Added: 2026-12-27
- Where: `src/views/Break/`
- What was skipped: a run with only the scroll wheel that ticks off each project, job, skill and link
- Why: new concepts come first, this one gets it when it's picked
- Risk: something could be reachable only by playing with a machine
- Fix: write the same check the Guess site has and fix what it misses

## Without WebGL you can read everything and break nothing

- Added: 2026-12-27
- Where: `src/views/Break/Break.tsx` (`flat`), `src/views/Break/break.module.css` (`[data-flat]`)
- What was skipped: a drawn version of the machines for browsers without WebGL
- Why: the words, pictures and links all still show, and the machines need the 3D table
- Risk: a visitor without a working graphics card misses the best part of the page
- Fix: draw each machine once to a still picture and put it in its `[data-spot]`, with the buttons changing the text

## The other public pages still have the old look (before launch)

- Added: 2026-12-27
- Where: `src/app/(public)/`, and the old home in `src/views/Portfolio/` (all but `data/portfolio.ts`)
- What was skipped: carrying the table over to the other pages, and deleting the views this home replaced
- Why: only the home page is needed to choose between concepts
- Risk: following a link out of the home page feels like leaving the site, and old `/#section` links lead nowhere
- Fix: restyle `src/app/(public)/layout.tsx` with the same wood, cream and fonts, then delete what nothing imports

## Not tried on real devices or other browsers (before launch)

- Added: 2026-12-27
- Where: `src/views/Break/`
- What was skipped: a real phone, Safari, Firefox, a screen reader, and hearing the sound
- Why: only a muted Chromium on this laptop was at hand
- Risk: sound could be too loud (it starts with the first press), and an older phone may drop below 30 frames a second
- Fix: walk the whole table on an iPhone, an Android phone and Firefox, listen with VoiceOver, then set the volume in `sound.ts`
