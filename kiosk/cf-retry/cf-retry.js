// Cloudflare block page ("Sorry, you have been blocked / You are unable to access"):
// the Tor exit IP is blocked, and reloading keeps the same circuit. So ask the
// background script to close Tor Browser: launch-kiosk.sh notices within seconds
// and runs `kiosk.sh restart`, which brings Tor back with new circuits (new IP).
setTimeout(() => {
  const text = document.body ? document.body.innerText : "";
  if (!/sorry, you have been blocked|you are unable to access/i.test(text)) return;
  console.log("[cf-retry] Cloudflare block page: restarting the kiosk");
  browser.runtime.sendMessage("quit");
}, 3000); // let the page finish rendering
