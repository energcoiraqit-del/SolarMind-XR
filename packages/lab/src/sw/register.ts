/**
 * Offline support (14/12/2026, tech review): registers the service worker built from sw/sw.template.js.
 * Production builds only; the dev server never registers it.
 *
 * Updates never interrupt a learner: a new build downloads in the background and waits. At the NEXT start of
 * the lab, while the start screen is still showing (`isIdle`), the waiting build is asked to take over and
 * the page reloads once, quietly. If the learner has already moved on, nothing happens until the next start.
 */
export function registerServiceWorker(isIdle: () => boolean): void {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  const start = async () => {
    try {
      const reg = await sw.register(`${import.meta.env.BASE_URL}sw.js`);
      const waiting = reg.waiting;
      // Only an update left from an earlier visit, only when this page is already served by the older build.
      if (!waiting || !sw.controller || !isIdle()) return;
      let reloaded = false;
      sw.addEventListener('controllerchange', () => {
        if (reloaded || !isIdle()) return;
        reloaded = true;
        window.location.reload();
      });
      waiting.postMessage('SKIP_WAITING');
    } catch {
      /* No offline support on this browser or host: the lab still works online. */
    }
  };
  if (document.readyState === 'complete') void start();
  else window.addEventListener('load', () => void start(), { once: true });
}
