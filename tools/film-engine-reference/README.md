# The film engine's reference copy

`engine.js`, `kit.js` and `lit.js` here are byte-for-byte copies of the files of the same names in `assets/js/scene/`, as they were in the commit that last changed this folder (`git log -1 -- tools/film-engine-reference`). No page loads them.

## What they are for

Every film page is drawn by the same files, so one edit to them can change films nobody was working on. `checkFilmEngineMatchesReference` in `tools/check-site.mjs` draws each film with the live engine, draws it again with these copies, and fails if any pixel differs. It runs in `npm test`.

A look option that is added to the engine and left off by default must pass this check. That is what it was made for.

Changing one film's own scenes, words or styles does not trip it: both drawings use the same ones.

## When to replace them

Only when a change to the engine, the kit or the lit look is meant to alter how a film looks, or adds an option that a film now turns on, and the owner has seen the result and approved it. First run the check against the old copies for the films that were not meant to change. Then copy the live files here in the same commit, and say in the commit message what changed on screen.
