/**
 * Flight: how cards travel when the page changes. The motion itself is a view transition
 * (see mat.css); this module decides which kind it is, which card flies and where the deck lies.
 *
 *   flip   from the deck: the card you opened travels to the With slot and turns over
 *   home   back to the deck: the With card turns over again and lands in its own place. If that
 *          is out of sight, the card stays up while the deck goes by under it, and lands then
 *   step   from card to card: the pair on the mat leaves to one side as the next one comes in
 *          from the other, each by the link that names it
 *   away   from a card page to one without that card: the pair flies back to the deck
 *   still  the browser has shown the way itself, as it does for a swipe back, or cannot show
 *          one, so nothing flies
 *
 * The Without card is always drawn from the deck and returned to it.
 */

import { navigate, supportsViewTransitions } from 'astro:transitions/client';

type Kind = 'flip' | 'home' | 'step' | 'away' | 'still';

const CARD_PATH = /^\/details\/([^/]+)/;
/** What a flight starts from or ends at. */
const PLACES = {
  with: '[data-pm-stage] .pm-pair-card.pm-with',
  without: '[data-pm-stage] .pm-pair-card.pm-without',
  deck: '.pm-back .pm-deckico, [data-pm-brand]',
  prev: '.pm-turn[rel="prev"]',
  next: '.pm-turn[rel="next"]',
} as const;
type Place = keyof typeof PLACES;
type Places = Partial<Record<Place, DOMRect>>;
/** The view-transition name each card flies under. */
const FLIES = { with: 'card', without: 'plain' } as const;

let kind: Kind | null = null;
/** Back or on through the deck, for a step. */
let way: 'prev' | 'next' = 'next';
/** The place in the deck whose card is in the air, or about to be. */
let flying: HTMLElement | null = null;
let closed: string | null = null;
/** The link through the deck whose page is on its way, and how many cards beyond that page to go. */
let turning: HTMLAnchorElement | null = null;
let beyond = 0;
/** True when nothing remembers where the page now opening was left. */
let fresh = false;
let swiped = false;
/** The page being left, as it was measured last. */
let left: Places = {};
let landed: Promise<unknown> = Promise.resolve();
/** The change of page that is on the screen now. */
let running: ViewTransition | null = null;
let started = false;
let routes: CSSStyleSheet | null = null;

/** The deck going by under a card whose place in it was out of sight. */
let ride: Animation[] = [];
let rideDeck: HTMLElement | null = null;
/** The page currently being fetched, so quick repeat clicks on the same link do not abort and restart it. */
let loading: { href: string; at: number } | null = null;
const REPEAT_GUARD_MS = 800;
/** The deck starts once it can be seen, takes longer for a longer way, and the card drops as it comes to rest, in ms. */
const RIDE = { after: 90, time: (way: number) => 340 + 9 * Math.sqrt(Math.abs(way)), drop: 130 };
/** The longest way it goes, in screens. Every card that comes by has to be drawn. */
const RIDE_MAX = 2;

const noop = (): void => {};

/** True until the deck has all but come to rest under the card. */
const goesBy = (): boolean => (ride[0]?.effect?.getComputedTiming().progress ?? 1) < 0.99;

const stopRide = (): void => {
  for (const part of ride) part.cancel();
  ride = [];
  rideDeck = null;
};

/** Marks a place as the one whose card flies, out of the deck or home to it (mat.css). */
function hold(slot: HTMLElement, way: 'out' | 'home'): void {
  if (flying) putDown(flying);
  flying = slot;
  slot.dataset.flying = way;
}

function putDown(slot: HTMLElement): void {
  delete slot.dataset.flying;
  delete slot.dataset.held;
  slot.style.removeProperty('--t-touch');
  if (flying === slot) flying = null;
}

/** False for a card that waits for its turn to be dealt, that a filter has taken off the mat, or
 *  that lies beyond the edge of the window. */
function isOnMat(slot: HTMLElement): boolean {
  const card = slot.querySelector('.pm-card');
  if (!card?.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
  const { top, bottom } = card.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
}

/** True on a page whose cards arrive by flight, or lie there already. */
export const isLanding = (): boolean => 'flight' in document.documentElement.dataset;

/** Resolves once the cards in the air have landed or left. Anything that would compete with
 *  them for the same frames waits for this. */
export const whenLanded = (): Promise<void> => landed.then(noop, noop);

/** A moment of a flight, read from its running animation on performance.now()'s clock. */
export type FlightCue =
  | { kind: 'touch'; card: 'with' | 'without'; at: number }
  | { kind: 'turn'; at: number }
  | { kind: 'leave'; at: number; way: 'prev' | 'next' }
  | { kind: 'away'; at: number };

const reachCache = new Map<string, number>();

/** When an animation reaches `share` of its progress, in ms from its startTime, read from its own easing. */
function reachAt(anim: Animation, share = 0.97): number {
  const { delay, duration } = anim.effect!.getComputedTiming();
  const d = Number(duration) || 0;
  const start = Number(delay) || 0;
  if (d <= 0 || share >= 1) return start + d;
  const effect = anim.effect as KeyframeEffect;
  const effectEasing = effect.getTiming().easing;
  const easing = effectEasing && effectEasing !== 'linear' ? effectEasing : effect.getKeyframes()[0]?.easing || 'linear';
  const key = `${easing}|${share}`;
  let frac = reachCache.get(key);
  if (frac === undefined) {
    const probe = new Animation(new KeyframeEffect(null, null, { duration: 1000, easing, fill: 'both' }), null);
    let lo = 0;
    let hi = 1000;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      probe.currentTime = mid;
      if ((probe.effect!.getComputedTiming().progress ?? 0) < share) lo = mid;
      else hi = mid;
    }
    frac = hi / 1000;
    reachCache.set(key, frac);
  }
  return start + frac * d;
}

/** Has the closed card stay up while the deck, which lies scrolled to its place, comes by under it
 *  from where it was left, `way` px off. Returns how far it comes. */
export function rideHome(deck: HTMLElement, way: number): number {
  const card = kind === 'home' && flying?.querySelector<HTMLElement>('.pm-card');
  if (!flying || !card) return 0;
  const most = RIDE_MAX * window.innerHeight;
  const by = Math.min(most, Math.max(-most, way));
  const timing = { delay: RIDE.after, duration: RIDE.time(by), easing: 'cubic-bezier(0.6, 0, 0.25, 1)', fill: 'backwards' } as const;
  // The card lies in the deck, so it is held still by the same way back, in a place that can lie turned.
  const place = new DOMMatrix(getComputedStyle(flying).transform);
  place.e = place.f = 0;
  const { x, y } = place.inverse().transformPoint({ x: 0, y: -by });
  rideDeck = deck;
  ride = [
    deck.animate({ translate: [`0 ${by}px`, '0 0'] }, timing),
    card.animate({ translate: [`${x}px ${y}px`, '0 0'] }, timing),
  ];
  // Both wait for the flight.
  for (const part of ride) part.pause();
  flying.style.setProperty('--t-touch', `${Math.round(RIDE.after + timing.duration + RIDE.drop)}ms`);
  flying.dataset.held = '';
  return by;
}

/** Reports each card's touch, turn midpoint and discard on performance.now()'s clock, read from
 *  the running view-transition animations. What `plan` returns is called if the flight is cut
 *  short before that cue ends. */
export function onFlight(plan: (cue: FlightCue) => (() => void) | void): void {
  const flight = running;
  const stepWay = way;
  flight?.ready.then(() => {
    const flightKind = document.documentElement.dataset.flight;
    const cue = (anim: Animation, make: () => { item: FlightCue; until: number }) => {
      anim.ready.then(() => {
        const { item, until } = make();
        const callOff = plan(item);
        if (callOff) flight.finished.then(() => performance.now() < until && callOff(), callOff);
      }, noop);
    };
    for (const anim of document.getAnimations()) {
      if (!(anim instanceof CSSAnimation)) continue;
      const { pseudoElement } = anim.effect as KeyframeEffect;
      if (anim.animationName === 'pm-flight-drop' || anim.animationName === 'pm-flight-ride') {
        const card = pseudoElement!.includes(`(${FLIES.with})`) ? 'with' : 'without';
        cue(anim, () => {
          const at = Number(anim.startTime) + Number(anim.effect!.getComputedTiming().endTime);
          return { item: { kind: 'touch', card, at }, until: at };
        });
      } else if (flightKind === 'flip' && anim.animationName === 'pm-flight-turn' && pseudoElement === `::view-transition-new(${FLIES.with})`) {
        cue(anim, () => {
          const at = Number(anim.startTime) + reachAt(anim, 0.5);
          return { item: { kind: 'turn', at }, until: at };
        });
      } else if (flightKind === 'step' && anim.animationName === 'pm-flight-discard' && pseudoElement === `::view-transition-old(${FLIES.without})`) {
        cue(anim, () => {
          const at = Number(anim.startTime);
          const until = at + Number(anim.effect!.getComputedTiming().endTime);
          return { item: { kind: 'leave', at, way: stepWay }, until };
        });
      } else if (flightKind === 'away' && anim.animationName === 'pm-flight-discard' && pseudoElement === `::view-transition-old(${FLIES.with})`) {
        cue(anim, () => {
          const at = Number(anim.startTime) + Number(anim.effect!.getComputedTiming().endTime);
          return { item: { kind: 'away', at }, until: at };
        });
      }
    }
  }, noop);
}

/** The card whose place the deck opens at: the one just closed, or the one the address names
 *  when nothing remembers where the deck was left. */
export const cardToShow = (): string | null => closed ?? (fresh ? (/^#card-(.+)/.exec(location.hash)?.[1] ?? null) : null);

function survey(): Places {
  const places: Places = {};
  for (const place of Object.keys(PLACES) as Place[]) {
    const box = document.querySelector(PLACES[place])?.getBoundingClientRect();
    if (box?.width) places[place] = box;
  }
  return places;
}

/** The distance between the middles of two places, and the side a card rolls to on the way. */
function trip(a: DOMRect, b: DOMRect | undefined): string {
  if (!b) return '';
  const x = b.left + b.width / 2 - (a.left + a.width / 2);
  const y = b.top + b.height / 2 - (a.top + a.height / 2);
  return `--fly-x:${x.toFixed(0)}px;--fly-y:${y.toFixed(0)}px;--fly-roll:${x < 0 ? -16 : 16}deg;`;
}

/** Tells the flying cards their way. It goes to the transition's own layers through a
 *  stylesheet, so setting it restyles the root alone: as inherited properties on the root it
 *  would restyle every element of a page that has only just been styled. */
function chart(kind: Kind, before: Places, after: Places): void {
  if (!routes) {
    routes = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, routes];
  }
  const step = kind === 'step';
  const out = (step && after[way === 'next' ? 'prev' : 'next']) || before.deck;
  const from = (step && before[way]) || after.deck;
  // A flight that ends inside something that scrolls is held in by it (mat.css).
  const area = document.querySelector('.pm-pair-main .pm-pair, .pm-scroll:has([data-pm-field])');
  const scroller = area && getComputedStyle(area).overflowY !== 'visible' ? area : null;
  const room = scroller?.getBoundingClientRect();
  const rules = [`html::view-transition{--way:${way === 'next' ? 1 : -1}}`];
  const touch = ride.length && flying?.style.getPropertyValue('--t-touch');
  if (touch) rules.push(`html::view-transition{--t-touch:${touch};--drop:pm-flight-ride}`);
  for (const key of ['with', 'without'] as const) {
    const old = before[key];
    const now = after[key];
    const name = FLIES[key];
    if (now) rules.push(`html::view-transition-new(${name}){${trip(now, from)}}`);
    if (old) rules.push(`html::view-transition-old(${name}){${trip(old, out)}}`);
    if (!step || !old || !now) continue;
    // Both are drawn from the place of the card that comes in. The one that leaves had its own.
    rules.push(
      `html::view-transition-old(${name}){left:${old.left - now.left}px;top:${old.top - now.top}px;width:${old.width}px;height:${old.height}px}`,
    );
    if (room) rules.push(`html::view-transition-group(${name}){--room:${room.top - now.top}px -100vw ${now.bottom - room.bottom}px}`);
  }
  if (scroller && room && !step) {
    rules.push(`html::view-transition-image-pair(card){--join-x:${-room.left}px;--join-y:${-room.top}px}`);
    if (kind === 'home') rules.push(`html::view-transition-group-children(mat){mask-image:${getComputedStyle(scroller).maskImage}}`);
  }
  routes.replaceSync(rules.join(''));
}

/** The link that lies in this place, on top of any others. Nothing can be hit in a page that is a
 *  picture of itself, so it is found by its shape, and a card in a hand lies turned. */
const linkAt = (x: number, y: number, selector = 'a[href]'): HTMLAnchorElement | undefined =>
  Array.from(document.querySelectorAll<HTMLAnchorElement>(selector)).findLast((link) => {
    if (!link.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const box = link.getBoundingClientRect();
    const turned = new DOMMatrix(getComputedStyle(link).transform);
    turned.e = turned.f = 0;
    const at = turned.inverse().transformPoint({ x: x - box.left - box.width / 2, y: y - box.top - box.height / 2 });
    return Math.abs(at.x) <= link.offsetWidth / 2 && Math.abs(at.y) <= link.offsetHeight / 2;
  });

/** The link that goes back or on through the deck from the page that is here now. */
const turnTo = (rel: string): HTMLAnchorElement | null => document.querySelector<HTMLAnchorElement>(`.pm-turn[rel="${rel}"]`);

/** While cards are in the air the page is a picture of itself, and a press on it lands on the
 *  root. Such a press ends the flight, and what lies in its place takes it over. */
function passPresses(): void {
  const root = document.documentElement;
  /** The last press: what it hit, which path it began on, the link through the deck it was on, what took it over in mid-flight, and whether it stopped the deck. */
  let press: { x: number; y: number; at: number; path: string; hit?: Element; turn?: HTMLAnchorElement | null; taker?: Element; stops?: boolean } = {
    x: 0,
    y: 0,
    at: -Infinity,
    path: '',
  };
  let wheeled = -Infinity;
  const near = (e: MouseEvent): boolean => Math.hypot(e.clientX - press.x, e.clientY - press.y) < 24;
  /** Clicks what was pressed. A link through the deck goes with its page, and the next page has one in its place. */
  const click = (e: MouseEvent): void => {
    const aim = press.taker?.isConnected ? press.taker : press.turn && turnTo(press.turn.rel);
    if (near(e) && aim && !aim.closest(':disabled')) aim.dispatchEvent(new MouseEvent('click', e));
  };

  window.addEventListener(
    'pointerdown',
    (e) => {
      const { target, clientX: x, clientY: y, timeStamp: at } = e;
      if (!e.isTrusted || !(target instanceof Element)) return;
      const link = target === root ? linkAt(x, y) : target.closest('a');
      if (e.button) {
        // The cards fly on, and the link still gets the middle click that opens it in a tab.
        if (running && e.button === 1 && !goesBy()) link?.setPointerCapture(e.pointerId);
        return;
      }
      const turn = link?.matches('.pm-turn') ? link : null;
      // The second half of a double click (or a rapid burst) was not meant for a different page
      // that has just arrived there. Next pressed twice was, and a fresh click back on the same path was too.
      const twice =
        at - press.at < 500 &&
        near(e) &&
        press.path !== location.pathname &&
        (!turn || turn.rel !== press.turn?.rel);
      if (twice) {
        press = { ...press, x, y, at, hit: target };
        return;
      }
      press = { x, y, at, path: location.pathname, hit: target };
      press.turn = turn;
      if (!running) return;
      const rider = goesBy() ? rideDeck : null;
      const heldSlug = rider && flying && 'held' in flying.dataset ? (flying.dataset.slug ?? null) : null;
      let onHeld = false;
      if (heldSlug) {
        // Read the live ViewTransition group box before skipTransition() so clicks match where
        // the returning card is actually drawn while flying, not only where it will land.
        const gs = getComputedStyle(root, `::view-transition-group(${FLIES.with})`);
        const gw = parseFloat(gs.width) || 0;
        const gh = parseFloat(gs.height) || 0;
        if (gw > 0 && gh > 0) {
          const gm = new DOMMatrix(gs.transform);
          const gl = (parseFloat(gs.left) || 0) + gm.m41;
          const gt = (parseFloat(gs.top) || 0) + gm.m42;
          onHeld = x >= gl && x <= gl + gw && y >= gt && y <= gt + gh;
        } else {
          const hr = flying!.querySelector('.pm-card')?.getBoundingClientRect();
          onHeld = Boolean(hr && x >= hr.left && x <= hr.right && y >= hr.top && y <= hr.bottom);
        }
      }
      const beforeTop = rider ? rider.getBoundingClientRect().top : 0;
      running.skipTransition();
      stopRide();
      const rideY = rider ? beforeTop - rider.getBoundingClientRect().top : 0;
      let taker = target === root ? document.elementFromPoint(x, y) : null;
      if (!taker) return;
      if (onHeld && heldSlug) {
        // The held card stays stationary while the deck rides under it, so pressing it opens that card.
        const heldLink = Array.from(document.querySelectorAll<HTMLAnchorElement>(`[data-pm-field] a[href="/details/${heldSlug}"]`)).find((a) =>
          a.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
        );
        if (heldLink) taker = heldLink;
      } else if (rideY && taker.closest('[data-pm-field]')) {
        // The deck was moving when pressed: aim at the card that was visually under the pointer,
        // or stop the ride if the press landed in a gap.
        const aimed = linkAt(x, y - rideY, '[data-pm-field] a[href]');
        if (!aimed) {
          press.stops = true;
          return;
        }
        taker = aimed;
      } else {
        // During a return flight nothing is hovered, so an unmarked corner bookmark button is
        // hidden; route the press to its card link instead.
        const mark = taker.closest<HTMLButtonElement>('.pm-mark[aria-pressed="false"]');
        if (mark && !mark.classList.contains('is-near')) {
          const hit = mark.closest('.pm-mark-box')?.previousElementSibling;
          if (hit instanceof HTMLAnchorElement) taker = hit;
        }
      }
      press.taker = taker;
      taker.dispatchEvent(new PointerEvent('pointerdown', e));
      // A finger brings the focus with its tap. A mouse has just given it to the picture.
      const field = taker.closest<HTMLInputElement>('input, textarea, select');
      if (!field || e.pointerType === 'touch') return;
      e.preventDefault();
      const caret = document.caretPositionFromPoint?.(x, y);
      field.focus({ preventScroll: true });
      if (caret?.offsetNode === field && typeof field.selectionStart === 'number') field.setSelectionRange(caret.offset, caret.offset);
    },
    { capture: true },
  );
  window.addEventListener(
    'pointerup',
    (e) => {
      // When what it pressed has gone with its page, a mouse clicks nothing. A finger clicks the root.
      if (!e.button && e.pointerType !== 'touch' && press.hit?.isConnected === false) click(e);
    },
    { capture: true },
  );
  window.addEventListener(
    'pointercancel',
    () => {
      press.taker = undefined;
      press.stops = undefined;
    },
    { capture: true },
  );
  window.addEventListener(
    'click',
    (e) => {
      // Quick repeat clicks on the card already being fetched would abort and restart Astro's router;
      // after REPEAT_GUARD_MS a repeat click is allowed through so a stalled request can retry.
      if (
        loading &&
        performance.now() - loading.at < REPEAT_GUARD_MS &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.shiftKey &&
        !e.altKey &&
        e.target instanceof Element
      ) {
        const link = e.target.closest<HTMLAnchorElement>('a[href]');
        if (link && !link.matches('.pm-turn') && link.href === loading.href) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
      }
      if (!e.isTrusted) return;
      // The finger that stopped the deck is on a card that has come to lie there since.
      if (press.stops && e.detail) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      // A press that begins or ends on the picture clicks the root; on touch, a redirected
      // mid-ride tap can synthesize its click on whatever card snapped underneath instead.
      const taker = press.taker;
      if (e.target === root) {
        click(e);
        press.taker = undefined;
      } else if (taker && e.detail) {
        press.taker = undefined;
        if (!(e.target instanceof Element && taker.contains(e.target))) {
          e.preventDefault();
          e.stopPropagation();
          press.taker = taker;
          click(e);
          press.taker = undefined;
        }
      }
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

  document.addEventListener('astro:before-preparation', (event) => {
    const { from, to, navigationType, signal, sourceElement, info } = event;
    const turn = sourceElement?.closest<HTMLAnchorElement>('.pm-turn') ?? null;
    // Pressed again before its page is here, a link goes one card beyond it.
    beyond = turn && turn === turning ? beyond + 1 : Number(info) || 0;
    turning = turn;
    const next = turn ? null : { href: to.href, at: performance.now() };
    loading = next;
    signal.addEventListener('abort', () => {
      if (loading === next) loading = null;
    });
    const prevLoad = event.loader;
    event.loader = async () => {
      await prevLoad();
      if (event.defaultPrevented && loading === next) loading = null;
    };

    // The card is up off the mat before its page has been asked for, however it was opened.
    const slug = from.pathname === '/' && CARD_PATH.exec(to.pathname)?.[1];
    if (!slug || (navigationType === 'traverse' && swiped)) return;
    const slot = document.getElementById(`card-${slug}`);
    if (!slot || !isOnMat(slot)) return;
    hold(slot, 'out');
    signal.addEventListener('abort', () => putDown(slot));
  });
  // It can have been filtered away or scrolled out of sight while its page was on the way.
  document.addEventListener('astro:after-preparation', () => {
    loading = null;
    if (flying && !isOnMat(flying)) putDown(flying);
  });
  // A key held down on such a link is one press.
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat && e.key === 'Enter' && e.target instanceof Element && e.target.closest('.pm-turn')) e.preventDefault();
    },
    { capture: true },
  );
  // The browser can keep this page as it was left, and show it again.
  window.addEventListener('pagehide', () => {
    turning = null;
    loading = null;
    stopRide();
    if (flying) putDown(flying);
  });

  document.addEventListener('astro:before-swap', ({ from, to, direction, navigationType, newDocument, viewTransition }) => {
    running = viewTransition;
    const over = () => {
      if (running === viewTransition) running = null;
    };
    viewTransition.finished.then(over, over);
    fresh = navigationType !== 'traverse';
    left = survey();
    landed = Promise.resolve();
    // The browser's picture of the page under a swipe is the page as it was left, so it stays that way.
    const shown = !fresh && swiped;
    closed = (!shown && to.pathname === '/' && CARD_PATH.exec(from.pathname)?.[1]) || null;
    const lifted = flying?.dataset.flying === 'out';
    // Its place in the deck goes with the page.
    if (lifted) flying = null;
    if (shown || (closed && !supportsViewTransitions)) kind = 'still';
    else if (!supportsViewTransitions) kind = null;
    else if (closed) kind = 'home';
    else if (lifted) kind = 'flip';
    else if (left.with) {
      const link = document.querySelector<HTMLAnchorElement>(`.pm-turn[href="${to.pathname}"]`);
      way = (link ? link.rel === 'prev' : direction === 'back') ? 'prev' : 'next';
      kind = CARD_PATH.test(to.pathname) ? 'step' : 'away';
    }
    if (!kind) return;

    // The mark stays for the life of the page. It is what keeps the cards from dealing
    // themselves in, and taking it away would start that from invisible.
    newDocument.documentElement.dataset.flight = kind;
    if (kind === 'still') return;
    landed = viewTransition.finished;
    if (kind !== 'home') return;
    const slot = newDocument.getElementById(`card-${closed}`);
    if (!slot) return;
    hold(slot, 'home');
    // By then it can have been chosen again.
    void whenLanded().then(() => slot.dataset.flying === 'home' && putDown(slot));
  });

  document.addEventListener('astro:after-swap', () => {
    // A filter can have taken the closed card off the mat meanwhile.
    if (kind === 'home' && !(flying && isOnMat(flying))) {
      if (flying) putDown(flying);
      document.documentElement.dataset.flight = kind = 'away';
    }
    if (kind && kind !== 'still') chart(kind, left, survey());
    else routes?.replaceSync('');
    if (ride.length) {
      running?.ready.then(() => ride.forEach((part) => part.play()), noop);
      running?.finished.then(stopRide, stopRide);
    }
    kind = null;

    const next = turning && beyond > 0 ? turnTo(turning.rel) : null;
    turning = null;
    if (next) void navigate(next.href, { sourceElement: next, info: beyond - 1 });
  });
}
