/**
 * The site menu: on the deck the wordmark opens it, and on a reading page the Pages chip
 * beside Back to deck. It is a disclosure: a button and a list of links.
 * - A mouse that rests on the Pages chip opens it, and it closes a moment after the mouse has
 *   left both, so crossing the gap to the menu keeps it open. The wordmark opens only on a
 *   click (data-site-menu-click): it sits where Back to deck was, under the mouse that just
 *   pressed it
 * - A click opens it to stay, and a click on a menu the mouse opened keeps it instead of
 *   closing it
 * - Escape, a press outside, focus leaving it or choosing a link closes it
 */

const OPEN_MS = 120;
const CLOSE_MS = 280;

let cleanup: (() => void) | null = null;

export function mountSiteMenu(): void {
  unmountSiteMenu();
  const button = document.querySelector<HTMLButtonElement>('[data-site-menu-btn]');
  const menu = document.querySelector<HTMLElement>('[data-site-menu]');
  if (!button || !menu) return;

  const controller = new AbortController();
  const { signal } = controller;
  const isOpen = () => button.getAttribute('aria-expanded') === 'true';
  /** Opened by a resting mouse, so leaving closes it; a click keeps it open. */
  let byHover = false;
  let timer = 0;

  const setOpen = (open: boolean, hover = false) => {
    window.clearTimeout(timer);
    byHover = open && hover;
    button.setAttribute('aria-expanded', String(open));
    menu.toggleAttribute('data-open', open);
  };

  button.addEventListener(
    'click',
    () => {
      if (isOpen() && byHover) setOpen(true);
      else setOpen(!isOpen());
    },
    { signal },
  );

  const hoverOpens = !button.hasAttribute('data-site-menu-click');
  for (const el of hoverOpens ? [button, menu] : []) {
    el.addEventListener(
      'pointerenter',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        window.clearTimeout(timer);
        if (!isOpen() && el === button) timer = window.setTimeout(() => setOpen(true, true), OPEN_MS);
      },
      { signal },
    );
    el.addEventListener(
      'pointerleave',
      (e) => {
        if (e.pointerType !== 'mouse') return;
        window.clearTimeout(timer);
        if (isOpen() && byHover) timer = window.setTimeout(() => setOpen(false), CLOSE_MS);
      },
      { signal },
    );
  }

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
