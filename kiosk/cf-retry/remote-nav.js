// TV-remote navigation for Tor Browser (Firefox has no spatial navigation, so the
// arrows would only scroll). Runs in every frame.
//  - Arrows: focus the nearest link/button in that direction (big yellow ring);
//    if there is none, leave the key alone (the page scrolls as before).
//  - OK (Enter): native activation, or click() for elements like div[role=button].
//  - Media keys: play/pause, stop, +/-10s on the page's <video>/<audio>, also
//    inside cross-origin iframes (the command is passed down with postMessage).
// From an iframe with nothing left in that direction, the move continues in the
// parent page from the iframe's position.
(() => {
  const DIRS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
  const MEDIA = { MediaPlayPause: "toggle", MediaPlay: "toggle", MediaPause: "toggle",
                  MediaStop: "stop", MediaTrackNext: "fwd", MediaTrackPrevious: "back",
                  MediaFastForward: "fwd", MediaRewind: "back" };
  const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, ' +
    'iframe, [tabindex]:not([tabindex="-1"]), [role="button"], [role="link"], ' +
    '[role="menuitem"], [role="tab"], [role="option"], [contenteditable="true"]';
  const NATIVE = /^(A|BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/;

  const style = document.createElement("style");
  style.textContent = ":focus, :focus-visible { outline: 6px solid #ffd400 !important; " +
    "outline-offset: 2px !important; box-shadow: 0 0 0 9px rgba(0,0,0,.6) !important; }";
  (document.head || document.documentElement).appendChild(style);

  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && !el.disabled &&
      !el.closest('[aria-hidden="true"], [inert]');
  };

  // Best candidate in direction `dir` from rectangle `from` (viewport coords):
  // distance along the direction plus twice the sideways offset.
  const best = (from, dir, exclude) => {
    let pick = null, score = Infinity;
    for (const el of document.querySelectorAll(FOCUSABLE)) {
      if (el === exclude || !visible(el)) continue;
      const r = el.getBoundingClientRect();
      let main, side;
      if (dir === "down")  { main = r.top - from.bottom; side = Math.max(0, from.left - r.right, r.left - from.right); }
      if (dir === "up")    { main = from.top - r.bottom; side = Math.max(0, from.left - r.right, r.left - from.right); }
      if (dir === "right") { main = r.left - from.right; side = Math.max(0, from.top - r.bottom, r.top - from.bottom); }
      if (dir === "left")  { main = from.left - r.right; side = Math.max(0, from.top - r.bottom, r.top - from.bottom); }
      if (main < -4) continue; // not in that direction
      const s = Math.max(main, 0) + 2 * side;
      if (s < score) { score = s; pick = el; }
    }
    return pick;
  };

  const focus = (el) => {
    if (!el.matches('a[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable="true"]'))
      el.setAttribute("tabindex", "-1");
    el.focus({ focusVisible: true });
    el.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
  };

  const editing = (el) => el && (el.isContentEditable ||
    (el.tagName === "INPUT" && !/^(button|submit|reset|checkbox|radio|range|color|file|image)$/.test(el.type)) ||
    el.tagName === "TEXTAREA" || el.tagName === "SELECT");

  // Move from rectangle `from`; returns true if something got the focus.
  const move = (dir, from, exclude) => {
    const el = best(from, dir, exclude);
    if (el) { focus(el); return true; }
    if (window !== top) { parent.postMessage({ pikioskNav: dir }, "*"); return true; }
    return false;
  };

  const media = (cmd) => {
    const list = [...document.querySelectorAll("video, audio")];
    const m = list.find((v) => !v.paused) || list.find(visible) || list[0];
    if (m) {
      if (cmd === "toggle") m.paused ? m.play() : m.pause();
      if (cmd === "stop") m.pause();
      if (cmd === "fwd") m.currentTime += 10;
      if (cmd === "back") m.currentTime = Math.max(0, m.currentTime - 10);
      return;
    }
    for (const f of document.querySelectorAll("iframe")) f.contentWindow.postMessage({ pikioskMedia: cmd }, "*");
  };

  window.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (MEDIA[e.key]) { media(MEDIA[e.key]); e.preventDefault(); return; }
    const dir = DIRS[e.key];
    const cur = document.activeElement;
    if (e.key === "Enter" && cur && cur !== document.body && !NATIVE.test(cur.tagName)) {
      cur.click(); e.preventDefault(); return;
    }
    if (!dir || editing(cur)) return;
    const from = cur && cur !== document.body && cur !== document.documentElement
      ? cur.getBoundingClientRect()
      : { top: 0, bottom: 0, left: 0, right: 0 }; // nothing focused: start top-left
    if (move(dir, from, cur)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  window.addEventListener("message", (e) => {
    const d = e.data;
    if (!d || typeof d !== "object") return;
    if (d.pikioskMedia && e.source === parent) media(d.pikioskMedia);
    if (d.pikioskNav) {
      const frame = [...document.querySelectorAll("iframe")].find((f) => f.contentWindow === e.source);
      if (frame) move(d.pikioskNav, frame.getBoundingClientRect(), frame);
    }
  });
})();
