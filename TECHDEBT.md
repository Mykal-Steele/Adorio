# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## The first picture is only a dark square (before launch)

- Added: 2026-12-28
- Where: `public/ant/still.webp`, `public/ant/still-phone.webp`
- What was skipped: pictures of the first page, shown until the box is drawn
- Why: the work stopped for the night
- Risk: until the drawing is ready the right half of the first page is plain dark
- Fix: photograph the first page of a build without its words, at 1600x900 and 390x844, and save them there

## Speed and scroll feel of the new version aren't measured (before launch)

- Added: 2026-12-28
- Where: `src/views/Ant/scene.ts`, `src/views/Ant/hand.ts`
- What was skipped: frame times and the trackpad checks on a computer with a real graphics chip
- Why: the laptop was short on memory, and the Dell draws in software
- Risk: a page turn can stutter on a weak computer without anyone having seen it
- Fix: run `turn-speed`, `handover`, `pages`, `throw` and `past` from the research folder's `rig/` against a build

## On a phone held sideways the words scroll on their own

- Added: 2026-12-28
- Where: `src/views/Ant/ant.module.css` (the 480px rule)
- What was skipped: a layout that shows all the words at that height
- Why: hardly anyone reads a portfolio that way, and there's no room for both
- Risk: some words are only seen after scrolling inside the column
- Fix: show the first paragraph and the button there, with the rest behind a press

## The other public pages still have the old look (before launch)

- Added: 2026-12-27
- Where: `src/app/(public)/`, and the old home in `src/views/Portfolio/` (all but `data/portfolio.ts`)
- What was skipped: carrying the box's look over to the other pages, a new share picture (`public/og.png` is the old one), and deleting the views this home replaced
- Why: only the home page is needed to choose between concepts
- Risk: following a link out of the home page feels like leaving the site, and old `/#section` links lead nowhere
- Fix: restyle `src/app/(public)/layout.tsx` with the dark ground, the yellow and Bricolage, take a share picture of the box, then delete what nothing imports

## Not tried on real devices or other browsers (before launch)

- Added: 2026-12-27
- Where: `src/views/Ant/`
- What was skipped: a real phone, Safari, Firefox, a trackpad, a screen reader, and listening to the sounds in `sound.ts`
- Why: only Chromium with scripted input was at hand
- Risk: Safari's moving toolbars change the height the words are laid out for, and a trackpad may need more or less of a push than was planned (`WEIGHT` in `hand.ts`)
- Fix: open it on an iPhone and an Android phone, scroll to the end and back, tap to send the ant somewhere, then do the same with a trackpad
