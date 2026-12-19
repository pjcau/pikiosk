// Cloudflare block page ("Sorry, you have been blocked"): reload up to TRIES times, then wait PAUSE and close Tor Browser so
// the kiosk restarts it with a new Tor circuit. The counter lives in the page's
// sessionStorage, so it survives the reloads and resets once the site loads.
(() => {
  const WAIT = 5 * 1000;       // let the page finish loading
  const PAUSE = 5 * 60 * 1000; // after TRIES failed reloads
  const TRIES = 3;
  const KEY = "pikioskCfRetry";

  // Cloudflare block page: "Sorry, you have been blocked / You are unable to access".
  const isCloudflare = () =>
    /sorry, you have been blocked|you are unable to access/i.test(document.body ? document.body.innerText : "");

  const banner = (text) => {
    const el = document.createElement("div");
    el.textContent = text;
    el.style.cssText = "position:fixed;bottom:0;left:0;right:0;z-index:2147483647;" +
      "padding:12px;font:24px sans-serif;text-align:center;background:#000c;color:#fff";
    document.documentElement.appendChild(el);
  };

  setTimeout(() => {
    if (!isCloudflare()) { sessionStorage.removeItem(KEY); return; }
    const done = Number(sessionStorage.getItem(KEY)) || 0;
    if (done < TRIES) {
      sessionStorage.setItem(KEY, done + 1);
      console.log(`[cf-retry] Cloudflare page, reload ${done + 1}/${TRIES}`);
      location.reload();
    } else {
      console.log("[cf-retry] Cloudflare page, kiosk restart in 5 minutes");
      banner("Bloccato da Cloudflare: riavvio del kiosk tra 5 minuti");
      setTimeout(() => browser.runtime.sendMessage("quit"), PAUSE);
    }
  }, WAIT);
})();
