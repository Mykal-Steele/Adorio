# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## A short stutter right after loading

- Added: 2026-12-27
- Where: `src/views/Crane/scene.ts`
- What was skipped: splitting up the first drawing of the harbour
- Why: new concepts come first, this one gets it when it's picked
- Risk: about 300 ms in which the page doesn't answer
- Fix: compile the materials with `compileAsync` while the still picture is up and swap after that

## The other public pages still have the old look (before launch)

- Added: 2026-12-27
- Where: `src/app/(public)/`, and the old home in `src/views/Portfolio/` (all but `data/portfolio.ts`)
- What was skipped: carrying the port over to the other pages, a new share picture (`public/og.png` is the old one), and deleting the views this home replaced
- Why: only the home page is needed to choose between concepts
- Risk: following a link out of the home page feels like leaving the site, and old `/#section` links lead nowhere
- Fix: restyle `src/app/(public)/layout.tsx` with the same ground colour, cream menu and Barlow, take a share picture of the port, then delete what nothing imports

## Not tried on real devices or other browsers (before launch)

- Added: 2026-12-27
- Where: `src/views/Crane/`
- What was skipped: a real phone, Safari, Firefox, a trackpad, a screen reader, and listening to the sounds in `sound.ts`
- Why: only Chromium with scripted input was at hand, and nobody was awake to listen
- Risk: Safari's moving toolbars change the height the words are laid out for, and a trackpad's long glide can fight with the drift to the next stop (`settle` in `Crane.tsx`)
- Fix: open it on an iPhone and an Android phone, carry the container, scroll to the end and back, then do the same with a trackpad

## The stills have to be taken again by hand

- Added: 2026-12-27
- Where: `public/port/first.webp`, `public/port/first-phone.webp`
- What was skipped: a script in the repo that takes them
- Why: they only change when the first view changes
- Risk: after a change to the port or the first camera view, the page starts with the old picture and jumps to the new one
- Fix: open the built page at 1600x900 and at 390x664 (twice the pixels), hide the words and the menu, take a screenshot in the first second, save as webp around quality 65
