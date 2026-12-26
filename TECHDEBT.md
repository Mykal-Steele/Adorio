# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## The other public pages still have the old look (before launch)

- Added: 2026-12-27
- Where: `src/app/(public)/`, and the old home in `src/views/Portfolio/` (all but `data/portfolio.ts`)
- What was skipped: carrying the board over to the other pages, and deleting the views this home replaced
- Why: only the home page is needed to choose between concepts
- Risk: following a link out of the home page feels like leaving the site, and old `/#section` links lead nowhere
- Fix: restyle `src/app/(public)/layout.tsx` with the green, the white type and the same fonts, then delete what nothing imports

## Not tried on real devices or other browsers (before launch)

- Added: 2026-12-27
- Where: `src/views/Guess/`
- What was skipped: a real phone, Safari, Firefox, a trackpad and a screen reader
- Why: only Chromium with a scripted mouse was at hand
- Risk: a real hand or a trackpad moves differently from the test hand, so the knight may be right less often than in the tests
- Fix: let three people use it with a mouse and a trackpad, compare the score with `rig/guess-hand.mjs`, then tune `SOON`, `RATE` and `heading` in `mind.ts`
