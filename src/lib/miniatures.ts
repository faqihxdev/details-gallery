/**
 * Card miniatures: pause off-screen loops via IntersectionObserver without forcing
 * synchronous style recalculations during scroll or intersection ticks.
 */

let cleanup: (() => void) | null = null;

export function mountMiniatures(): void {
  unmountMiniatures();

  const sims = Array.from(document.querySelectorAll<HTMLElement>('.pm-mini'));
  if (sims.length === 0 || typeof IntersectionObserver === 'undefined') return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          if (el.dataset.offscreen !== undefined) delete el.dataset.offscreen;
        } else if (el.dataset.offscreen !== 'true') {
          el.dataset.offscreen = 'true';
        }
      }
    },
    { rootMargin: '64px 0px' },
  );
  for (const sim of sims) observer.observe(sim);

  cleanup = () => {
    observer.disconnect();
  };
}

export function unmountMiniatures(): void {
  if (cleanup) {
    cleanup();
    cleanup = null;
  }
}
