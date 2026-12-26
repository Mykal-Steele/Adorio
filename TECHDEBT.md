# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## The other public pages still have the old look (before launch)

- Added: 2026-12-27
- Where: `src/app/(public)/`, and the old home in `src/views/Portfolio/` (all but `data/portfolio.ts`)
- What was skipped: carrying the two circles over to the other pages, a new share picture (`public/og.png` is the old one), and deleting the views this home replaced
- Why: only the home page is needed to choose between concepts
- Risk: following a link out of the home page feels like leaving the site, and old `/#section` links lead nowhere
- Fix: restyle `src/app/(public)/layout.tsx` with these colours and fonts, make a share picture of the name with its eyes, then delete what nothing imports. Karla and Playfair stopped preloading in `src/app/fonts.ts`, so turn that back on if the other pages keep them.

## Not tried on real devices or other browsers (before launch)

- Added: 2026-12-27
- Where: `src/views/Oo/`
- What was skipped: a real phone, Safari, Firefox, a trackpad, a screen reader, and listening to the sounds in `sound.ts`
- Why: only Chromium with scripted input was at hand, and nobody was awake to listen
- Risk: Safari's moving toolbars change the height the drawings are laid out for, and a trackpad's long glide can fight with the drift to the next stop (`settle` in `Oo.tsx`)
- Fix: open it on an iPhone and an Android phone, put the card on the reader, turn the dial, scroll to the end and back, then do the same with a trackpad

## Skill names are small on small phones

- Added: 2026-12-27
- Where: `sets.words` in `src/views/Oo/roles.ts`, `.cloud button` in `oo.module.css`
- What was skipped: names at 14 px or more and 44 px high everywhere. They shrink until all 23 fit inside the circles: 15 px at 390x844, about 11 px at 375x667, about 10 px at 320x568.
- Why: the circles are the point of the drawing, and 23 names is a lot for a small one
- Risk: hard to read and easy to press the wrong one on an old, small phone
- Fix: show fewer names there, with the rest in the story line, or let the circles zoom when touched
