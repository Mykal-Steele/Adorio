# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## The older pages have no way back to this front page
- Added: 2026-12-27
- Where: /social, /coding, /hosting, /rygame, linked from src/views/Guess/content.ts
- What was skipped: giving those pages the new look and a link home
- Why: only the front page is up for choosing now
- Risk: somebody who opens Social or Coding Challenges lands in the old design and has to use Back
- Fix: once a design is picked, move the shared header and colours over to those routes

## The scenes on the board can't be played with the keyboard

- Added: 2026-12-27
- Where: `src/views/Guess/hands.ts`, `Board` in `src/views/Guess/board.ts`
- What was skipped: a way to press the board without a mouse or a finger (only the rhythm game takes keys, after a first press)
- Why: every scene also plays by itself, and the story beside it says the same thing in words
- Risk: someone with a keyboard only misses the extra play, no facts
- Fix: make the board focusable, let Enter press the spot that matters most in each scene, and say the result in a live region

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
