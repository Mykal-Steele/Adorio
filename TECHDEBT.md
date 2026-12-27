# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## The other public pages still have the old look (before launch)

- Added: 2026-12-27
- Where: `src/app/(public)/`, and the old home in `src/views/Portfolio/` (all but `data/portfolio.ts`)
- What was skipped: carrying the birch look over to the other pages, a new share picture (`public/og.png` is the old one), and deleting the views this home replaced
- Why: only the home page is needed to choose between concepts
- Risk: following a link out of the home page feels like leaving the site, and old `/#section` links lead nowhere
- Fix: restyle `src/app/(public)/layout.tsx` with the birch ground, the blue and Gabarito, take a share picture of the first screen, then delete what nothing imports

## Not tried on real devices or other browsers (before launch)

- Added: 2026-12-27
- Where: `src/views/Marble/`
- What was skipped: a real phone, Safari, Firefox, a trackpad, a screen reader, and listening to the sounds in `sound.ts`
- Why: only Chromium with scripted input was at hand
- Risk: the canvas lies on the page and is moved once per frame (`frameUp` in `scene.ts`). A very fast flick on a phone can outrun its spare edge and show bare birch for a moment
- Fix: open it on an iPhone and an Android phone and flick through the page. If bare birch shows, raise `SPARE`
