/**
 * Flight: how cards travel when the page changes. The motion itself is a view transition
 * (see mat.css); this module decides which kind it is, which card flies and where the deck lies.
 *
 *   flip   from the deck: the card you opened travels to the With slot and turns over
 *   home   back to the deck: the With card turns over again and lands in its own place
 *   deal   from a card page to any other: the pair on the mat flies back to the deck, and the
 *          next pair is drawn from it
 *   still  the browser has shown the way itself, as it does for a swipe back, or cannot show
 *          one, so nothing flies
 *
 * The Without card is always drawn from the deck and returned to it.
 */

type Kind = 'flip' | 'home' | 'deal' | 'still';
type Vector = { x: number; y: number };
type Vectors = Partial<Record<'with' | 'without', Vector>>;

const NAME = 'card';
const CARD_PATH = /^\/details\/([^/]+)/;
const CARDS = {
  with: '[data-pm-stage] .pm-pair-card.pm-with',
  without: '[data-pm-stage] .pm-pair-card.pm-without',
} as const;
/** The view-transition name each card flies under. */
const FLIES = { with: 'card', without: 'plain' } as const;

let kind: Kind | null = null;
/** The deck's card that is in the air, or about to be. */
let flying: HTMLElement | null = null;
let closed: string | null = null;
/** True when nothing remembers where the page now opening was left. */
let fresh = false;
let swiped = false;
let leaving: Vectors = {};
let landed: Promise<unknown> = Promise.resolve();
/** The change of page that is on the screen now. */
let running: ViewTransition | null = null;
let started = false;
let routes: CSSStyleSheet | null = null;

const canFly = (): boolean => 'startViewTransition' in document;

function putDown(): void {
  if (!flying) return;
  flying.style.viewTransitionName = '';
  delete flying.dataset.flying;
  flying = null;
}

/** Call on the element that should take off, just before the navigation starts. */
export function takeOff(card: HTMLElement): void {
  if (!canFly()) return;
  putDown();
  flying = card;
  card.style.viewTransitionName = NAME;
  card.dataset.flying = '';
  kind = 'flip';
}

/** True on a page whose cards arrive by flight, or lie there already. */
export const isLanding = (): boolean => 'flight' in document.documentElement.dataset;

/** Resolves once the cards in the air have landed or left. Anything that would compete with
 *  them for the same frames waits for this. */
export const whenLanded = (): Promise<void> =>
  landed.then(
    () => undefined,
    () => undefined,
  );

/** The card whose place the deck opens at: the one just closed, or the one the address names
 *  when nothing remembers where the deck was left. */
export const cardToShow = (): string | null => closed ?? (fresh ? (/^#card-(.+)/.exec(location.hash)?.[1] ?? null) : null);

/** From the centre of each card on the mat to where the deck sits in the bar. */
function toDeck(): Vectors {
  const deck = document.querySelector<HTMLElement>('.pm-back .pm-deckico, [data-pm-brand]');
  const home = deck?.getBoundingClientRect();
  if (!home) return {};
  const out: Vectors = {};
  for (const key of ['with', 'without'] as const) {
    const box = document.querySelector<HTMLElement>(CARDS[key])?.getBoundingClientRect();
    if (!box || !box.width) continue;
    out[key] = {
      x: home.left + home.width / 2 - (box.left + box.width / 2),
      y: home.top + home.height / 2 - (box.top + box.height / 2),
    };
  }
  return out;
}

/** Tells the flying cards where the deck is. The vectors go to the transition's own layers
 *  through a stylesheet, so setting them restyles the root alone: as inherited properties
 *  on the root they would restyle every element of a page that has only just been styled. */
function chart(vectors: Vectors): void {
  if (!routes) {
    routes = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, routes];
  }
  const rules: string[] = [];
  for (const key of ['with', 'without'] as const) {
    const v = vectors[key];
    if (!v) continue;
    const name = FLIES[key];
    rules.push(
      `html::view-transition-old(${name}),html::view-transition-new(${name}){--fly-x:${v.x.toFixed(0)}px;--fly-y:${v.y.toFixed(0)}px}`,
    );
  }
  // A flight that ends inside something that scrolls is held in by it (mat.css).
  const room = document.querySelector('.pm-pair-main .pm-pair, .pm-scroll:has([data-pm-field])');
  if (room) {
    const { left, top } = room.getBoundingClientRect();
    rules.push(`html::view-transition-image-pair(card){--join-x:${-left}px;--join-y:${-top}px}`);
    rules.push(`html::view-transition-group-children(mat){mask-image:${getComputedStyle(room).maskImage}}`);
  }
  routes.replaceSync(rules.join(''));
}

/** The way through the deck, back or on, that the link at this point goes. */
const turnAt = (x: number, y: number): string | undefined =>
  Array.from(document.querySelectorAll<HTMLAnchorElement>('.pm-turn')).find((link) => {
    const box = link.getBoundingClientRect();
    return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  })?.rel;

/** While cards are in the air the page is a picture of itself, and a press on it lands on the
 *  root. Such a press ends the flight, and its click goes to what lies there. */
function passPresses(): void {
  const root = document.documentElement;
  const under = (e: MouseEvent) => document.elementFromPoint(e.clientX, e.clientY);
  let pressed: Element | null = null;
  let last: { x: number; y: number; at: number; turn?: string } = { x: 0, y: 0, at: -Infinity };
  let wheeled = -Infinity;

  window.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isTrusted) return;
      pressed = null;
      const { clientX: x, clientY: y, timeStamp: at } = e;
      const turn = turnAt(x, y);
      // The second half of a double click was not meant for what has just arrived there. Next
      // pressed twice was.
      const twice = at - last.at < 500 && Math.hypot(x - last.x, y - last.y) < 24 && (!turn || turn !== last.turn);
      last = { x, y, at, turn };
      if (!running || e.target !== root || twice) return;
      running.skipTransition();
      pressed = under(e)?.closest('a, button, input, select, textarea, label, summary') ?? null;
    },
    { capture: true },
  );
  window.addEventListener(
    'click',
    (e) => {
      const aim = pressed;
      pressed = null;
      if (e.target === root && aim?.contains(under(e))) aim.dispatchEvent(new MouseEvent('click', e));
    },
    { capture: true },
  );
  window.addEventListener(
    'wheel',
    (e) => {
      // A flick can still be running out as a card is opened, and does not cut it short.
      const begins = e.timeStamp - wheeled > 200;
      wheeled = e.timeStamp;
      if (running && begins && e.target === root) running.skipTransition();
    },
    { capture: true, passive: true },
  );
}

export function initFlight(): void {
  if (started) return;
  started = true;

  const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  fresh = visit?.type === 'navigate';

  // Caught on the way down, since the router's own listener starts the navigation at once.
  window.addEventListener('popstate', (e) => (swiped = e.hasUAVisualTransition), { capture: true });
  passPresses();

  document.addEventListener('astro:before-swap', ({ from, to, navigationType, newDocument, viewTransition }) => {
    running = viewTransition;
    const over = () => {
      if (running === viewTransition) running = null;
    };
    viewTransition.finished.then(over, over);
    fresh = navigationType !== 'traverse';
    leaving = toDeck();
    landed = Promise.resolve();
    // The browser's picture of the page under a swipe is the page as it was left, so it stays that way.
    const shown = !fresh && swiped;
    closed = (!shown && to.pathname === '/' && CARD_PATH.exec(from.pathname)?.[1]) || null;
    if (shown || (closed && !canFly())) kind = 'still';
    else if (closed) kind = 'home';
    else if (!kind && canFly() && document.querySelector(CARDS.with)) kind = 'deal';
    if (!kind) return;

    // The mark stays for the life of the page. It is what keeps the cards from dealing
    // themselves in, and taking it away would start that from invisible.
    newDocument.documentElement.dataset.flight = kind;
    if (kind === 'still') return;
    landed = viewTransition.finished;
    if (kind !== 'home') return;
    putDown();
    const returning = newDocument.querySelector<HTMLElement>(`#card-${closed} .pm-card`);
    if (!returning) return;
    flying = returning;
    returning.style.viewTransitionName = NAME;
    void whenLanded().then(() => {
      if (flying === returning) putDown();
    });
  });

  document.addEventListener('astro:after-swap', () => {
    if (kind && kind !== 'still') chart({ ...leaving, ...toDeck() });
    kind = null;
  });
}
