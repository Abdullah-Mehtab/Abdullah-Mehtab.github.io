// ABOUTME: The visitor's pointer, smacked away by the cat: the real one is hidden and a drawn hand tumbles out of the window from where it was. A second and a half later the real one is back.
// ABOUTME: Whatever on the page follows the pointer follows the drawn one meanwhile: the cursor trail, and her eyes.
const HAND = '<svg viewBox="0 0 24 28" width="26" height="30" aria-hidden="true"><path d="M8.2 15.2V3.6a2 2 0 0 1 4 0v7.2c.2-1.5 3.6-1.5 3.7.4v.5c.3-1.3 3.4-1.2 3.5.6v.7c.4-1 2.8-.8 2.8 1v5.2c0 4.6-2.2 7.6-6.6 7.6h-2.5c-2.7 0-4.3-1-5.7-3.3L2.7 16.8c-1-1.8 1.2-3.3 2.6-1.9z" fill="#fff" stroke="#16181d" stroke-width="1.5" stroke-linejoin="round"/><path d="M12.2 11v4M15.9 12v3M19.4 13v2.4" fill="none" stroke="#16181d" stroke-width="1.1" stroke-linecap="round"/></svg>';
const PULL = 2700, AWAY = 1500;         // how fast it falls, in pixels a second every second; and for how many milliseconds the visitor is without a pointer

// x, y: where the pointer is in the window. across, up: which way the paw goes there, a length of one between them.
export function knockAway(x, y, across, up) {
  const hand = document.createElement("div"), begun = performance.now(), fast = 1150, sideways = (across || 1) * fast * 0.9, rises = 560 + 260 * up, turns = Math.sign(across || 1) * (760 + 260 * Math.random()); hand.className = "home-knocked"; hand.innerHTML = HAND; document.body.append(hand); document.documentElement.classList.add("home-no-pointer");
  // The visitor's own hand goes on moving; nothing on the page may see that while the pointer is gone.
  const deaf = (e) => { if (e.isTrusted) e.stopImmediatePropagation(); }; window.addEventListener("pointermove", deaf, true);
  return new Promise((back) => {
    const fly = () => {
      const past = performance.now() - begun, t = past / 1000; if (past > AWAY) { hand.remove(); window.removeEventListener("pointermove", deaf, true); document.documentElement.classList.remove("home-no-pointer"); back(); return; }
      const at = [x + sideways * t, y - rises * t + (PULL * t * t) / 2]; hand.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px) rotate(${(turns * t).toFixed(1)}deg)`;
      if (at[0] > -60 && at[0] < window.innerWidth + 60 && at[1] < window.innerHeight + 60) window.dispatchEvent(new PointerEvent("pointermove", { clientX: at[0], clientY: at[1], bubbles: true })); requestAnimationFrame(fly);
    }; fly();
  });
}
