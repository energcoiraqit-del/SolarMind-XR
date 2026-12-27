/**
 * Offline support (14/12/2026, tech review): registers the service worker built from sw/sw.template.js.
 * Production builds only; the dev server never registers it.
 *
 * An online visit always opens the newest page (sw.template.js, page()). The offline copy follows:
 * updates never interrupt a learner: a new build downloads in the background and waits. At the NEXT start of
 * the lab, while the start screen is still showing (`isIdle`), the waiting build is asked to take over and
 * the page reloads once, quietly. If the learner has already moved on, nothing happens until the next start.
 */
export function registerServiceWorker(isIdle: () => boolean): void {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  const start = async () => {
    try {
      // The address carries this build's own script name (it changes with every build), so a new page asks for its
      // own worker at once. The browser's routine check of an unchanged address was seen to wait more than 30 s
      // while the 3D scene was drawing (24/12/2026), so short visits never got the update.
      const build = new URL(import.meta.url).pathname.split('/').pop() ?? '';
      const reg = await sw.register(`${import.meta.env.BASE_URL}sw.js?b=${encodeURIComponent(build)}`);
      const takeOver = (waiting: ServiceWorker) => {
        // Only when this page is served by an older worker, and only on the start screen.
        if (!sw.controller || !isIdle()) return;
        let reloaded = false;
        sw.addEventListener('controllerchange', () => {
          if (reloaded || !isIdle()) return;
          reloaded = true;
          window.location.reload();
        });
        waiting.postMessage('SKIP_WAITING');
      };
      if (reg.waiting) takeOver(reg.waiting);
    } catch {
      /* No offline support on this browser or host: the lab still works online. */
    }
  };
  if (document.readyState === 'complete') void start();
  else window.addEventListener('load', () => void start(), { once: true });
}
