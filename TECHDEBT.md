# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## The old home page is still in the code
- Added: 2026-12-27
- Where: `src/views/Portfolio/` (everything except `data/portfolio.ts`)
- What was skipped: deleting the views the new home page replaced
- Why: the projects, skills and certificates pages still use parts of them
- Risk: dead code, and links to `/#section` on the old home that no longer lead anywhere
- Fix: find what `src/app/(public)` still imports, delete the rest, and point old section links at the new stops

## Projects, skills and certificates pages still have the old look (before launch)
- Added: 2026-12-27
- Where: `src/app/(public)/`
- What was skipped: carrying the lamp and wires over to the other public pages
- Why: only the home page is needed to choose between concepts
- Risk: following a link out of the home page feels like leaving the site
- Fix: restyle `src/app/(public)/layout.tsx` with the same dark wall, font and links, and give a project page the lamp's round light behind its pictures

## Not tried on real devices or other browsers (before launch)
- Added: 2026-12-27
- Where: `src/views/Tangle/`
- What was skipped: a real phone, Safari, Firefox, a screen reader
- Why: only Chromium on this laptop was at hand
- Risk: `textureLod` and a multisampled shadow texture need WebGL 2, and Safari is the most likely to differ
- Fix: open the page on an iPhone, an Android phone and Firefox, turn all twelve stops, open one story, and listen to it with VoiceOver

## Nobody has listened to the sound (before launch)
- Added: 2026-12-27
- Where: `src/views/Tangle/sound.ts`
- What was skipped: hearing the plucked wires and the box's two beeps
- Why: the test browser is muted, so only the code path was checked
- Risk: too loud, too harsh, or out of tune. It's off until someone turns it on
- Fix: turn it on with headphones, strum all 27 wires slowly and fast, then open the check-in box

## The wires are moved on the main thread
- Added: 2026-12-27
- Where: `src/views/Tangle/scene.ts`, `moveWires` and `shapeWires`
- What was skipped: moving the 2,592 points in a shader or a worker
- Why: it holds 60 frames a second on a laptop with room to spare
- Risk: an old phone may drop frames. Sharpness goes down first, the number of points doesn't
- Fix: measure on a slow phone, and if needed drop `POINTS` to 64 there
