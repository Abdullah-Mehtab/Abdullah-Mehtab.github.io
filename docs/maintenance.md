# Site Maintenance

This repository is served directly from the GitHub Pages root. Keep the public HTML entry points in the repository root unless the Pages deployment mode is changed in a separate migration.

## Protected Public URLs

Do not move these without adding redirects or updating the deployment strategy:

- `/`
- `/index.html`
- `/projects.html`
- `/cv.html`
- `/todo.html`
- `/cyber-sentinel.html`
- `/admin.html`
- `/play/`
- `/classic/`
- `/Abdullah-Mehtab-Master-CV.pdf`
- `/Abdullah-Mehtab-Cyber-CV.pdf`
- `/robots.txt`
- `/sitemap.xml`

## Directory Roles

- `assets/`: shared CSS, JavaScript, images, and public browser config for the root site.
- `play-src/`: source for the Vite-built Portfolio Drive experience.
- `play/`: deployed `/play/` runtime files. `play/game-assets/` is build output that GitHub Pages serves.
- `play-assets/`: local asset generation and validation tools for Portfolio Drive.
- `classic/`: archival version of the older site, retained so `/classic/` links keep working.
- `supabase/`: local Supabase schema, migrations, config, and edge function source.
- `docs/`: maintenance notes. Only this file is tracked; the audits and history files beside it are git-ignored working notes and never ship.

## The Home Page

Every word on it is in `index.html`.

- **The timeline** has one line for each entry, the oldest first. To add one, copy a line and change its date and its words.
- **A new job** is an edit of three places: the first screen, the last line of the timeline, and `cv.html`. `npm test` fails while they disagree.
- **The list on the fridge** is read from `todo.html`, so nothing has to be done here when that list changes.
- **The house** beside the words is drawn by `assets/js/scene/home/` from the files in `assets/models/home/`. The scripts that make those are in `assets/models/_source/home/`, with a README.
- **Who gets the house** is said once, in the `media` attribute of `home-house.css` in `index.html`: wide windows, and upright ones like a phone's. In a low window that is not wide (a phone on its side), without a script, without WebGL, without a graphics card or on a phone that saves data the page is only its words, laid out by `home.css`, and downloads none of the house.
- **On a phone** the picture is the upper part of the window and the words go by under it. The layout is the last part of `home-house.css`, the camera's views are `UPRIGHT` in `assets/js/scene/home/plan.js`. New words need nothing else: how long the camera stays follows from how long they are. A line that is much longer than the ones there may not fit under the picture, and `npm test` says so.
- **On a weak computer** the picture of the house gets lighter by itself until it moves evenly: fewer hairs on the cat, then fewer dots. Where nothing helps the page gives the house up and stays at the words that were being read. All of that is decided in `assets/js/scene/home/pace.js`.
- **A room picked** from the picture of the house is a link to that part of the page (`#study`, `#garage`), and the camera flies there. The button beside the room opens the page that belongs to it.
- **Play as Cassie** is the button on that picture: a click hands the cat to the visitor. The game is in `assets/js/scene/home/play/` and its models in `assets/models/home/play/`; nothing of it is fetched before somebody goes for that button. What she can open and where she can nap are two lists at the top of `play.js` there (`PLACES`, `NAPS`). A page that gets another address needs it changed in that list too.
- **Two pictures show the page itself**: `home-house.webp` stands in for the house where it is not drawn, and `share-home.jpg` goes with a shared link. Both are in `assets/images/optimized/`. Take them again after a change that shows in them; `assets/images/source/README.md` says how.

## Checks Before Updating

Run these before pushing structural or asset changes:

```powershell
npm test
npm run play:build
```

`npm test` drives a browser for most of its checks. On Windows it uses only the browser named in the `CHROME_PATH` environment variable and never searches the system, so it cannot take over the Chrome you are using. Point `CHROME_PATH` at a Chrome kept for testing, such as chrome-headless-shell. CI installs chrome-headless-shell build 156.0.8078.80 (see `.github/workflows/validate-site.yml`); use the same build locally, because several film checks measure pixels and two builds of Chrome draw the same scene differently. Without it the run fails and says so, because a run that measured none of the browser checks is not a pass.

To see every check and what it guarantees, or to run a few by name while working on one area:

```powershell
node tools/check-site.mjs --list
node tools/check-site.mjs --only=checkDashes,checkThemes
```

A run with `--only` ends by saying how many checks did not run. It is never a substitute for `npm test`.

Each check is named with its time as it ends, so a run that is cut short still says how far it got.

To see where a run's time went, add `--timings`. It ends with one line per check: its total, the browsers it started, the pages it loaded, the pictures it took, and what is left for scrolling and waiting.

GitHub's machines have no graphics card, so there the processor paints the films and the house on the home page, and painting is most of what a check of them costs. A film or a home page opened by a check therefore works out every frame but paints one only when a picture is taken of it, or when the check draws it with `chapterFilm.render()`: see `givePaintingSwitch` in `tools/check-site.mjs`. A check that is about a film running opens its page with `painted: true`.

GitHub stops a job after six hours, so six machines share the checks there. `CHECK_SITE_SHARE=0/6` runs the first of six shares. The `machine` list in `.github/workflows/validate-site.yml` says how many there are: a longer list makes each share smaller. A machine that takes three hours is stopped, and its log says how long each check took.

The browser checks run several at once, each in its own process: one lane for every three processor threads, four at most, so four on a twelve thread machine and one on a four thread machine. `--lanes=1` runs them one at a time, and `--lanes=3` or any other number sets it by hand. The report is the same either way, in the checks' listed order.

Every check carries a fault: one deliberate break of the thing it guards, served to the check in place of the real file, which is never edited. To see that a check can still fail, or after adding one:

```powershell
node tools/check-site.mjs --prove --only=checkPageChrome
```

It passes the check on the site as it is, then on its fault, and prints `caught` or `NOT CAUGHT`. A check added without a fault prints `NOT PROVEN` and fails the run. `--prove` with no `--only` does this for every check and takes far longer than `npm test`.

The header, footer and truck strip are copied into every page. Change one on every page in the same edit; `checkPageChrome` fails on a page left behind.

For visual spot checks, run:

```powershell
npm run check:screenshots
```

Screenshots are written under `.codex-tmp/site-screenshots/`, which is ignored. The directory name predates the
current tooling and is kept only because `tools/check-site.mjs` still writes there.

## Cleanup Rules

- Keep live PDFs in root while public pages link to them. Their paths are deliberately versionless; the version lives in each link's `download` attribute so the saved file still names it. Updating a CV means replacing the file and bumping that attribute together.
- Remove local preview logs, archives, dependency folders, and one-off exports from the working copy instead of committing them.
- Update `sitemap.xml` and `robots.txt` whenever public URL policy changes.
