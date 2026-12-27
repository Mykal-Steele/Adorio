# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## Not tried on real devices or other browsers (before launch)

- Added: 2026-12-27
- Where: `src/views/Vending/`
- What was skipped: a real phone, Safari, Firefox, a screen reader
- Why: only Chromium on this laptop was at hand
- Risk: Safari may handle the page snapping under a finger, `gl_FragDepth` with a multisampled target, or a wheel push differently
- Fix: open the page on an iPhone, an Android phone and Firefox, swipe through all of it, tear a packet by hand, and listen to it with VoiceOver

## The machine is drawn again on every frame of the first page

- Added: 2026-12-27
- Where: `src/views/Vending/stage.ts`, `front` in `draw`
- What was skipped: letting the rain rest after a while
- Why: only the rain and the cat are drawn there, everything else is a picture
- Risk: a phone left open on the first page keeps its graphics chip a little busy
- Fix: stop the rain after about a minute without a touch and start it again with the next one

## Hardly any room on a 320 px wide window

- Added: 2026-12-27
- Where: `src/views/Vending/vending.module.css`, the skills
- What was skipped: a layout for windows under 360 by 640
- Why: hardly any phone is that small now
- Risk: the last link under a skill touches the keys
- Fix: show at most five projects per skill there

## The still pictures are made by hand

- Added: 2026-12-27
- Where: `public/vending/still.webp`, `public/vending/still-phone.webp`
- What was skipped: a script in the repo that renders them again
- Why: they change only when the machine or the camera does
- Risk: the picture shown while loading stops matching the machine after a change
- Fix: open the page at 1600 by 900 and at 390 by 844, hide everything in `main` but the canvas, and save a screenshot of each as webp

## The old home page is still in the code

- Added: 2026-12-27
- Where: `src/views/Portfolio/` (everything except `data/portfolio.ts`)
- What was skipped: deleting the views the new home page replaced
- Why: the projects, skills and certificates pages still use parts of them
- Risk: dead code, and links to `/#section` on the old home that no longer lead anywhere
- Fix: find what `src/app/(public)` still imports, delete the rest, and point old section links at the packets

## Projects, skills and certificates pages still have the old look (before launch)

- Added: 2026-12-27
- Where: `src/app/(public)/`
- What was skipped: carrying the machine's look over to the other public pages
- Why: only the home page is needed to choose between concepts
- Risk: following a link out of the home page feels like leaving the site
- Fix: restyle `src/app/(public)/layout.tsx` with the same black, amber and font

## Nobody has listened to the sound (before launch)

- Added: 2026-12-27
- Where: `src/views/Vending/sound.ts`
- What was skipped: hearing the motor, the thud, the tearing foil and the purr
- Why: the test browser is muted, so only the code path was checked
- Risk: too loud or too harsh, and it's on from the first press
- Fix: buy a packet, open it and stroke the cat with headphones and with laptop speakers, then set `out.gain`
