/**
 * The sections of a reading page, listed in the site menu and, on a phone, in a row at the
 * foot of the screen:
 * - The section being read is marked in both, and its chip kept in view in the row
 * - A link takes the reader to its section, and focus goes with them, so Tab carries on
 *   from there
 * - Sections the first paint left out (SectionsWait.astro) are laid out, one a frame, or all
 *   at once when the reader is about to be taken somewhere
 */

let cleanup: (() => void) | null = null;

// A page opened from another one can wait too, unless the reader goes back or forward to a place in it.
document.addEventListener('astro:before-swap', ({ navigationType, newDocument }) => {
  if (navigationType !== 'traverse' && newDocument.querySelector('[data-can-wait]')) {
    newDocument.documentElement.dataset.sectionsWait = '';
  }
});

export function mountSections(): void {
  unmountSections();
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-section]'));
  if (!links.length) return;

  const ids = [...new Set(links.map((link) => decodeURIComponent(link.hash.slice(1))))];
  const targets = ids.map((id) => document.getElementById(id));
  const row = document.querySelector<HTMLElement>('[data-sections]');
  const main = document.querySelector<HTMLElement>('.pm-scroll');
  const bar = document.querySelector<HTMLElement>('.pm-bar');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const framed = () => Boolean(main) && getComputedStyle(main!).overflowY !== 'visible';
  const controller = new AbortController();
  const { signal } = controller;

  const root = document.documentElement;
  const waiting = targets.filter((target) => target !== null);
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
  if (root.dataset.sectionsWait !== undefined) {
    laying = requestAnimationFrame(layOutNext);
    for (const type of ['keydown', 'wheel', 'touchstart', 'pointerdown']) {
      window.addEventListener(type, layOutAll, { capture: true, passive: true, once: true, signal });
    }
  }

  let current = -1;
  /** A section chosen from a link stays marked until the reader scrolls by hand. */
  let chosen = -1;
  let frame = 0;

  const reading = (): number => {
    if (chosen >= 0) return chosen;
    const top = framed() && bar ? bar.getBoundingClientRect().bottom : 0;
    const line = top + (window.innerHeight - top) * 0.3;
    const scroller = framed() ? main! : document.documentElement;
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) return targets.length - 1;
    let at = -1;
    targets.forEach((target, i) => {
      if (target && target.getBoundingClientRect().top <= line) at = i;
    });
    return at;
  };

  const keepInView = (chip: HTMLElement) => {
    if (!row || !row.offsetParent) return;
    const box = row.getBoundingClientRect();
    const own = chip.getBoundingClientRect();
    if (own.left >= box.left + 24 && own.right <= box.right - 24) return;
    row.scrollTo({
      left: row.scrollLeft + own.left - box.left - (box.width - own.width) / 2,
      behavior: reduce.matches ? 'auto' : 'smooth',
    });
  };

  const update = () => {
    frame = 0;
    const next = reading();
    if (next === current) return;
    current = next;
    const id = current >= 0 ? ids[current] : null;
    for (const link of links) {
      if (id && decodeURIComponent(link.hash.slice(1)) === id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    const chip = id ? row?.querySelector<HTMLElement>(`a[href="#${CSS.escape(id)}"]`) : null;
    if (chip) keepInView(chip);
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  for (const link of links) {
    link.addEventListener(
      'click',
      (e) => {
        const i = ids.indexOf(decodeURIComponent(link.hash.slice(1)));
        const target = targets[i];
        if (!target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        layOutAll();
        chosen = i;
        schedule();
        target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(history.state, '', link.hash);
        const heading = target.querySelector<HTMLElement>('h2') ?? target;
        if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      },
      { signal },
    );
  }

  const byHand = () => {
    if (chosen < 0) return;
    chosen = -1;
    schedule();
  };
  for (const type of ['wheel', 'touchstart'] as const) {
    window.addEventListener(type, byHand, { passive: true, signal });
  }
  const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
  window.addEventListener(
    'keydown',
    (e) => {
      if (SCROLL_KEYS.has(e.key)) byHand();
    },
    { signal },
  );

  main?.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('resize', schedule, { passive: true, signal });
  update();

  cleanup = () => {
    controller.abort();
    cancelAnimationFrame(laying);
    if (frame) cancelAnimationFrame(frame);
  };
}

export function unmountSections(): void {
  cleanup?.();
  cleanup = null;
}
