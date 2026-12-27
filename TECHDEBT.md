# Tech debt

Newest first. Entries marked **before launch** have to be done before this goes live.

## You have to buy a packet to see a project

- Added: 2026-12-27
- Where: `src/views/Vending/`
- What was skipped: a version where scrolling alone shows all the work
- Why: new concepts come first, this one gets it when it's picked
- Risk: a visitor who only scrolls sees one machine and leaves without seeing a project
- Fix: put a normal column of text beside the machine with one section per project, its photos and links in the text, and let the camera go to that packet while you scroll. Buying, tearing and shaking stay as extras on the picture. Skills, work and certificates get sections too. Home, Back and a named Next stay in one fixed place

## The street is drawn again on every frame

- Added: 2026-12-27
- Where: `src/views/Vending/scene.ts`
- What was skipped: drawing only when something moves
- Why: new concepts come first, this one gets it when it's picked
- Risk: 53,361 draw calls in two seconds with nobody touching it, so phones get hot and older laptops stutter
- Fix: let the rain stop after a few quiet seconds, then skip the draw until the page scrolls or the pointer moves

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

## Not tried on real devices or other browsers (before launch)

- Added: 2026-12-27
- Where: `src/views/Vending/`
- What was skipped: a real phone, Safari, Firefox, a screen reader
- Why: only Chromium on this laptop was at hand
- Risk: iPhones ask for permission before a page may feel a shake, so shaking the stuck packet free only works on Android. Tapping works everywhere
- Fix: open the page on an iPhone, an Android phone and Firefox, buy a packet, tear it by hand, sit down, and listen to it with VoiceOver

## Nobody has listened to the sound (before launch)

- Added: 2026-12-27
- Where: `src/views/Vending/sound.ts`
- What was skipped: hearing the motor, the thud, the tearing foil and the purr
- Why: the test browser is muted, so only the code path was checked
- Risk: too loud or too harsh, and it's on from the first press
- Fix: buy a packet, open it and stroke the cat with headphones and with laptop speakers, then set `out.gain`

## The still pictures are made by hand

- Added: 2026-12-27
- Where: `public/vending/`, `still` in `src/views/Vending/scene.ts`
- What was skipped: a script in the repo that renders them again
- Why: they change only when the machine does
- Risk: the picture shown while loading stops matching the machine after a change
- Fix: in dev, save `window.machine.still(true)` as `night` and `night-phone`, and `still()` on a phone as `night-phone-still`, all as webp
