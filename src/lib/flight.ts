/**
 * Flight: the card you open travels from the deck to the With slot and turns over on the way.
 * The motion itself is a view transition (see mat.css); this module only marks which element
 * takes off and tells the arriving page that a card is in the air.
 */

const NAME = 'card';

let pending = false;
let started = false;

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
  pending = true;
}

/** True on a page whose With card arrived by flight. */
export const isLanding = (): boolean => 'flight' in document.documentElement.dataset;

export function initFlight(): void {
  if (started || !canFly()) return;
  started = true;

  // A card page already holds a card in the With slot, so moving on from one is a flight too.
  document.addEventListener('astro:before-swap', () => {
    if (document.querySelector('.pm-with')) pending = true;
    delete document.documentElement.dataset.flight;
  });

  // The mark stays for the life of the page. It is what keeps the card's own deal-in
  // switched off, and taking it away would start that animation from invisible.
  document.addEventListener('astro:after-swap', () => {
    if (!pending) return;
    pending = false;
    document.documentElement.dataset.flight = '';
  });
}
