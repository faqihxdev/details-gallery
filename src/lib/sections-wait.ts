/**
 * Lays out the sections of a reading page that its first paint left out (SectionsWait.astro),
 * one a frame, or all at once when the reader is about to move.
 */

let cleanup: (() => void) | null = null;

// A page opened from another one can wait too, unless the reader goes back or forward to a place in it.
document.addEventListener('astro:before-swap', ({ navigationType, newDocument }) => {
  if (navigationType !== 'traverse' && newDocument.querySelector('[data-can-wait]')) {
    newDocument.documentElement.dataset.sectionsWait = '';
  }
});

export function mountSectionsWait(): void {
  unmountSectionsWait();
  const root = document.documentElement;
  if (root.dataset.sectionsWait === undefined) return;

  const waiting = Array.from(document.querySelectorAll('[data-can-wait] ~ section'));
  const controller = new AbortController();
  let laying = 0;
  const layOutAll = () => {
    cancelAnimationFrame(laying);
    delete root.dataset.sectionsWait;
  };
  const layOutNext = () => {
    const next = waiting.shift();
    if (!next) return layOutAll();
    // Asking for a box inside a section lays it out. The page keeps its height until the last is done.
    next.firstElementChild?.getBoundingClientRect();
    laying = requestAnimationFrame(layOutNext);
  };
  laying = requestAnimationFrame(layOutNext);
  for (const type of ['keydown', 'wheel', 'touchstart', 'pointerdown']) {
    window.addEventListener(type, layOutAll, { capture: true, passive: true, once: true, signal: controller.signal });
  }

  cleanup = () => {
    controller.abort();
    cancelAnimationFrame(laying);
  };
}

export function unmountSectionsWait(): void {
  cleanup?.();
  cleanup = null;
}
