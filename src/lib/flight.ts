/**
 * Flight: how cards travel when the page changes. The motion itself is a view transition
 * (see mat.css); this module decides which kind it is and where the deck lies.
 *
 *   flip  from the deck: the card you opened travels to the With slot and turns over
 *   deal  from a card page: the pair on the mat flies back to the deck, and the next
 *         pair is drawn from it
 *
 * The Without card is always drawn from the deck and returned to it.
 */

type Kind = 'flip' | 'deal';
type Vector = { x: number; y: number };
type Vectors = Partial<Record<'with' | 'without', Vector>>;

const NAME = 'card';
const CARDS = {
  with: '[data-pm-stage] .pm-pair-card.pm-with',
  without: '[data-pm-stage] .pm-pair-card.pm-without',
} as const;
/** The view-transition name each card flies under. */
const FLIES = { with: 'card', without: 'plain' } as const;

let kind: Kind | null = null;
let leaving: Vectors = {};
let landed: Promise<unknown> = Promise.resolve();
let started = false;
let routes: CSSStyleSheet | null = null;

export const canFly = (): boolean => typeof document !== 'undefined' && 'startViewTransition' in document;

/** Call on the element that should take off, just before the navigation starts. */
export function takeOff(card: HTMLElement): void {
  if (!canFly()) return;
  document.querySelectorAll<HTMLElement>('[data-flying]').forEach((el) => {
    el.style.viewTransitionName = '';
    delete el.dataset.flying;
  });
  card.style.viewTransitionName = NAME;
  card.dataset.flying = '';
  kind = 'flip';
}

/** True on a page whose cards arrived by flight. */
export const isLanding = (): boolean => 'flight' in document.documentElement.dataset;

/** Resolves once the cards in the air have landed or left. Anything that would compete with
 *  them for the same frames, such as dealing the deck, waits for this. */
export const whenLanded = (): Promise<void> =>
  landed.then(
    () => undefined,
    () => undefined,
  );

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
  routes.replaceSync(rules.join(''));
}

export function initFlight(): void {
  if (started || !canFly()) return;
  started = true;

  document.addEventListener('astro:before-swap', (e) => {
    leaving = toDeck();
    if (!kind && document.querySelector(CARDS.with)) kind = 'deal';
    const transition = (e as Event & { viewTransition?: { finished: Promise<unknown> } }).viewTransition;
    landed = kind && transition ? transition.finished : Promise.resolve();
    delete document.documentElement.dataset.flight;
  });

  // The mark stays for the life of the page. It is what keeps the cards' own deal-in
  // switched off, and taking it away would start that animation from invisible.
  document.addEventListener('astro:after-swap', () => {
    if (!kind) return;
    chart({ ...leaving, ...toDeck() });
    const root = document.documentElement;
    root.dataset.flight = kind;
    kind = null;

    // While cards are in the air the page says so, and whatever is costly to draw for the
    // first time waits (see deck.css). Drawn under the flight, it takes the flight's frames.
    root.dataset.air = '';
    const flight = landed;
    const land = () => {
      if (landed === flight) delete root.dataset.air;
    };
    void flight.then(land, land);
  });
}
