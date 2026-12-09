/**
 * The wordmark on the deck opens a menu of the site's other pages. It is a disclosure: a
 * button and a list of links, closed by the button, Escape, a press outside it, or focus
 * leaving it.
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
