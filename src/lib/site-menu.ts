/**
 * The site menu: on the deck the wordmark opens it, and on a reading page the Pages chip
 * beside Back to deck. It is a disclosure: a button and a list of links, closed by the
 * button, Escape, a press outside it, focus leaving it, or choosing a link.
 */

let cleanup: (() => void) | null = null;

export function mountSiteMenu(): void {
  unmountSiteMenu();
  const button = document.querySelector<HTMLButtonElement>('[data-site-menu-btn]');
  const menu = document.querySelector<HTMLElement>('[data-site-menu]');
  if (!button || !menu) return;

  const controller = new AbortController();
  const { signal } = controller;
  const isOpen = () => button.getAttribute('aria-expanded') === 'true';

  const setOpen = (open: boolean) => {
    button.setAttribute('aria-expanded', String(open));
    menu.toggleAttribute('data-open', open);
  };

  button.addEventListener('click', () => setOpen(!isOpen()), { signal });

  // A section of this page is reached without leaving it, so the menu closes behind the reader.
  menu.addEventListener(
    'click',
    (e) => {
      if (e.target instanceof Element && e.target.closest('a')) setOpen(false);
    },
    { signal },
  );

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || !isOpen()) return;
      setOpen(false);
      button.focus();
    },
    { signal },
  );

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!isOpen() || !(e.target instanceof Node)) return;
      if (menu.contains(e.target) || button.contains(e.target)) return;
      setOpen(false);
    },
    { signal },
  );

  for (const el of [button, menu]) {
    el.addEventListener(
      'focusout',
      (e) => {
        const next = e.relatedTarget;
        if (next instanceof Node && (menu.contains(next) || button.contains(next))) return;
        if (next) setOpen(false);
      },
      { signal },
    );
  }

  cleanup = () => {
    controller.abort();
    setOpen(false);
  };
}

export function unmountSiteMenu(): void {
  cleanup?.();
  cleanup = null;
}
