// Closing every window quits Tor Browser; launch-kiosk.sh notices and runs
// `kiosk.sh restart`, so Tor comes back with new circuits (new exit IP).
browser.runtime.onMessage.addListener(async (msg) => {
  if (msg !== "quit") return;
  console.log("[cf-retry] still blocked: closing Tor Browser");
  for (const w of await browser.windows.getAll()) await browser.windows.remove(w.id);
});
