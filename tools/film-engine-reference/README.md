# The film engine's reference copy

`engine.js` and `kit.js` here are byte-for-byte copies of `assets/js/scene/engine.js` and `assets/js/scene/kit.js` as they were at commit `108667d5` (2026-12-23). No page loads them.

## What they are for

Every film page is drawn by the same two files, so one edit to them can change films nobody was working on. `checkFilmEngineMatchesReference` in `tools/check-site.mjs` draws each film with the live engine, draws it again with these copies, and fails if any pixel differs. It runs in `npm test`.

A look option that is added to the engine and left off by default must pass this check. That is what it was made for.

Changing one film's own scenes, words or styles does not trip it: both drawings use the same ones.

## When to replace them

Only when a change to the engine or the kit is meant to alter how the films look, and the owner has seen the result and approved it. Copy both live files here in the same commit, change the commit named above, and say in the commit message what changed on screen.
