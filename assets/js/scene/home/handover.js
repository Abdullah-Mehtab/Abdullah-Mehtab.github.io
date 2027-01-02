// ABOUTME: The button that hands Cassie over to the visitor: "Play as Cassie", there as soon as she is. The game behind it is in play/.
// ABOUTME: Whoever only reads the page fetches none of it. The game sets out when somebody goes for the button, and waits for the click.
const STYLE = new URL("../../../css/home-play.css", import.meta.url).href, STAYS = 120;          // so many milliseconds the pointer has to stay on the button: one that only passes over it asks for nothing

// Every script of the game. A browser notes a script that did not arrive as missing for as long as the page is open, and an import of it fails again at once. A file that is only fetched can be asked for again, and the import then finds it in the browser's own store.
// Asked for one by one they would also wait for each other. tools/check-site.mjs notices when one is missing here.
const SCRIPTS = ["play", "answers", "birds", "bodies", "chalk", "city", "clatter", "cloth", "company", "cuddles", "drink", "errands", "eye", "gestures", "haunts", "holes", "hunt", "kin", "kin-aside", "leap", "minds", "mouse", "other", "passing", "perches", "poses", "press", "prints", "probes", "reach", "relit", "roam", "rounds", "scratch", "scurry", "shades", "shadow", "sized", "slows", "solid", "solid-aside", "spills", "street-sounds", "stride", "swat", "swings", "things", "topple", "trails", "upright", "voices", "water", "whole"];
const scripted = () => Promise.all(SCRIPTS.map(async (name) => { const answer = await fetch(new URL(`./play/${name}.js`, import.meta.url)); if (!answer.ok) throw new Error(`play/${name}.js: ${answer.status}`); await answer.arrayBuffer(); })).then(() => import("./play/play.js"));

// Under this name play.js writes down where she is when nobody looks at the page any more. A browser that needs memory throws such a page away and loads it anew when somebody comes back, and then the game goes on from there.
export const KEPT = "cassie-was-here"; const wasHere = () => { try { const kept = sessionStorage.getItem(KEPT); sessionStorage.removeItem(KEPT); return document.wasDiscarded && kept ? JSON.parse(kept) : null; } catch { return null; } };
const FAILED = "Did not load. Try again";
let sheet = null; const styled = () => { sheet ??= new Promise((done, fail) => { const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: STYLE }); link.onload = () => done(); link.onerror = () => { link.remove(); sheet = null; fail(new Error("home-play.css did not arrive")); }; document.head.append(link); }); return sheet; };

// hands: what the game needs of the page (tour.js).
export function handOver(hands) {
  let left = wasHere(); const INVITES = left ? "Go on as Cassie" : "Play as Cassie", button = Object.assign(document.createElement("button"), { type: "button", className: "play-as", textContent: INVITES }), says = (words, waits) => { button.textContent = words; button.disabled = waits; }; document.body.append(button);
  let coming = null, game = null, stays = 0, over = false;
  // Everything the game is made of. What fails is asked for again at the next click.
  const ready = () => { coming ??= Promise.all([scripted(), styled()]).then(async ([{ load, play }]) => { const all = await load(hands); return (after) => { const from = left; left = null; return play(hands, all, after, from); }; }); coming.catch(() => { coming = null; }); return coming; };
  // While the button is hidden the page has no room for its house, as on a phone that was turned on its side after the click. The game does not begin there, and everything that has come is there for the next click.
  const rests = () => { if (button.hidden) says("Play as Cassie", false); return over || button.hidden; };
  button.addEventListener("pointerenter", () => { clearTimeout(stays); stays = setTimeout(ready, STAYS); }); button.addEventListener("pointerleave", () => clearTimeout(stays));
  button.addEventListener("click", async ({ detail }) => {
    if (game) return; says("One moment", true);
    try {
      const start = await ready(); if (rests()) return;
      // The mouse is only taken once everything is there. A browser may refuse it by then: play.js asks for a click in that case, and she can be looked at by dragging as well.
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) try { await document.body.requestPointerLock?.(); } catch { /* see above */ }
      if (rests()) { document.exitPointerLock?.(); return; } game = start(() => {
        // Whoever began with the keyboard goes on there. After a click the button would only keep the keys from the old computer in the bedroom.
        game = null; says("Play as Cassie", false); if (!detail) button.focus({ preventScroll: true });
      });
    } catch (problem) { document.exitPointerLock?.(); says(FAILED, false); setTimeout(() => { if (button.textContent === FAILED) says("Play as Cassie", false); }, 4000); console.error("Cassie could not be handed over:", problem); }
  });
  return { hide(away) { button.hidden = away; }, standAt(stop) { button.dataset.at = stop; }, end() { over = true; button.remove(); } };
}
