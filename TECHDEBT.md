# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## The way through the box is worked out in the browser on every visit

- Added: 2026-12-27
- Where: `src/views/Ant/place.ts` (`plan`), `src/views/Ant/camera.ts` (`createCamera`)
- What was skipped: working out the trail and the camera's leash once, at build time
- Why: the box still changes while the concept is being made
- Risk: about a quarter of a second of blocked page on a laptop before the first picture, and more on a slow phone
- Fix: write the trail's points, directions and marks to a JSON file in a build step, load that in `plan`, and keep the tests on the code that makes it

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
- Risk: Safari's moving toolbars change the height the words are laid out for, and a trackpad's long glide can fight with the drift to the next stop (`settle` in `Ant.tsx`)
- Fix: open it on an iPhone and an Android phone, scroll to the end and back, tap to walk, then do the same with a trackpad
