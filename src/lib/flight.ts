/**
 * Flight: the card you open travels from the deck to the With slot and turns over on the way.
 * The motion itself is a view transition (see mat.css); this module only marks which element
 * takes off and tells the arriving page that a card is in the air.
 */

const NAME = 'card';
const AIR_MS = 700;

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

/** True on a page that a card is currently landing on. */
export const isLanding = (): boolean => 'flight' in document.documentElement.dataset;

export function initFlight(): void {
  if (started || !canFly()) return;
  started = true;

  // A card page already holds a card in the With slot, so moving on from one is a flight too.
  document.addEventListener('astro:before-swap', () => {
    if (document.querySelector('.pm-with')) pending = true;
  });

  document.addEventListener('astro:after-swap', () => {
    if (!pending) return;
    pending = false;
    const root = document.documentElement;
    root.dataset.flight = '';
    window.setTimeout(() => delete root.dataset.flight, AIR_MS);
  });
}
