/**
 * Deck controller for the home page:
 * - Spread layout (default) and fanned Hand layout
 * - Velocity-coupled tilt, neighbour parting and pointer-tracked foil
 * - Category filter pills that re-deal the deck with spring physics
 * - Real <a href="/details/..."> links preserved for SEO, keyboard & native browser navigation
 */

import { bookmarks, onBookmarksElsewhere, setBookmark } from './bookmarks';
import { cardToShow, isLanding, onFlight, rideHome, whenLanded } from './flight';
import { pileName, savePile } from './pile';
import { type Hay, nearestByName, normalise, rankDeck, splitTokens } from './search';
import { measureScroll, savedDeckTop } from './scroll';
import { panAt, playTactile } from './tactile-audio';
import { LAMP, lightOf, type Light } from './tilt';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

class Spring {
  x: number;
  t: number;
  v = 0;
  k: number;
  d: number;
  eps: number;

  constructor(x: number, k: number, d: number, eps: number) {
    this.x = x;
    this.t = x;
    this.k = k;
    this.d = d;
    this.eps = eps;
  }

  step(h: number): void {
    this.v += (-this.k * (this.x - this.t) - this.d * this.v) * h;
    this.x += this.v * h;
  }

  get rest(): boolean {
    return Math.abs(this.x - this.t) < this.eps && Math.abs(this.v) < this.eps * 12;
  }

  snap(): void {
    this.x = this.t;
    this.v = 0;
  }
}

interface Pose {
  x: number;
  y: number;
  r: number;
}

interface QueueTarget {
  at: number;
  x: number;
  y: number;
  r: number;
  s: number;
  o: number;
  hold?: Hold;
  kick?: { vx?: number; vy?: number; vr?: number; hop?: number };
  /** The sound of the card as it sets off: its share of the way through the deal, and where it is heard. */
  tick?: { target: Element; share: number; pan: number };
}

/** The least time between two ticks of a deal, in ms. */
const TICK_GAP = 24;
/** A phone deals more cards than it shows at once, and ticks for no more than these. */
const PHONE_TICKS = 6;

/** How much of a card the browser draws (deck.css): all of it, only what find and Tab need, or nothing. */
type Drawn = 'near' | 'far' | 'none';
/** Holds opacity solid while a card leaves the mat: off the edge of a hand, or into a pill. */
type Hold = false | 'edge' | 'pill';

interface CardBody {
  el: HTMLElement;
  card: HTMLElement;
  light: Light;
  shadow: HTMLElement;
  w: number;
  h: number;
  x: Spring;
  y: Spring;
  r: Spring;
  s: Spring;
  ox: Spring;
  oy: Spring;
  or: Spring;
  lift: Spring;
  pop: Spring;
  rx: Spring;
  ry: Spring;
  rz: Spring;
  foil: Spring;
  sp: Spring[];
  tiltX: number;
  tiltY: number;
  mx: number;
  my: number;
  /** Which way the pointer lies from a card it is near but not on, -1 to 1 each way. */
  gx: number;
  gy: number;
  o: number;
  ot: number;
  q: QueueTarget | null;
  hover: boolean;
  moving: boolean;
  dirty: boolean;
  lastT: string;
  lastC: string;
  lastS: string;
  lastO: number;
  drawn: Drawn;
  lastCrisp: boolean;
  /** Holds opacity solid while a card leaves the mat. */
  hold: Hold;
}

interface CardItem {
  slug: string;
  category: string;
  /** Search score for the current query; 1 when nothing is being searched. */
  rank: number;
  hay: Hay;
  index: number;
  slot: HTMLElement;
  hit: HTMLAnchorElement;
  markBox: HTMLElement | null;
  lastTarget: string;
  /** The bookmark button of the full deck, and the one inside the card on a phone. */
  mark: HTMLButtonElement | null;
  phoneMark: HTMLButtonElement | null;
  marked: boolean;
  body: CardBody;
  vis: boolean;
  pose: Pose | null;
  k: number;
  zt: number;
}

const MODE_STORAGE_KEY = 'dg-playmat-mode';


/** The middle of a card's ribbon, from -1 to 1 each way from the card's centre. */
const MARK_U = -0.73;
const MARK_V = -0.89;
/** How close the pointer comes before the ribbon's place shows, and how far it goes before
    that is put away, in the card's own units (a card is 20 wide and 28 tall). */
const MARK_NEAR = 6;
const MARK_FAR = 7.5;

/** How many cards a hand holds, odd so that one of them is in the middle, and where the
    hand's first card is kept between pages. */
const HAND_MAX = 11;
const HAND_STORAGE_KEY = 'dg-hand-at';
/** Set once someone has scrolled or swiped a hand, and needs no telling. */
const HAND_KNOWN_KEY = 'dg-hand-known';

const isMobile = () => window.innerWidth < 620;

/** Whether a card is on a phone's screen, or close enough to it to be worth moving. */
const inSight = (r: DOMRect, vh: number) => r.bottom > -120 && r.top < vh + 120;

/** How far past its screen a phone draws cards, in screens, so that a flick does not outrun them. */
const AHEAD = 0.5;
const isAhead = (r: DOMRect, vh: number) => r.bottom > -AHEAD * vh && r.top < (1 + AHEAD) * vh;

// The page marks the first screen's cards to be drawn and dealt in (deck.css). A phone deck come
// back to part way down has the cards that are there marked instead, before it is first drawn.
document.addEventListener('astro:after-swap', () => {
  if (!isMobile() || window.scrollY <= 0 || isLanding()) return;
  const slots = Array.from(document.querySelectorAll<HTMLElement>('[data-pm-field] .pm-slot'));
  for (const slot of slots) slot.dataset.drawn = 'far';
  const places = slots.map((slot) => slot.getBoundingClientRect());
  const vh = window.innerHeight;
  // A row just above the screen moves too, but takes no turn: the first card seen is dealt first.
  let turn = 0;
  slots.forEach((slot, i) => {
    slot.dataset.drawn = isAhead(places[i], vh) ? 'near' : 'far';
    if (slot.toggleAttribute('data-deal', inSight(places[i], vh))) {
      slot.style.setProperty('--i', String(places[i].bottom > 0 ? turn++ : 0));
    }
  });
});

// The server sends the same home page whatever the filter, so the copy the browser holds will do.
document.addEventListener('astro:before-preparation', (event) => {
  const { to, loader } = event;
  if (to.pathname !== '/' || !to.search) return;
  event.loader = async () => {
    event.to = new URL('/', to);
    try {
      await loader();
    } finally {
      event.to = to;
    }
  };
});

let activeCleanup: (() => void) | null = null;

export function mountDeck(): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }

  const field = document.querySelector<HTMLElement>('[data-pm-field]');
  if (!field) return;

  const root = document.documentElement;
  const zonesEl = field.querySelector<HTMLElement>('[data-pm-zones]');
  const hitsEl = field.querySelector<HTMLElement>('[data-pm-hits]');
  const filtersEl = document.querySelector<HTMLElement>('[data-pm-filters]');
  const segEl = document.querySelector<HTMLElement>('[data-pm-seg]');
  const brandEl = document.querySelector<HTMLElement>('[data-pm-brand]');
  if (!zonesEl || !hitsEl || !filtersEl || !segEl) return;

  const rmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = rmQuery.matches;

  const slots = Array.from(field.querySelectorAll<HTMLElement>('.pm-slot'));
  const hits = Array.from(hitsEl.querySelectorAll<HTMLAnchorElement>('.pm-hit'));
  if (slots.length === 0 || slots.length !== hits.length) return;

  const bodies: CardBody[] = [];

  function mkBody(el: HTMLElement, card: HTMLElement, shadow: HTMLElement): CardBody {
    const b: CardBody = {
      el,
      card,
      light: lightOf(card),
      shadow,
      w: 0,
      h: 0,
      x: new Spring(0, 230, 25, 0.05),
      y: new Spring(0, 230, 25, 0.05),
      r: new Spring(0, 200, 20, 0.02),
      s: new Spring(1, 240, 24, 0.0006),
      ox: new Spring(0, 340, 26, 0.05),
      oy: new Spring(0, 340, 26, 0.05),
      or: new Spring(0, 300, 22, 0.02),
      lift: new Spring(0, 460, 24, 0.05),
      pop: new Spring(0, 460, 20, 0.0006),
      rx: new Spring(0, 250, 11, 0.02),
      ry: new Spring(0, 250, 11, 0.02),
      rz: new Spring(0, 190, 10, 0.02),
      foil: new Spring(0, 150, 22, 0.002),
      sp: [],
      tiltX: 9,
      tiltY: 11,
      mx: 0.5,
      my: 0.5,
      gx: 0,
      gy: 0,
      o: 1,
      ot: 1,
      q: null,
      hover: false,
      moving: true,
      dirty: true,
      lastT: '',
      lastC: '',
      lastS: '',
      lastO: -1,
      drawn: el.dataset.drawn as Drawn,
      lastCrisp: false,
      hold: false,
    };
    b.sp = [b.x, b.y, b.r, b.s, b.ox, b.oy, b.or, b.lift, b.pop, b.rx, b.ry, b.rz, b.foil];
    bodies.push(b);
    return b;
  }

  function aimBody(
    b: CardBody,
    T: { x: number; y: number; r: number; s: number; o?: number; hold?: Hold; kick?: QueueTarget['kick'] },
  ) {
    b.x.t = T.x;
    b.y.t = T.y;
    b.r.t = T.r;
    b.s.t = T.s;
    if (T.o !== undefined) b.ot = T.o;
    if (T.hold !== undefined) b.hold = T.hold;
    if (T.kick) {
      b.x.v += T.kick.vx || 0;
      b.y.v += T.kick.vy || 0;
      b.r.v += T.kick.vr || 0;
      b.oy.v += T.kick.hop || 0;
    }
  }

  function placeBody(b: CardBody, T: { x: number; y: number; r: number; s: number }) {
    b.x.x = b.x.t = T.x;
    b.y.x = b.y.t = T.y;
    b.r.x = b.r.t = T.r;
    b.s.x = b.s.t = T.s;
    b.x.v = b.y.v = b.r.v = b.s.v = 0;
    b.dirty = true;
  }

  function snapBody(b: CardBody) {
    if (b.q) {
      const q = b.q;
      b.q = null;
      aimBody(b, q);
    }
    for (const s of b.sp) s.snap();
    b.o = b.ot;
    b.dirty = true;
  }

  const cards: CardItem[] = slots.map((slot, index) => {
    const card = slot.querySelector<HTMLElement>('.pm-card')!;
    const shadow = slot.querySelector<HTMLElement>('.pm-shadow')!;
    const hit = hits[index];
    const slug = slot.dataset.slug || '';
    const mark = hitsEl.querySelector<HTMLButtonElement>(`.pm-mark[data-mark="${slug}"]`);
    return {
      slug,
      category: slot.dataset.category || '',
      rank: 1,
      hay: {
        title: normalise(slot.dataset.title || ''),
        titleWords: normalise(slot.dataset.title || '').split(' '),
        category: normalise(slot.dataset.category || ''),
        keywords: normalise((slot.dataset.keywords || '').replace(/\|/g, ' ')).split(' '),
        summaryWords: normalise(slot.dataset.summary || '').split(' '),
      },
      index,
      slot,
      hit,
      mark,
      markBox: mark?.parentElement ?? null,
      lastTarget: '',
      phoneMark: slot.querySelector<HTMLButtonElement>('.pm-mobile-mark'),
      marked: false,
      body: mkBody(slot, card, shadow),
      vis: true,
      pose: null,
      k: index,
      zt: 0,
    };
  });

  // A keyword most cards share says nothing about any one of them, so it is not searched.
  const keywordUse = new Map<string, number>();
  for (const c of cards) for (const w of new Set(c.hay.keywords)) keywordUse.set(w, (keywordUse.get(w) ?? 0) + 1);
  for (const c of cards) c.hay.keywords = c.hay.keywords.filter((w) => (keywordUse.get(w) ?? 0) <= cards.length / 2);

  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);
  let savedMode: string | null = null;
  try {
    savedMode = sessionStorage.getItem(MODE_STORAGE_KEY);
  } catch {
    savedMode = null;
  }
  const initialMode =
    params.get('mode') === 'hand' || (!params.has('mode') && savedMode === 'hand')
      ? 'hand'
      : 'spread';

  let mode: 'spread' | 'hand' = initialMode;
  /** Which card of those dealt is first in the hand. */
  let handAt = 0;
  /** Fractional hand position while a finger is dragging the fan on touch. */
  let handDrag: number | null = null;
  try {
    handAt = Math.max(0, parseInt(sessionStorage.getItem(HAND_STORAGE_KEY) || '0', 10) || 0);
  } catch {
    handAt = 0;
  }
  let filter = 'All';
  let tokens: string[] = [];
  const searchBox = document.querySelector<HTMLElement>('[data-pm-search]');
  const searchChip = document.querySelector<HTMLElement>('[data-pm-search-chip]');
  const searchInput = searchBox?.querySelector<HTMLInputElement>('input') ?? null;
  const clearEls = Array.from(document.querySelectorAll<HTMLElement>('[data-pm-search-clear]'));
  const noMatchEl = field.querySelector<HTMLElement>('[data-pm-nomatch]');
  const countEl = field.querySelector<HTMLElement>('[data-pm-count]');
  let hovered: CardItem | null = null;
  /** The card currently held down with a mouse button, so a drag off or cancel still releases it. */
  let pressed: CardItem | null = null;
  /** The card whose ribbon place the pointer is close to. */
  let nearMark: CardItem | null = null;
  /** The card the pointer or keyboard is on. While there is one, the other cards' windows hold still, a shade darker. */
  let spot: CardItem | null = null;
  let spotTimer = 0;
  // Deck sounds: a tick as each card is dealt, timed on a phone from its animations, and a landing once a hand settles.
  const deckCancels = new Set<() => void>();
  /** The cards of a hand still sliding to rest, each with how near its place counts as there. */
  const settling = new Map<CardBody, number>();
  let phoneSoundGen = 0;
  let lastEdgeAt = -Infinity;
  let lastTickAt = -Infinity;
  const trackCancel = (off: () => void) => {
    deckCancels.add(off);
  };
  const cancelDeckSounds = () => {
    phoneSoundGen++;
    lastTickAt = -Infinity;
    settling.clear();
    for (const off of Array.from(deckCancels)) off();
    deckCancels.clear();
  };
  /** A tick as a card leaves for its place, higher from the first card dealt to the last. */
  const tickCard = (target: Element, share: number, at: number, pan?: number) => {
    const pitch = 0.88 + share * 0.26;
    trackCancel(playTactile(target, 'deal', { at, size: 1 / pitch, level: 20 * Math.log10(pitch), pan }));
  };
  const riffle = (x: number, level = 0) => {
    if (reduce) return;
    trackCancel(playTactile(field!, 'riffle', { level, pan: panOfX(x) }));
  };
  const tickPhone = (items: { anim: Animation; slot: HTMLElement }[]) => {
    if (!items.length || reduce) return;
    const gen = ++phoneSoundGen;
    void Promise.allSettled(items.map(({ anim }) => anim.ready)).then(() => {
      if (destroyed || gen !== phoneSoundGen) return;
      const ready = items
        .filter(({ anim }) => anim.playState === 'running' && anim.startTime !== null)
        .map(({ anim, slot }) => ({ slot, at: Number(anim.startTime) + Number(anim.effect!.getTiming().delay) }))
        .sort((a, b) => a.at - b.at);
      let last = -Infinity;
      const heard = ready
        .filter(({ at }) => {
          if (at - last < TICK_GAP) return false;
          last = at;
          return true;
        })
        .slice(0, PHONE_TICKS);
      heard.forEach(({ slot, at }, k) => tickCard(slot, k / Math.max(1, heard.length - 1), at));
    });
  };
  /** First card in sight while scrolled, kept so turning the phone or narrowing the window stays on it. */
  let anchor: { card: CardItem; top: number } | null = null;
  let restoredY: number | null = null;
  const restLift = () => (reduce ? 0 : 16);
  const restPop = () => (reduce ? 0 : 0.06);
  let gal: ReturnType<typeof computeLayout> | null = null;
  let raf = 0;
  let lastTick = 0;
  let destroyed = false;
  const ptr = { vx: 0, vy: 0 };
  /** Where the pointer is over the field, or null when it is elsewhere. */
  let over: { x: number; y: number } | null = null;
  /** True while any card is catching light from a pointer that is near it. */
  let glowing = false;
  /** The card under a finger on a touch screen wide enough for the full deck. */
  let touched: CardItem | null = null;

  function wake() {
    if (destroyed || isMobile()) return;
    if (!raf) {
      lastTick = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  function setDrawn(b: CardBody, drawn: Drawn) {
    // A card held over the deck is in sight wherever its place is.
    if (b.el.dataset.flying === 'home' && drawn === 'far') drawn = 'near';
    if (b.drawn === drawn) return;
    b.drawn = drawn;
    b.el.dataset.drawn = drawn;
    if (!spot) return;
    const dim = drawn === 'near' && b !== spot.body;
    b.el.classList.toggle('is-dim', dim);
    // It scrolls into sight already dark, where a fade would show.
    b.el.classList.toggle('is-dim-at-once', dim);
  }

  /** Whether a card at this height is out of sight, now or after the mat has scrolled `by` more. */
  function unseen(y: number, by = 0): boolean {
    const top = scrolledY - see().top;
    const h = gal?.ch ?? 0;
    return y + h < top - 80 + Math.min(0, by) || y - h > top + see().viewH + 80 + Math.max(0, by);
  }

  /** How much further a mat in motion goes in the next few frames. Without it the End key outruns the drawing. */
  let coming = 0;
  /** How far off the deck still is when it comes by under a card that flies home (flight.ts). */
  let passing = 0;
  let stopTimer = 0;

  /** Decided from where the card is and where it is going, so it is drawn before it shows. */
  function draw(b: CardBody) {
    const by = passing || coming;
    setDrawn(b, b.o <= 0.002 ? 'none' : unseen(b.y.x, by) && unseen(b.y.t, by) ? 'far' : 'near');
  }

  function render(b: CardBody, crisp: boolean) {
    draw(b);
    const x = b.x.x + b.ox.x - b.w / 2;
    const y = b.y.x + b.oy.x - b.h / 2;
    const r = b.r.x + b.or.x;
    const s = b.s.x;
    let t: string;
    if (crisp) {
      t = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
      if (Math.abs(r) > 0.01) t += ` rotate(${r.toFixed(2)}deg)`;
      if (Math.abs(s - 1) > 0.001) t += ` scale(${s.toFixed(3)})`;
    } else {
      t = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;
    }
    if (t !== b.lastT) {
      b.el.style.transform = t;
      b.lastT = t;
    }
    if (crisp !== b.lastCrisp) {
      b.el.style.willChange = crisp ? '' : 'transform';
      b.lastCrisp = crisp;
    }

    const L = b.lift.x;
    const P = b.pop.x;
    const rx = b.rx.x;
    const ry = b.ry.x;
    const rz = b.rz.x;
    const flat =
      Math.abs(L) < 0.05 &&
      Math.abs(P) < 0.0006 &&
      Math.abs(rx) < 0.02 &&
      Math.abs(ry) < 0.02 &&
      Math.abs(rz) < 0.02;
    const c =
      crisp && flat
        ? ''
        : `perspective(900px) translate3d(0,${(-L).toFixed(2)}px,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${(1 + P).toFixed(4)})`;
    if (c !== b.lastC) {
      b.card.style.transform = c;
      b.lastC = c;
    }

    const sh = `${(L * 0.25).toFixed(1)},${(L * 0.95).toFixed(1)},${(1 + L * 0.003).toFixed(3)},${clamp(1 - L * 0.022, 0.4, 1).toFixed(2)}`;
    if (sh !== b.lastS) {
      // It falls away from the lamp, down and a little to the right.
      const side = b.h * 0.007;
      const base = b.h * 0.025;
      // A shadow lying still is drawn into the mat. Only a moving one needs a layer of its own.
      b.shadow.style.transform =
        Math.abs(L) < 0.05
          ? `translate(${side.toFixed(1)}px,${base.toFixed(1)}px)`
          : `translate3d(${(side + L * 0.25).toFixed(1)}px,${(base + L * 0.95).toFixed(1)}px,0) scale(${(1 + L * 0.003).toFixed(3)})`;
      b.shadow.style.opacity = clamp(1 - L * 0.022, 0.4, 1).toFixed(2);
      b.lastS = sh;
    }

    if (b.o !== b.lastO) {
      b.el.style.opacity = b.o.toFixed(3);
      b.lastO = b.o;
    }

    // The light goes where the card leans, which is where the pointer is.
    const foil = clamp(b.foil.x, 0, 1);
    if (reduce) b.light(foil, LAMP.x, LAMP.y);
    else b.light(foil, 0.5 + (ry / b.tiltY + b.gx) / 2, 0.5 + (b.gy - rx / b.tiltX) / 2);
  }

  function tick(now: number) {
    raf = 0;
    if (destroyed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTick) / 1000));
    lastTick = now;
    const decay = Math.exp(-dt * 9);
    ptr.vx *= decay;
    ptr.vy *= decay;
    let busy = false;
    if (over || glowing) glow();

    for (const b of bodies) {
      if (b.q) {
        if (now >= b.q.at) {
          const q = b.q;
          b.q = null;
          aimBody(b, q);
          if (q.tick && !reduce && now - lastTickAt >= TICK_GAP) {
            lastTickAt = now;
            tickCard(q.tick.target, q.tick.share, performance.now(), q.tick.pan);
          }
        } else {
          busy = true;
        }
      }
      if (b.hover && !reduce) b.rz.t = clamp(ptr.vx * 0.0045, -4.5, 4.5);

      let moving = false;
      if (reduce) {
        for (const s of b.sp) {
          if (s.x !== s.t || s.v) {
            s.snap();
            b.dirty = true;
          }
        }
        if (b.o !== b.ot) {
          b.o = b.ot;
          b.dirty = true;
        }
      } else {
        const n = Math.ceil(dt / 0.008);
        const h = dt / n;
        for (const s of b.sp) {
          if (s.rest) {
            if (s.x !== s.t || s.v) {
              s.snap();
              b.dirty = true;
            }
            continue;
          }
          for (let i = 0; i < n; i++) s.step(h);
          moving = true;
        }
        if (b.o !== b.ot) {
          if (b.hold === 'edge' && b.ot < b.o) {
            if (Math.abs(b.x.t - b.x.x) < 24) b.o = b.ot;
          } else if (b.hold === 'pill' && b.ot < b.o) {
            const dist = Math.hypot(b.x.t - b.x.x, b.y.t - b.y.x);
            if (dist < 22) b.o = b.ot;
            else if (dist < 72) {
              b.o += (b.ot - b.o) * Math.min(1, dt * 26);
              if (Math.abs(b.ot - b.o) < 0.02) b.o = b.ot;
            }
          } else {
            b.o += (b.ot - b.o) * Math.min(1, dt * (b.ot > b.o ? 20 : 10));
            if (Math.abs(b.ot - b.o) < 0.012) b.o = b.ot;
          }
          moving = true;
        }
      }

      if (moving) {
        render(b, false);
        b.moving = true;
        busy = true;
      } else if (b.moving || b.dirty) {
        render(b, true);
        b.moving = false;
      }
      const near = settling.get(b);
      if (near !== undefined && !b.q && (!moving || Math.hypot(b.x.x - b.x.t, b.y.x - b.y.t) <= near)) {
        settling.delete(b);
        if (!settling.size) {
          trackCancel(
            playTactile(field!, 'land', { at: performance.now(), level: -8, size: 0.84, pan: panOfX((gal?.W ?? 0) / 2) }),
          );
        }
      }
      b.dirty = false;
    }

    if (busy || Math.abs(ptr.vx) > 6) raf = requestAnimationFrame(tick);
  }

  const scroller = field.closest<HTMLElement>('[data-pm-scroll]');
  const framed = () => Boolean(scroller) && getComputedStyle(scroller!).overflowY !== 'visible';
  const viewH = () => (framed() ? scroller!.clientHeight : window.innerHeight - 16);
  const fieldTop = () =>
    framed()
      ? field.getBoundingClientRect().top - scroller!.getBoundingClientRect().top + scroller!.scrollTop
      : field.getBoundingClientRect().top + window.scrollY;
  const minFieldH = () => Math.max(300, viewH() - fieldTop());

  // What placing the cards needs to know about the page, read in one pass. Layout and sound
  // then work from this, so dealing never asks the browser to measure between its own writes.
  interface Seen {
    w: number;
    minH: number;
    left: number;
    winW: number;
    /** How tall the part of the mat that shows is, and how far down it the field starts. */
    viewH: number;
    top: number;
    /** True when the mat scrolls inside its frame, false when the page scrolls. */
    framed: boolean;
    deck: { x: number; y: number };
  }
  let seen: Seen | null = null;
  const look = (): Seen => {
    const f = field!.getBoundingClientRect();
    const a = brandEl?.getBoundingClientRect();
    return {
      w: field!.clientWidth,
      minH: minFieldH(),
      left: f.left,
      winW: window.innerWidth,
      viewH: viewH(),
      top: fieldTop(),
      framed: framed(),
      deck: a ? { x: a.left - f.left + 22, y: a.top + a.height / 2 - f.top } : { x: 40, y: 0 },
    };
  };
  const see = (): Seen => (seen ??= look());
  /** How far the mat is scrolled, kept from its scroll events so that dealing never has to ask. */
  let scrolledY = framed() ? scroller!.scrollTop : window.scrollY;
  /** Where a point across the field sits between the speakers. */
  const panOfX = (x: number) => panAt(see().left + x, see().winW);

  /** Horizontal half-width of a card leaning by `deg` degrees. */
  const reach = (cw: number, ch: number, deg: number) => {
    const a = (Math.abs(deg) * Math.PI) / 180;
    return (cw * Math.cos(a) + ch * Math.sin(a)) / 2;
  };

  function computeLayout() {
    const W = see().w;
    const minH = see().minH;
    const vis = visible();
    const n = vis.length;
    const poses = new Map<CardItem, Pose>();
    /** Where a card waits when the hand is full without it: just past the end it is nearer. */
    const away = new Map<CardItem, Pose>();
    const zones: { x: number; y: number; w: number; h: number; r?: number }[] = [];
    let cw: number;
    let ch: number;
    let H: number;
    let spacing = 0;
    let gap = 0;
    let shown = n;
    let pagerY: number | null = null;

    const useHand = mode === 'hand' && !isMobile();

    if (!useHand) {
      gap = Math.round(clamp(W * 0.02, 16, 28));
      const side = 32;
      const inner = Math.max(240, W - side * 2);
      const rowGap = gap + 8;
      const padT = 24;
      const padB = 46;
      let cols = clamp(Math.floor((inner + gap) / (172 + gap)), 3, 5);
      const rows = Math.max(1, Math.ceil(n / cols));
      cols = Math.max(1, Math.min(cols, Math.ceil(n / rows)));
      cw = Math.floor(Math.min(228, (inner - (cols - 1) * gap) / cols));
      ch = Math.round(cw * 1.4);
      const Hc = padT + rows * ch + (rows - 1) * rowGap + padB;
      H = Math.max(Hc, minH);
      const off = Math.round((H - Hc) * 0.36);
      vis.forEach((c, k) => {
        const row = Math.floor(k / cols);
        const cnt = row === rows - 1 ? n - row * cols : cols;
        const col = k - row * cols;
        const rowW = cnt * cw + (cnt - 1) * gap;
        const x = Math.round((W - rowW) / 2) + col * (cw + gap) + cw / 2;
        const y = off + padT + row * (ch + rowGap) + ch / 2;
        poses.set(c, { x, y, r: 0 });
        zones.push({ x: x - cw / 2 - 7, y: y - ch / 2 - 7, w: cw + 14, h: ch + 14 });
      });
    } else {
      // A hand holds eleven cards. A longer deck is turned through it: cards leave by one
      // end and join at the other.
      const m = Math.min(n, HAND_MAX);
      shown = m;
      handAt = clamp(handAt, 0, n - m);
      const paged = n > m;
      // The pager, and the hint under it.
      const room = paged ? 56 : 0;
      const R = clamp(W * 1.15, 760, 1700);
      const fan = (w: number) => {
        const h = Math.round(w * 1.4);
        let across = m > 1 ? Math.min(w * 0.74, (W - w - 108) / (m - 1)) : 0;
        if (m > 1) {
          // Keep the leaning outer cards inside the rim (11 px) with room to breathe.
          const maxHalf = Math.max(w / 2, W / 2 - 28);
          for (let iter = 0; iter < 4; iter++) {
            const a = ((across / R) * (m - 1)) / 2;
            const half = R * Math.sin(a) + reach(w, h, (a * 180) / Math.PI);
            if (half <= maxHalf) break;
            across = Math.max(12, across - (half - maxHalf) / ((m - 1) / 2));
          }
        }
        const fall = R * (1 - Math.cos(((across / R) * (m - 1)) / 2));
        return { across, fall, tall: h + fall + 150 + room };
      };
      cw = Math.round(clamp(W * 0.165, 148, 228));
      // The cards give up some size to a low window, since a wheel turns the hand only where the mat has nowhere to scroll.
      while (cw > 148 && fan(cw).tall > minH) cw -= 1;
      ch = Math.round(cw * 1.4);
      const { across, fall: drop, tall } = fan(cw);
      spacing = across;
      const step = spacing / R;
      H = Math.max(tall, minH);
      const cy = Math.round(H / 2 - drop / 2 - 6 - room / 2);
      const onArc = (j: number): Pose => {
        const a = (j - (m - 1) / 2) * step;
        return { x: W / 2 + R * Math.sin(a), y: cy + R * (1 - Math.cos(a)), r: (a * 180) / Math.PI };
      };
      // A card outside the hand lies off the mat, past the end of the fan it is nearer.
      const off = (j: number, x: number): Pose => ({ ...onArc(j), x });
      const at = handDrag !== null ? handDrag : handAt;
      vis.forEach((c, k) => {
        const j = k - at;
        if (j > -1 && j < m) poses.set(c, onArc(j));
        else away.set(c, j <= -1 ? off(-2, -cw) : off(m + 1, W + cw));
      });
      if (m) {
        const aMax = (step * (m - 1)) / 2;
        const half = Math.min(W / 2 - 16, R * Math.sin(aMax) + reach(cw, ch, (aMax * 180) / Math.PI) + 14);
        zones.push({
          x: W / 2 - half,
          y: cy - ch / 2 - 26,
          w: half * 2,
          h: ch + drop + 62,
          r: 34,
        });
        if (paged) pagerY = cy - ch / 2 - 26 + ch + drop + 62 + 12;
      }
    }
    return { W, n, shown, cw, ch, H, poses, away, zones, spacing, gap, useHand, pagerY };
  }

  function drawZones(L: ReturnType<typeof computeLayout>) {
    while (zonesEl!.children.length < L.zones.length) {
      const z = document.createElement('div');
      z.className = 'pm-zone';
      zonesEl!.append(z);
    }
    Array.from(zonesEl!.children).forEach((z, i) => {
      const el = z as HTMLElement;
      const d = L.zones[i];
      el.hidden = !d;
      if (d) {
        el.style.cssText = `left:${Math.round(d.x)}px;top:${Math.round(d.y)}px;width:${Math.round(d.w)}px;height:${Math.round(d.h)}px;border-radius:${d.r || Math.round(L.cw * 0.0625 + 7)}px`;
      }
    });
  }

  function applyLayout(
    opts: {
      instant?: boolean;
      stagger?: number;
      delay0?: number;
      budget?: number;
      from?: { x: number; y: number } | null;
      hide?: { x: number; y: number } | null;
      sound?: 'deal' | 'turn' | 'settle';
      phoneFirst?: Map<CardItem, DOMRect> | null;
    } = {},
  ): number {
    field!.classList.toggle('is-live', !isMobile());
    const order = new Map(visible().map((c, i) => [c, i] as const));
    const {
      instant = false,
      stagger = 0,
      delay0 = 0,
      budget = 0,
      from = null,
      hide = null,
      sound,
      phoneFirst = null,
    } = opts;
    if (!instant) cancelDeckSounds();
    if (isMobile()) {
      wheelHost.removeEventListener('wheel', wheelHand);
      dealPhone(order, instant || reduce, phoneFirst, sound);
      return 0;
    }

    const L = (gal = computeLayout());
    field!.style.setProperty('--cw', `${L.cw}px`);
    field!.style.height = `${L.H}px`;
    drawZones(L);
    drawPager(L);

    const now = performance.now();
    const pillTarget = hide || from;
    const pillLeavers: CardItem[] = [];
    const stayers: { c: CardItem; p: Pose; k: number }[] = [];
    const newcomers: { c: CardItem; p: Pose; k: number }[] = [];

    for (const c of cards) {
      const k = order.get(c) ?? 0;
      c.slot.style.order = '';
      const b = c.body;
      const p = L.poses.get(c);
      c.pose = p || null;
      c.slot.dataset.filtered = p ? 'false' : 'true';
      b.w = L.cw;
      b.h = L.ch;
      b.hold = false;
      if (c.markBox) c.markBox.hidden = !p;
      if (!p) {
        c.hit.hidden = true;
        b.q = null;
        const w = L.away.get(c);
        if (w && b.o < 0.05) {
          placeBody(b, { ...w, s: 1 });
          b.ot = 0;
        } else if (w) {
          b.hold = 'edge';
          aimBody(b, { ...w, s: 1, o: 0 });
        } else if (!instant && !reduce && b.o >= 0.05 && !unseen(b.y.x) && pillTarget) {
          pillLeavers.push(c);
          continue;
        } else {
          // Kept inside the field: an unseen card lower than that would hold the mat's scroll open.
          const h = pillTarget || { x: b.x.t, y: b.y.t };
          aimBody(b, { x: h.x, y: Math.min(h.y, L.H - L.ch / 2), r: 0, s: 0.2, o: 0 });
        }
        if (instant || reduce || b.o < 0.05 || unseen(b.y.x)) snapBody(b);
        continue;
      }
      c.hit.hidden = false;
      c.k = k;
      window.clearTimeout(c.zt);
      c.slot.style.zIndex = c === hovered ? '999' : String(k + 1);
      c.slot.style.setProperty('--i', String(k));
      const T = { x: p.x, y: p.y, r: p.r, s: 1, o: 1 };
      // A card that is out of sight now and will be out of sight after is put straight in its
      // place. Moving it would cost the frames of the cards that can be seen.
      const still = unseen(p.y) && (b.o < 0.05 || unseen(b.y.x));
      if (instant || reduce || still) {
        b.q = null;
        aimBody(b, T);
        snapBody(b);
        continue;
      }
      if (b.o >= 0.05 && !unseen(b.y.x)) stayers.push({ c, p, k });
      else newcomers.push({ c, p, k });
    }

    // Phase 1: cards leaving for the pill sweep in one after another, nearest first, staying solid until close.
    let leaveSpan = 0;
    if (pillLeavers.length && pillTarget) {
      const hx = pillTarget.x;
      const hy = Math.min(pillTarget.y, L.H - L.ch / 2);
      pillLeavers.sort((a, b) => Math.hypot(a.body.x.x - hx, a.body.y.x - hy) - Math.hypot(b.body.x.x - hx, b.body.y.x - hy));
      const leaveStep = pillLeavers.length > 1 ? Math.min(8, 120 / (pillLeavers.length - 1)) : 0;
      leaveSpan = (pillLeavers.length - 1) * leaveStep;
      pillLeavers.forEach((c, i) => {
        const b = c.body;
        window.clearTimeout(c.zt);
        c.slot.style.zIndex = '0';
        const dx = b.x.x - hx;
        const tilt = Math.abs(dx) > 30 ? (dx < 0 ? 8 : -8) : i % 2 ? 8 : -8;
        const target = { x: hx, y: hy, r: tilt, s: 0.2, o: 0, hold: 'pill' as const };
        if (i === 0) aimBody(b, target);
        else b.q = { at: now + i * leaveStep, ...target };
      });
    }

    stayers.sort((a, b) => a.k - b.k);
    newcomers.sort((a, b) => a.k - b.k);

    let turn = 0;
    let staySpan = 0;
    let moved = 0;
    const markMover = (c: CardItem, p: Pose, hop: boolean) => {
      if (!sound || instant || reduce) return;
      const dist = Math.hypot(p.x - c.body.x.x, p.y - c.body.y.x);
      if (dist < 2 && !hop) return;
      moved++;
      if (sound === 'settle') settling.set(c.body, Math.max(4, dist * 0.03));
    };
    const ticks: NonNullable<QueueTarget['tick']>[] = [];
    const tickOf = (c: CardItem, p: Pose) => {
      if (sound !== 'deal') return;
      const tick = { target: c.hit, share: 0, pan: panOfX(p.x) };
      ticks.push(tick);
      return tick;
    };
    if (budget) {
      // Phase 2: cards already on the table slide to their new places first, clearing room for the new deal.
      const movingStayers = stayers.filter(
        ({ c, p }) => Math.hypot(p.x - c.body.x.x, p.y - c.body.y.x) >= 1 || Math.abs(p.r - c.body.r.x) >= 0.5 || Math.abs(1 - c.body.s.x) >= 0.01,
      );
      for (const { c, p } of stayers) {
        if (!movingStayers.some((m) => m.c === c)) {
          c.body.q = null;
          aimBody(c.body, { x: p.x, y: p.y, r: p.r, s: 1, o: 1 });
        }
      }
      const stayStep = movingStayers.length > 1 ? Math.min(12, 96 / (movingStayers.length - 1)) : 0;
      staySpan = movingStayers.length > 1 ? (movingStayers.length - 1) * stayStep : movingStayers.length ? 24 : 0;
      movingStayers.forEach(({ c, p, k }, i) => {
        const b = c.body;
        const T = { x: p.x, y: p.y, r: p.r, s: 1, o: 1 };
        const kick = { vr: (k % 2 ? 1 : -1) * 35 };
        markMover(c, p, false);
        if (i === 0) {
          b.q = null;
          aimBody(b, { ...T, kick });
        } else {
          b.q = { at: now + i * stayStep, ...T, kick, tick: tickOf(c, p) };
        }
      });

      // Phase 3: new cards are dealt last, paced to fit inside one brisk gesture.
      const newDelay = Math.max(
        pillLeavers.length ? Math.min(130, 55 + leaveSpan * 0.55) : 0,
        movingStayers.length ? Math.min(100, 32 + staySpan * 0.7) : 0,
      );
      const newStep = newcomers.length > 1 ? Math.min(stagger, Math.floor(budget / (newcomers.length - 1))) : 0;
      for (const { c, p, k } of newcomers) {
        const b = c.body;
        if (from && (b.o < 0.05 || unseen(b.y.x))) {
          b.o = b.ot = 0;
          placeBody(b, { x: from.x, y: from.y, r: k % 2 ? 12 : -12, s: 0.2 });
        }
        markMover(c, p, Boolean(from));
        b.q = {
          at: now + delay0 + newDelay + turn++ * newStep,
          x: p.x,
          y: p.y,
          r: p.r,
          s: 1,
          o: 1,
          kick: { vr: (k % 2 ? 1 : -1) * 70, hop: from ? -520 : 0 },
          tick: tickOf(c, p),
        };
      }
    } else {
      const dealt = [...stayers, ...newcomers].sort((a, b) => a.k - b.k);
      for (const { c, p, k } of dealt) {
        const b = c.body;
        const T = { x: p.x, y: p.y, r: p.r, s: 1, o: 1 };
        if (from && (b.o < 0.05 || unseen(b.y.x))) {
          b.o = b.ot = 0;
          placeBody(b, { x: from.x, y: from.y, r: k % 2 ? 12 : -12, s: 0.2 });
        }
        if (stagger || delay0) {
          markMover(c, p, Boolean(from));
          // A row just above the screen moves too, but takes no turn: the first card seen is dealt first.
          const above = p.y + L.ch / 2 < scrolledY - see().top;
          b.q = {
            at: now + delay0 + (above ? 0 : turn++) * stagger,
            ...T,
            kick: { vr: (k % 2 ? 1 : -1) * 70, hop: from ? -520 : 0 },
            tick: above ? undefined : tickOf(c, p),
          };
        } else {
          markMover(c, p, false);
          b.q = null;
          aimBody(b, T);
        }
      }
    }

    ticks.forEach((tick, i) => (tick.share = i / Math.max(1, ticks.length - 1)));
    if (moved && sound === 'turn') trackCancel(playTactile(field!, 'turn', { level: 2, pan: panOfX(L.W / 2) }));

    // A hand always shows one card: the last one pointed at, or else the one in the middle.
    if (L.useHand && handDrag === null && !hovered?.pose) {
      const held = visible().filter((c) => c.pose);
      const middle = held[Math.floor((held.length - 1) / 2)];
      if (middle) setHover(middle, true, true);
    }
    part();
    wake();
    return turn;
  }

  /** The pointer or the keyboard has left a card. In a hand it stays shown, lying flat. */
  function letGo(c: CardItem) {
    if (hovered !== c) return;
    if (!gal?.useHand) {
      setHover(null);
      return;
    }
    setNearMark(null);
    setSpot(null);
    c.body.lift.t = restLift();
    c.body.pop.t = restPop();
    c.body.rx.t = 0;
    c.body.ry.t = 0;
    wake();
  }

  // --- A hand longer than it can hold: the pager under the fan, and turning through it ---
  const pagerEl = field.querySelector<HTMLElement>('[data-pm-pager]');
  const pagerAt = pagerEl?.querySelector<HTMLElement>('[data-pm-page-at]') ?? null;
  const pagerButtons = Array.from(pagerEl?.querySelectorAll<HTMLButtonElement>('[data-pm-page]') ?? []);

  const hintEl = pagerEl?.querySelector<HTMLElement>('[data-pm-hand-hint]') ?? null;
  let known = false;
  try {
    known = localStorage.getItem(HAND_KNOWN_KEY) !== null;
  } catch {
    // Storage blocked: the hint shows on each visit.
  }
  /** The hand was scrolled or swiped, so the hint has done its work. */
  function knowHand() {
    if (known) return;
    known = true;
    hintEl?.classList.add('is-done');
    try {
      localStorage.setItem(HAND_KNOWN_KEY, '1');
    } catch {
      // Storage blocked
    }
  }

  const wheelHost = field.closest<HTMLElement>('.pm-mat') ?? field;

  function drawPager(L: ReturnType<typeof computeLayout>) {
    const paged = L.pagerY !== null;
    if (paged) wheelHost.addEventListener('wheel', wheelHand, { passive: false });
    else wheelHost.removeEventListener('wheel', wheelHand);
    field!.classList.toggle('is-paged', paged);
    if (!pagerEl) return;
    pagerEl.hidden = !paged;
    if (!paged) return;
    pagerEl.style.top = `${Math.round(L.pagerY!)}px`;
    // On a mat too low for the hand, a wheel scrolls the mat instead. The class fades the hint out.
    if (hintEl && !hintEl.classList.contains('is-done')) hintEl.hidden = known || (see().framed && L.H > see().minH + 1);
    const shownAt = clamp(Math.round(handDrag ?? handAt), 0, Math.max(0, L.n - L.shown));
    if (pagerAt) pagerAt.textContent = `${shownAt + 1}–${shownAt + L.shown} of ${L.n}`;
    for (const btn of pagerButtons) {
      const by = Number(btn.dataset.pmPage);
      btn.setAttribute('aria-disabled', String(by < 0 ? shownAt === 0 : shownAt + L.shown >= L.n));
    }
  }

  /** Where the pointer last was, and where it was resting when the hand turned or the deck scrolled. */
  let pointerAt: { x: number; y: number } | null = null;
  let restedAt: { x: number; y: number } | null = null;
  /** False while the pointer has stayed within 2 px of where it rested. */
  function points(e: PointerEvent): boolean {
    pointerAt = { x: e.clientX, y: e.clientY };
    if (restedAt && Math.hypot(e.clientX - restedAt.x, e.clientY - restedAt.y) < 2) return false;
    restedAt = null;
    return true;
  }

  let lastTurnSound = -Infinity;
  /** Turns the deck through the hand by so many cards. False when there is nowhere to turn. */
  function turnHand(by: number, opts: { riffle?: boolean; say?: boolean } = {}): boolean {
    const L = gal;
    if (!L || !L.useHand || L.pagerY === null) return false;
    const next = clamp(handAt + by, 0, L.n - L.shown);
    if (next === handAt) return false;
    cancelDeckSounds();
    handDrag = null;
    handAt = next;
    try {
      sessionStorage.setItem(HAND_STORAGE_KEY, String(handAt));
    } catch {
      // Storage blocked: the hand starts from its first card on the next page.
    }
    // A turned hand shows its new middle card, unless the keyboard is on one of its cards.
    // The cards slide under a pointer that has not moved, which is not pointing at them.
    restedAt = pointerAt;
    if (!hovered?.slot.classList.contains('is-focus')) setHover(null, true);
    applyLayout(opts.riffle ? { stagger: 14, sound: 'turn' } : {});
    if (!opts.riffle && !reduce) {
      const now = performance.now();
      if (now - lastTurnSound > 70) {
        lastTurnSound = now;
        playTactile(field!, 'edge', { pan: panOfX(L.W / 2) });
      }
    }
    if (opts.say && saidEl && gal) saidEl.textContent = `Cards ${handAt + 1} to ${handAt + gal.shown} of ${gal.n}.`;
    return true;
  }

  /** Brings a card that is waiting outside the hand into it. */
  function reveal(c: CardItem) {
    if (!gal?.useHand || c.pose || !c.vis) return;
    const at = visible().indexOf(c);
    if (at < 0) return;
    turnHand(at < handAt ? at - handAt : at - (handAt + gal.shown - 1));
  }

  function restHand() {
    handAt = 0;
    handDrag = null;
    try {
      sessionStorage.removeItem(HAND_STORAGE_KEY);
    } catch {
      // Storage blocked
    }
  }

  // --- Phone: the grid is laid out by CSS, so a change of cards is animated from where each
  //     card was to where the grid puts it. A card that leaves goes off the nearer side of
  //     the screen, and one that joins comes in from its side. ---
  const phoneMoves = new Set<Animation>();
  const phoneLeaving = new Map<CardItem, () => void>();
  const firstDeal = bodies.filter((b) => b.el.hasAttribute('data-deal'));
  function finishDeal() {
    for (const b of firstDeal) b.el.removeAttribute('data-deal');
    firstDeal.length = 0;
  }
  /** The page marks its cards to be dealt in before it knows the filter and the search. */
  function dealShown() {
    const vh = window.innerHeight;
    const dealt = visible()
      .map((c) => ({ c, at: c.slot.getBoundingClientRect() }))
      .filter(({ at }) => inSight(at, vh));
    finishDeal();
    let turn = 0;
    dealt.forEach(({ c, at }) => {
      c.slot.setAttribute('data-deal', '');
      c.slot.style.setProperty('--i', String(at.bottom > 0 ? turn++ : 0));
      firstDeal.push(c.body);
    });
  }
  const easeOf = (name: string, fallback: string) => getComputedStyle(root).getPropertyValue(name).trim() || fallback;

  function settlePhone() {
    if (phoneMoves.size) cancelDeckSounds();
    for (const a of phoneMoves) a.cancel();
    phoneMoves.clear();
    for (const done of Array.from(phoneLeaving.values())) done();
    phoneLeaving.clear();
  }

  function movePhone(c: CardItem, frames: Keyframe[], timing: KeyframeAnimationOptions, done?: () => void): Animation {
    const a = c.slot.animate(frames, { fill: 'backwards', ...timing });
    phoneMoves.add(a);
    const end = () => {
      phoneMoves.delete(a);
      done?.();
      a.cancel();
    };
    a.finished.then(end, () => phoneMoves.delete(a));
    return a;
  }

  const drawObserver = new IntersectionObserver(
    (entries) => {
      if (!isMobile()) return;
      for (const entry of entries) {
        const b = bodies.find((body) => body.el === entry.target);
        if (b) setDrawn(b, entry.isIntersecting ? 'near' : 'far');
      }
    },
    { rootMargin: `${AHEAD * 100}% 0px` },
  );
  field.dataset.watched = '';

  function capturePhone(): Map<CardItem, DOMRect> | null {
    if (!isMobile()) return null;
    const first = new Map<CardItem, DOMRect>();
    for (const c of cards) {
      if (c.slot.dataset.filtered !== 'true') first.set(c, c.slot.getBoundingClientRect());
    }
    return first;
  }

  function dealPhone(
    order: Map<CardItem, number>,
    instant: boolean,
    preFirst?: Map<CardItem, DOMRect> | null,
    sound?: 'deal' | 'turn' | 'settle',
  ) {
    const vh = window.innerHeight;
    const place = () => {
      for (const c of cards) {
        c.slot.dataset.filtered = c.vis ? 'false' : 'true';
        c.slot.style.order = String(order.get(c) ?? 0);
      }
    };
    const shown = preFirst ? Array.from(preFirst.keys()) : cards.filter((c) => c.slot.dataset.filtered !== 'true');
    const changed = cards.some((c) => c.vis !== shown.includes(c)) || shown.some((c) => c.slot.style.order !== String(order.get(c) ?? 0));
    if (instant || !changed) {
      settlePhone();
      place();
      const ahead = cards.map((c) => c.vis && isAhead(c.slot.getBoundingClientRect(), vh));
      cards.forEach((c, i) => setDrawn(c.body, ahead[i] ? 'near' : 'far'));
      return;
    }

    const vw = window.innerWidth;
    const first = preFirst ?? new Map<CardItem, DOMRect>();
    if (!preFirst) {
      for (const c of shown) first.set(c, c.slot.getBoundingClientRect());
    }
    settlePhone();
    finishDeal();

    const fieldBox = field!.getBoundingClientRect();
    place();
    const seenNow = (r: DOMRect) => r.bottom > 0 && r.top < vh;
    const leavers = shown.filter((c) => !c.vis && seenNow(first.get(c)!));
    for (const c of leavers) {
      const r = first.get(c)!;
      const st = c.slot.style;
      st.position = 'absolute';
      st.left = `${(r.left - fieldBox.left).toFixed(1)}px`;
      st.top = `${(r.top - fieldBox.top).toFixed(1)}px`;
      st.width = `${r.width.toFixed(1)}px`;
      st.height = `${r.height.toFixed(1)}px`;
      c.slot.dataset.filtered = 'false';
      setDrawn(c.body, 'near');
    }

    const leave = easeOf('--ease-leave', 'ease-in');
    const settle = easeOf('--ease-settle', 'ease-out');
    const toSide = (r: DOMRect) => (r.left + r.width / 2 < vw / 2 ? -(r.right + 24) : vw - r.left + 24);

    leavers.forEach((c, i) => {
      const r = first.get(c)!;
      const dx = toSide(r);
      const done = () => {
        phoneLeaving.delete(c);
        const st = c.slot.style;
        st.position = st.left = st.top = st.width = st.height = '';
        c.slot.dataset.filtered = c.vis ? 'false' : 'true';
      };
      phoneLeaving.set(c, done);
      movePhone(
        c,
        [
          { translate: '0 0', rotate: '0deg' },
          { translate: `${dx.toFixed(1)}px 14px`, rotate: `${dx < 0 ? -9 : 9}deg` },
        ],
        { duration: 300, delay: i * 28, easing: leave, fill: 'both' },
        done,
      );
    });

    // Measured together, before the first of them moves: an animation unsettles the page.
    const places = cards.filter((c) => c.vis).map((c) => [c, c.slot.getBoundingClientRect()] as const);
    // One that moves out of sight is put away by the observer, once it is there.
    for (const [c, r] of places) if (isAhead(r, vh)) setDrawn(c.body, 'near');
    let joined = 0;
    const arriving: { anim: Animation; slot: HTMLElement }[] = [];
    for (const [c, last] of places) {
      const was = first.get(c);
      if (was && inSight(was, vh)) {
        const dx = was.left - last.left;
        const dy = was.top - last.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
        setDrawn(c.body, 'near');
        const anim = movePhone(c, [{ translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px` }, { translate: '0 0' }], {
          duration: 420,
          delay: leavers.length ? 70 : 0,
          easing: settle,
        });
        arriving.push({ anim, slot: c.slot });
      } else if (inSight(last, vh)) {
        const dx = toSide(last);
        const anim = movePhone(
          c,
          [
            { translate: `${dx.toFixed(1)}px 14px`, rotate: `${dx < 0 ? -9 : 9}deg` },
            { translate: '0 0', rotate: '0deg' },
          ],
          { duration: 460, delay: (leavers.length ? 110 : 0) + joined++ * 36, easing: settle },
        );
        arriving.push({ anim, slot: c.slot });
      }
    }
    if (sound === 'deal') tickPhone(arriving);
    measureScroll();
  }

  function part() {
    const h = hovered;
    const L = gal;
    if (!L) return;
    for (const c of cards) {
      const b = c.body;
      let ox = 0;
      let oy = 0;
      let or = 0;
      if (c.pose && h && h.pose && !reduce) {
        if (c === h) {
          if (L.useHand) or = -c.pose.r * 0.45;
        } else if (L.useHand) {
          const d = c.k - h.k;
          const ad = Math.abs(d);
          const E = Math.max(0, L.cw * 1.03 - L.spacing);
          const f = d > 0 ? [0, 0.9, 0.8, 0.5, 0.25, 0.1][ad] || 0 : [0, 0.12, 0.05][ad] || 0;
          ox = Math.sign(d) * E * f;
          or = Math.sign(d) * Math.min(f, 0.5) * 4;
          oy = Math.min(f, 0.5) * 12;
          // Never push a leaning outer card through the rim (11 px rim + 12 px clear).
          const margin = 23;
          const ext = reach(L.cw, L.ch, c.pose.r + or);
          if (ox > 0) {
            const cap = Math.max(0, L.W - margin - (c.pose.x + ext));
            if (ox > cap) {
              or *= cap / ox;
              ox = cap;
            }
          } else if (ox < 0) {
            const cap = Math.max(0, c.pose.x - ext - margin);
            if (-ox > cap) {
              or *= cap / -ox;
              ox = -cap;
            }
          }
        } else {
          const dx = c.pose.x - h.pose.x;
          const dy = c.pose.y - h.pose.y;
          const pitch = L.cw + L.gap;
          if (Math.abs(dy) < 2) {
            const ad = Math.round(Math.abs(dx) / pitch);
            if (ad === 1) {
              ox = Math.sign(dx) * 11;
              or = Math.sign(dx) * 1.1;
            } else if (ad === 2) {
              ox = Math.sign(dx) * 4;
            }
          } else if (Math.abs(dy) < L.ch * 1.4 && Math.abs(dx) < pitch * 0.8) {
            oy = Math.sign(dy) * 8;
            if (Math.abs(dx) > 4) ox = Math.sign(dx) * 5;
          }
        }
      }
      b.ox.t = ox;
      b.oy.t = oy;
      b.or.t = or;
      // The hit target goes where the card is going, so a parted card's neighbour does not
      // keep the place it slid out of.
      if (c.pose) {
        const target = `translate(${Math.round(c.pose.x + ox - L.cw / 2)}px,${Math.round(c.pose.y + oy - L.ch / 2)}px) rotate(${(c.pose.r + or).toFixed(2)}deg)`;
        const ribbon = b.hover ? `${target} translate3d(0,${-b.lift.t}px,0) scale(${1 + b.pop.t})` : target;
        if (ribbon === c.lastTarget) continue;
        c.lastTarget = ribbon;
        c.hit.style.transform = target;
        if (c.markBox) c.markBox.style.transform = ribbon;
      }
    }
  }

  // Light does not stop at the edge of the card under the pointer. Cards near it catch some
  // too, on the side that faces it, so the pointer reads as one light moving over the mat.
  const GLOW = 0.36;
  const REACH = 0.5;
  function glow() {
    glowing = false;
    for (const c of cards) {
      const b = c.body;
      if (b.hover || c === touched) continue;
      let near = 0;
      if (over && c.pose && c.vis && !reduce) {
        const dx = over.x - (b.x.x + b.ox.x);
        const dy = over.y - (b.y.x + b.oy.x);
        const a = (-(b.r.x + b.or.x) * Math.PI) / 180;
        const u = (dx * Math.cos(a) - dy * Math.sin(a)) / b.w;
        const v = (dx * Math.sin(a) + dy * Math.cos(a)) / b.h;
        // How far the pointer is beyond the card's edge, in card widths.
        const far = Math.hypot(Math.max(0, Math.abs(u) - 0.5), Math.max(0, Math.abs(v) - 0.5) * (b.h / b.w));
        near = clamp(1 - far / REACH, 0, 1);
        near = near * near * (3 - 2 * near);
        if (near > 0) {
          b.gx = clamp(u, -1, 1) * near;
          b.gy = clamp(v, -1, 1) * near;
          b.dirty = true;
          glowing = true;
        }
      }
      if (near === 0 && (b.gx || b.gy)) {
        b.gx = 0;
        b.gy = 0;
        b.dirty = true;
      }
      b.foil.t = GLOW * near;
    }
  }

  function moveSpot(c: CardItem | null) {
    if (spot === c) return;
    spot = c;
    for (const b of bodies) {
      b.el.classList.remove('is-dim-at-once');
      if (b.drawn === 'near') b.el.classList.toggle('is-dim', c !== null && b !== c.body);
    }
  }

  function setSpot(c: CardItem | null) {
    window.clearTimeout(spotTimer);
    // Kept a moment, so a pointer crossing the gap between two cards does not wake the whole deck on the way.
    if (!c) spotTimer = window.setTimeout(() => moveSpot(null), 160);
    else moveSpot(c);
  }

  /** `auto` is for a card the deck raises on its own, like the middle of a hand: it is shown, not singled out. */
  function setHover(c: CardItem | null, quiet = false, auto = false) {
    setSpot(auto ? null : c);
    if (hovered === c) return;
    const prev = hovered;
    hovered = c;
    if (nearMark !== c) setNearMark(null);
    if (prev) {
      prev.hit.classList.remove('is-raised');
      const b = prev.body;
      b.hover = false;
      b.lift.t = 0;
      b.pop.t = 0;
      b.rx.t = 0;
      b.ry.t = 0;
      b.rz.t = 0;
      b.foil.t = 0;
      window.clearTimeout(prev.zt);
      prev.zt = window.setTimeout(() => {
        if (hovered !== prev) prev.slot.style.zIndex = String(prev.k + 1);
      }, 150);
    }
    if (c && c.pose) {
      const b = c.body;
      b.hover = true;
      b.lift.t = restLift();
      b.pop.t = restPop();
      b.foil.t = reduce ? 0.5 : 1;
      b.mx = 0.5;
      b.my = 0.5;
      b.gx = 0;
      b.gy = 0;
      if (!reduce) b.lift.v += 90;
      window.clearTimeout(c.zt);
      c.slot.style.zIndex = '999';
      c.hit.classList.add('is-raised');
      if (!quiet && gal?.useHand && !reduce && !c.slot.classList.contains('is-focus')) {
        const now = performance.now();
        if (now - lastEdgeAt >= 70) {
          lastEdgeAt = now;
          playTactile(c.hit, 'edge', { level: -3, pan: panOfX(c.pose.x) });
        }
      }
    }
    part();
    wake();
  }

  /** Where a pointer is on a card, -1 to 1 each way from its centre. */
  function onCard(c: CardItem, e: { clientX: number; clientY: number }) {
    const p = c.pose;
    if (!p || !gal) return null;
    const b = c.body;
    const fr = field!.getBoundingClientRect();
    const dx = e.clientX - fr.left - (p.x + b.ox.t);
    const dy = e.clientY - fr.top - (p.y + b.oy.t);
    const a = (-(p.r + b.or.t) * Math.PI) / 180;
    const sx = dx * Math.cos(a) - dy * Math.sin(a);
    const sy = dx * Math.sin(a) + dy * Math.cos(a) + b.lift.t;
    const scale = 1 + b.pop.t;
    return {
      u: clamp(sx / ((gal.cw / 2) * scale), -1, 1),
      v: clamp(sy / ((gal.ch / 2) * scale), -1, 1),
    };
  }

  function setNearMark(c: CardItem | null) {
    if (nearMark === c) return;
    nearMark?.slot.classList.remove('is-near');
    nearMark?.mark?.classList.remove('is-near');
    nearMark = c;
    c?.slot.classList.add('is-near');
    c?.mark?.classList.add('is-near');
  }

  /**
   * The place for a ribbon stays hidden until the pointer comes close to it, so a raised
   * card is not marked by a shape nobody asked for. Once out, it takes a wider move to put
   * it away, so it does not flicker at the edge.
   */
  function seekMark(c: CardItem, u: number, v: number) {
    if (!c.mark) return;
    const away = Math.hypot((u - MARK_U) * 10, (v - MARK_V) * 14);
    if (away < (nearMark === c ? MARK_FAR : MARK_NEAR)) setNearMark(c);
    else if (nearMark === c) setNearMark(null);
  }

  /** Puts the light where the pointer is, without tilting the card. */
  function aimLight(c: CardItem, e: PointerEvent) {
    const at = onCard(c, e);
    if (!at) return;
    const b = c.body;
    b.gx = at.u;
    b.gy = at.v;
    b.dirty = true;
  }

  function aimHover(c: CardItem, e: { clientX: number; clientY: number; movementX?: number; movementY?: number }) {
    const at = onCard(c, e);
    const b = c.body;
    if (!at) return;
    const { u, v } = at;
    seekMark(c, u, v);
    if (reduce) return;
    b.ry.t = u * b.tiltY;
    b.rx.t = -v * b.tiltX;
    b.mx = (u + 1) / 2;
    b.my = (v + 1) / 2;
    const mx = clamp(e.movementX || 0, -40, 40);
    const my = clamp(e.movementY || 0, -40, 40);
    b.ry.v += mx * 1.5;
    b.rx.v -= my * 1.5;
    ptr.vx += mx * 8.5;
    ptr.vy += my * 8.5;
    b.dirty = true;
    wake();
  }

  const listeners: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(
    el: EventTarget,
    ev: K | string,
    fn: EventListener,
    opts?: AddEventListenerOptions,
  ) => {
    el.addEventListener(ev, fn, opts);
    listeners.push(() => el.removeEventListener(ev, fn, opts));
  };

  for (const c of cards) {
    on(c.hit, 'pointerenter', (e) => {
      const pe = e as PointerEvent;
      if (pe.pointerType === 'touch' || !points(pe)) return;
      setHover(c);
      aimHover(c, pe);
    });
    on(c.hit, 'pointermove', (e) => {
      const pe = e as PointerEvent;
      if (pe.pointerType === 'touch' || !points(pe)) return;
      if (hovered !== c) setHover(c);
      aimHover(c, pe);
    });
    on(c.hit, 'pointerleave', (e) => {
      // The ribbon is part of the card: a pointer that moves onto it has not left.
      if (c.mark && (e as PointerEvent).relatedTarget === c.mark) return;
      // Cards passing under a resting pointer change nothing until the deck stops, or its shade would flash at each turn of the wheel.
      if (!scrollQuiet && !c.slot.classList.contains('is-focus')) letGo(c);
    });
    on(c.hit, 'focus', () => {
      if (!c.hit.matches(':focus-visible')) return;
      c.slot.classList.add('is-focus');
      setHover(c, true);
      // No pointer to tilt it, so a focused card turns a little to the lamp and shows its foil.
      if (!reduce) {
        c.body.ry.t = -3.5;
        c.body.rx.t = 2.5;
      }
    });
    on(c.hit, 'blur', (e) => {
      c.slot.classList.remove('is-focus');
      if (c.mark && (e as FocusEvent).relatedTarget === c.mark) return;
      letGo(c);
    });
    // A press dips the card before it leaves, so the click has weight. It goes down
    // hardest at the corner that was pressed.
    on(c.hit, 'pointerdown', (e) => {
      const pe = e as PointerEvent;
      if (pe.button !== 0) return;
      const b = c.body;
      if (pe.pointerType === 'touch') {
        // A finger has no hover: the card lights where it is touched for as long as it is held.
        if (isMobile() || !c.pose || reduce) return;
        touched = c;
        aimLight(c, pe);
        b.foil.t = 1;
        b.pop.t = -0.015;
        wake();
        return;
      }
      if (hovered !== c) return;
      pressed = c;
      if (reduce) return;
      b.lift.t = 5;
      b.pop.t = -0.012;
      b.lift.v -= 140;
      b.ry.v += (b.mx - 0.5) * 48;
      b.rx.v -= (b.my - 0.5) * 42;
      wake();
    });
    on(c.hit, 'pointerup', () => {
      if (pressed === c) pressed = null;
      if (hovered !== c) return;
      c.body.lift.t = restLift();
      c.body.pop.t = restPop();
      wake();
    });
    for (const name of ['pointerup', 'pointercancel', 'pointerleave']) {
      on(c.hit, name, () => {
        if (touched !== c) return;
        touched = null;
        c.body.foil.t = 0;
        c.body.pop.t = 0;
        wake();
      });
    }
    on(c.hit, 'click', () => {
      cancelDeckSounds();
      const isCard = c.hit.getAttribute('href')?.startsWith('/details/');
      playTactile(c.hit, reduce || !isCard ? 'press' : 'pick', { pan: c.pose ? panOfX(c.pose.x) : undefined });
    });
  }

  const releasePress = (cancel: boolean) => {
    if (touched) {
      touched.body.foil.t = 0;
      touched.body.pop.t = 0;
      touched = null;
      wake();
    }
    if (!pressed) return;
    const c = pressed;
    pressed = null;
    const stillOn =
      !cancel && (c.hit.matches(':hover') || c.mark?.matches(':hover') || c.slot.classList.contains('is-focus'));
    if (stillOn && hovered === c) {
      c.body.lift.t = restLift();
      c.body.pop.t = restPop();
      wake();
    } else {
      letGo(c);
    }
  };
  on(window, 'pointerup', () => releasePress(false));
  on(window, 'pointercancel', () => releasePress(true));

  // --- Bookmarks: a ribbon marks a card to come back to, and one pill deals only those ---
  const marksPill = filtersEl.querySelector<HTMLElement>('[data-cat="Bookmarked"]');
  const marksCount = marksPill?.querySelector<HTMLElement>('[data-pm-marks-count]') ?? null;
  const noMarksEl = field.querySelector<HTMLElement>('[data-pm-nomarks]');
  const saidEl = field.querySelector<HTMLElement>('[data-pm-said]');
  let marksTimer = 0;

  function showMark(c: CardItem) {
    c.slot.classList.toggle('is-marked', c.marked);
    for (const btn of [c.mark, c.phoneMark]) {
      if (!btn) continue;
      btn.setAttribute('aria-pressed', String(c.marked));
      btn.title = c.marked ? 'Remove bookmark' : 'Bookmark';
    }
  }

  function showCount(bump = false) {
    if (!marksPill || !marksCount) return;
    const n = cards.filter((c) => c.marked).length;
    marksCount.style.setProperty('--digits', String(n).length > 1 ? String(String(n).length) : '1');
    marksPill.classList.toggle('has-marks', n > 0);
    syncPillCounts();
    if (!bump || reduce) return;
    for (const part of Array.from(marksPill.children)) {
      part.animate([{ transform: 'translateY(-3px) scale(1.35)' }, { transform: 'none' }], {
        duration: 420,
        easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)',
      });
    }
  }

  function readMarks() {
    const kept = bookmarks();
    for (const c of cards) {
      c.marked = Boolean(c.mark) && kept.has(c.slug);
      showMark(c);
    }
    showCount();
  }

  const activeTokens = new Map<CardItem, () => void>();

  /** A small ribbon leaves the card for the pill, which is where bookmarked cards are found. */
  function sendRibbon(c: CardItem, done: () => void) {
    activeTokens.get(c)?.();
    const ribbon = c.slot.querySelector<HTMLElement>('.pm-ribbon');
    if (reduce || !ribbon || !marksPill) {
      done();
      return;
    }
    const from = ribbon.getBoundingClientRect();
    const pill = marksPill.getBoundingClientRect();
    const row = (marksPill.closest<HTMLElement>('[data-pm-scroll]') ?? filtersEl!).getBoundingClientRect();
    const fx = from.left + from.width / 2;
    const fy = from.top + from.height / 2;
    const px = clamp(pill.left + pill.width / 2, row.left + 12, row.right - 12);
    const dx = px - fx;
    const dy = pill.top + pill.height / 2 - fy;

    const token = document.createElement('i');
    const inner = document.createElement('i');
    token.className = 'pm-token';
    token.setAttribute('aria-hidden', 'true');
    token.style.left = `${fx.toFixed(1)}px`;
    token.style.top = `${fy.toFixed(1)}px`;
    for (const name of ['--card-c', '--card-lo']) token.style.setProperty(name, c.slot.style.getPropertyValue(name));
    token.append(inner);
    document.body.append(token);

    // Across at an even pace and up quickly, which bends the path into an arc.
    const duration = clamp(Math.hypot(dx, dy) * 0.5 + 300, 380, 640);
    const slide = token.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx.toFixed(1)}px)` }], {
      duration,
      easing: 'cubic-bezier(0.45, 0, 0.55, 1)',
      fill: 'forwards',
    });
    const flight = inner.animate(
      [
        { transform: 'translateY(0) scale(1)', opacity: 1 },
        { opacity: 1, offset: 0.8 },
        { transform: `translateY(${dy.toFixed(1)}px) scale(0.5)`, opacity: 0 },
      ],
      { duration, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'forwards' },
    );
    let cancelled = false;
    let cancelTuck: (() => void) | null = null;
    void flight.ready.then(() => {
      if (cancelled || destroyed) return;
      const at = Number(flight.startTime) + Number(flight.effect!.getComputedTiming().endTime);
      cancelTuck = playTactile(marksPill, 'tuck', { at, pan: panAt(px, window.innerWidth) });
    });
    const cancel = () => {
      if (cancelled) return;
      cancelled = true;
      cancelTuck?.();
      cancelTuck = null;
      activeTokens.delete(c);
      slide.cancel();
      flight.cancel();
      token.remove();
    };
    activeTokens.set(c, cancel);
    const land = () => {
      if (cancelled) return;
      activeTokens.delete(c);
      token.remove();
      if (!destroyed) done();
    };
    flight.finished.then(land, cancel);
  }

  function redealMarks() {
    cancelDeckSounds();
    setHover(null, true);
    recompute();
    announce(true);
    const phoneFirst = capturePhone();
    const pt = pillPoint(marksPill);
    applyLayout({ stagger: 26, budget: 280, from: pt, hide: pt, phoneFirst, sound: 'deal' });
    announce();
  }

  function toggleMark(c: CardItem, from: HTMLElement) {
    cancelDeckSounds();
    const held = document.activeElement === from;
    c.marked = !c.marked;
    setBookmark(c.slug, c.marked);
    showMark(c);
    // On a touch screen the button goes with its ribbon, and focus passes to the card.
    if (held && from.offsetParent === null) {
      const link = from === c.mark ? c.hit : c.slot.querySelector<HTMLElement>('.pm-mobile-link');
      link?.focus({ preventScroll: true });
    }
    playTactile(from, 'ribbon', {
      ...(c.marked ? {} : { size: 1.2, level: -3 }),
      pan: c.pose && !isMobile() ? panOfX(c.pose.x) : undefined,
    });
    const title = c.slot.dataset.title || 'this card';
    if (saidEl) saidEl.textContent = c.marked ? `Bookmarked ${title}.` : `Removed the bookmark from ${title}.`;

    // The card answers: it jumps and flashes when marked, and sags when the ribbon goes.
    if (c.pose && !isMobile() && !reduce) {
      const b = c.body;
      b.lift.v += c.marked ? 170 : -90;
      b.rz.v += c.marked ? -55 : 30;
      if (c.marked) b.foil.v += 6;
      wake();
    }

    if (c.marked) {
      sendRibbon(c, () => showCount(true));
    } else {
      activeTokens.get(c)?.();
      showCount(true);
    }

    // Among the bookmarked cards, one that loses its ribbon leaves once the ribbon has gone.
    if (filter !== 'Bookmarked') return;
    window.clearTimeout(marksTimer);
    marksTimer = window.setTimeout(redealMarks, 300);
  }

  /** A finger cannot bring a hidden ribbon out, so a touch where one would go opens the card. */
  function pressMark(c: CardItem, from: HTMLElement, link: HTMLElement, e: Event) {
    if (!c.marked && (e as PointerEvent).pointerType === 'touch') link.click();
    else toggleMark(c, from);
  }

  for (const c of cards) {
    const mark = c.mark;
    if (mark) {
      on(mark, 'click', (e) => pressMark(c, mark, c.hit, e));
      on(mark, 'pointerenter', (e) => {
        const pe = e as PointerEvent;
        if (pe.pointerType === 'touch' || !points(pe)) return;
        c.slot.classList.add('is-marking');
        setHover(c);
        aimHover(c, pe);
      });
      on(mark, 'pointermove', (e) => {
        const pe = e as PointerEvent;
        if (pe.pointerType === 'touch' || !points(pe)) return;
        if (hovered !== c) setHover(c);
        aimHover(c, pe);
      });
      on(mark, 'pointerleave', (e) => {
        c.slot.classList.remove('is-marking');
        if ((e as PointerEvent).relatedTarget === c.hit) return;
        if (!mark.matches(':focus-visible')) letGo(c);
      });
      on(mark, 'focus', () => {
        if (!mark.matches(':focus-visible')) return;
        c.slot.classList.add('is-marking');
        setHover(c, true);
        if (!reduce) {
          c.body.ry.t = -3.5;
          c.body.rx.t = 2.5;
        }
      });
      on(mark, 'blur', () => {
        c.slot.classList.remove('is-marking');
        if (!c.hit.matches(':hover')) letGo(c);
      });
    }
    const phoneMark = c.phoneMark;
    const phoneLink = c.slot.querySelector<HTMLElement>('.pm-mobile-link');
    if (phoneMark && phoneLink) on(phoneMark, 'click', (e) => pressMark(c, phoneMark, phoneLink, e));
  }

  const stopMarks = onBookmarksElsewhere(() => {
    readMarks();
    if (filter === 'Bookmarked') redealMarks();
  });

  function noteAnchor() {
    if (gal?.useHand || scrolledY <= 2) {
      anchor = null;
      restoredY = null;
      return;
    }
    if (restoredY !== null && Math.abs(scrolledY - restoredY) <= 2) return;
    restoredY = null;
    if (!isMobile() && gal) {
      const line = see().framed ? scrolledY : scrolledY - see().top;
      for (const c of visible()) {
        if (c.pose && c.pose.y >= line) {
          anchor = { card: c, top: c.pose.y - gal.ch / 2 - line };
          return;
        }
      }
      return;
    }
    let best: { card: CardItem; top: number; left: number } | null = null;
    const near = visible().filter((c) => c.body.drawn === 'near');
    const pool = near.length ? near : visible();
    const scan = (list: CardItem[]) => {
      for (const c of list) {
        if (!c.vis) continue;
        const r = c.slot.getBoundingClientRect();
        if (r.height <= 0 || r.top + r.height / 2 < 0) continue;
        if (!best || r.top < best.top - 1 || (Math.abs(r.top - best.top) <= 1 && r.left < best.left)) {
          best = { card: c, top: r.top, left: r.left };
        }
      }
    };
    scan(pool);
    if (!best && pool.length !== cards.length) scan(visible());
    if (best) anchor = { card: (best as { card: CardItem; top: number }).card, top: (best as { card: CardItem; top: number }).top };
  }

  function restoreAnchor() {
    if (anchor && anchor.card.vis && !gal?.useHand) {
      const wantTop = clamp(anchor.top, -48, Math.max(24, see().viewH * 0.35));
      if (!isMobile() && anchor.card.pose && gal) {
        const cardTop = anchor.card.pose.y - gal.ch / 2;
        const target = Math.max(0, (see().framed ? 0 : see().top) + cardTop - wantTop);
        (see().framed ? scroller! : window).scrollTo({ top: target, behavior: 'instant' });
        scrolledY = see().framed ? scroller!.scrollTop : window.scrollY;
        restoredY = scrolledY;
      } else if (isMobile()) {
        const r = anchor.card.slot.getBoundingClientRect();
        const target = Math.max(0, window.scrollY + r.top - wantTop);
        window.scrollTo({ top: target, behavior: 'instant' });
        scrolledY = window.scrollY;
        restoredY = scrolledY;
        const vh = window.innerHeight;
        for (const c of cards) setDrawn(c.body, c.vis && isAhead(c.slot.getBoundingClientRect(), vh) ? 'near' : 'far');
      }
    } else {
      scrolledY = see().framed ? scroller!.scrollTop : window.scrollY;
    }
    if (!isMobile()) {
      for (const b of bodies) {
        render(b, true);
        b.moving = false;
        b.dirty = false;
      }
    }
    measureScroll();
  }

  let scrollQuiet = false;

  /** Lets whatever sits under a resting pointer answer once a scroll has stopped. */
  function answerPointer() {
    if (isMobile() || !pointerAt) return;
    const { x, y } = pointerAt;
    const hitEl = document.elementFromPoint(x, y);
    if (!hitEl || !field!.contains(hitEl)) {
      over = null;
      if (hovered && !hovered.slot.classList.contains('is-focus') && !gal?.useHand) setHover(null, true);
      wake();
      return;
    }
    const fr = field!.getBoundingClientRect();
    over = { x: x - fr.left, y: y - fr.top };
    const markEl = hitEl.closest<HTMLButtonElement>('.pm-mark');
    const cardHit = hitEl.closest<HTMLAnchorElement>('.pm-hit');
    const target = markEl
      ? cards.find((c) => c.mark === markEl)
      : cardHit
        ? cards.find((c) => c.hit === cardHit)
        : undefined;
    if (target && target.pose && target.vis) {
      if (markEl) target.slot.classList.add('is-marking');
      setHover(target);
      aimHover(target, { clientX: x, clientY: y });
    } else if (hovered && !hovered.slot.classList.contains('is-focus') && !gal?.useHand) {
      setHover(null, true);
    }
    wake();
  }

  const endScroll = () => {
    stopTimer = 0;
    coming = 0;
    if (!isMobile()) {
      for (const b of bodies) draw(b);
      if (scrollQuiet) {
        scrollQuiet = false;
        restedAt = null;
        if (pointerAt) answerPointer();
        else if (hovered && !hovered.slot.classList.contains('is-focus') && !gal?.useHand) setHover(null, true);
      }
    }
  };

  const quietForScroll = () => {
    scrollQuiet = true;
    if (pointerAt && !restedAt) restedAt = pointerAt;
    if (over) {
      over = null;
      wake();
    }
    window.clearTimeout(stopTimer);
    stopTimer = window.setTimeout(endScroll, 220);
  };

  const keepScroll = () => {
    // A resize can clamp scroll to 0 before the observer re-measures; keep the old anchor for it.
    if (seen && (seen.winW !== window.innerWidth || seen.framed !== framed())) return;
    const before = scrolledY;
    scrolledY = see().framed ? scroller!.scrollTop : window.scrollY;
    const step = scrolledY - before;
    if (step) cancelDeckSounds();
    // A jump has arrived already.
    coming = Math.abs(step) > see().viewH ? 0 : step * 6;
    // One that stops short sends no last event, and Chrome can send scrollend between wheel ticks.
    window.clearTimeout(stopTimer);
    if (!isMobile()) {
      if (step) quietForScroll();
      else if (coming) stopTimer = window.setTimeout(endScroll, 220);
      for (const b of bodies) draw(b);
    }
    noteAnchor();
  };
  on(window, 'scroll', keepScroll, { passive: true });
  if (scroller) on(scroller, 'scroll', keepScroll, { passive: true });

  // --- Turning a long hand: the pager, the wheel, a swipe, and the arrow keys ---
  for (const btn of pagerButtons) {
    on(btn, 'click', () => {
      if (btn.getAttribute('aria-disabled') === 'true') return;
      turnHand(Number(btn.dataset.pmPage) * Math.floor(HAND_MAX / 2), { riffle: true, say: true });
    });
  }

  // A wheel turns the hand a card at a time. Up and down only do so when the mat has
  // nowhere to scroll, so the page is never held back.
  let wheelRun = 0;
  function wheelHand(we: WheelEvent) {
    if (!gal || we.ctrlKey || (pressCard?.active && pressCard.card)) return;
    if (we.target instanceof Element) {
      if (we.target.closest('.pm-site-menu')) return;
      const sideScroll = we.target.closest<HTMLElement>('[data-pm-scroll="x"]');
      if (sideScroll && Math.abs(we.deltaX) > Math.abs(we.deltaY) && sideScroll.scrollWidth - sideScroll.clientWidth > 1) {
        return;
      }
    }
    const unit = we.deltaMode === 1 ? 32 : 1;
    const tall = scroller ? scroller.scrollHeight - scroller.clientHeight > 1 : false;
    const across = Math.abs(we.deltaX) > Math.abs(we.deltaY) ? we.deltaX : we.shiftKey || !tall ? we.deltaY : 0;
    if (!across) return;
    const by = Math.sign(across);
    if ((by < 0 && handAt === 0) || (by > 0 && handAt + gal.shown >= gal.n)) {
      wheelRun = 0;
      return;
    }
    we.preventDefault();
    pointerAt = { x: we.clientX, y: we.clientY };
    if (wheelRun * across < 0) wheelRun = 0;
    wheelRun += across * unit;
    const steps = Math.trunc(wheelRun / 90);
    if (!steps) return;
    wheelRun -= steps * 90;
    if (turnHand(clamp(steps, -2, 2))) knowHand();
  }
  listeners.push(() => wheelHost.removeEventListener('wheel', wheelHand));

  // Visual hit-testing and press tracking: painted cards animate via springs while `.pm-hit` sits
  // at each card's resting pose, and scroll inertia, wheel turns or search redeals can move `.pm-hit`
  // between pointerdown and pointerup. Remember which visible card was pressed so clicks land on it.
  let pressCard: { card: CardItem | null; x: number; y: number; reroute: boolean; active: boolean } | null = null;
  let clearPressTimer = 0;
  let searchDeferred = false;

  const isSettled = (c: CardItem): boolean => {
    const b = c.body;
    return (
      !b.q &&
      b.o > 0.9 &&
      Math.abs(b.x.x - b.x.t) < 2 &&
      Math.abs(b.y.x - b.y.t) < 2 &&
      Math.abs(b.ox.x - b.ox.t) < 2 &&
      Math.abs(b.oy.x - b.oy.t) < 2 &&
      Math.abs(b.r.x - b.r.t) < 1 &&
      Math.abs(b.s.x - b.s.t) < 0.02
    );
  };

  function cardAtVisual(clientX: number, clientY: number): CardItem | null {
    if (!gal || isMobile()) return null;
    const fr = field!.getBoundingClientRect();
    const fx = clientX - fr.left;
    const fy = clientY - fr.top;
    const hitBody = (c: CardItem): boolean => {
      if (!c.vis || !c.pose) return false;
      const b = c.body;
      if (b.o < 0.25) return false;
      const cx = b.x.x + b.ox.x;
      const cy = b.y.x + b.oy.x;
      const a = (-(b.r.x + b.or.x) * Math.PI) / 180;
      const dx = fx - cx;
      const dy = fy - cy;
      const lx = dx * Math.cos(a) - dy * Math.sin(a);
      const ly = dx * Math.sin(a) + dy * Math.cos(a) + b.lift.x * b.s.x;
      const sc = b.s.x * (1 + b.pop.x);
      return Math.abs(lx) <= (b.w * sc) / 2 && Math.abs(ly) <= (b.h * sc) / 2;
    };
    if (hovered && hitBody(hovered)) return hovered;
    let top: CardItem | null = null;
    for (const c of cards) {
      if (c === hovered || !hitBody(c)) continue;
      if (!top || c.k >= top.k) top = c;
    }
    return top;
  }

  // A finger drags the hand sideways with inertia. The tap that would follow such a drag opens nothing.
  let swipe: {
    id: number;
    x: number;
    y: number;
    startAt: number;
    lastX: number;
    lastT: number;
    vx: number;
    stepPx: number;
    lastNotch: number;
    on: boolean;
  } | null = null;
  let swipedAt = -Infinity;
  on(field, 'pointerdown', (e) => {
    const pe = e as PointerEvent;
    // A new press begins a new gesture; only the synthetic click from the swipe itself is suppressed.
    swipedAt = -Infinity;
    window.clearTimeout(clearPressTimer);
    clearPressTimer = 0;
    pressCard = null;
    if (pe.isTrusted && pe.button === 0 && !isMobile() && !(pe.target instanceof Element && pe.target.closest('button'))) {
      const hitEl = pe.target instanceof Element ? pe.target.closest<HTMLAnchorElement>('.pm-hit') : null;
      const hitCard = hitEl ? (cards.find((c) => c.hit === hitEl) ?? null) : null;
      if (hitCard && !raf && isSettled(hitCard)) {
        pressCard = { card: hitCard, x: pe.clientX, y: pe.clientY, reroute: false, active: true };
      } else {
        const visual = cardAtVisual(pe.clientX, pe.clientY);
        if (visual && visual !== hitCard) {
          pressCard = { card: visual, x: pe.clientX, y: pe.clientY, reroute: true, active: true };
        } else if (hitCard) {
          pressCard = { card: hitCard, x: pe.clientX, y: pe.clientY, reroute: false, active: true };
        }
      }
    }
    if (pe.pointerType !== 'touch' || !gal?.useHand || gal.pagerY === null) {
      swipe = null;
      return;
    }
    const stepPx = Math.max(40, gal.spacing * 0.85);
    swipe = {
      id: pe.pointerId,
      x: pe.clientX,
      y: pe.clientY,
      startAt: handAt,
      lastX: pe.clientX,
      lastT: performance.now(),
      vx: 0,
      stepPx,
      lastNotch: handAt,
      on: false,
    };
  });
  on(field, 'pointermove', (e) => {
    const pe = e as PointerEvent;
    if (!swipe || pe.pointerId !== swipe.id || !gal) return;
    const dx = pe.clientX - swipe.x;
    if (!swipe.on) {
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(pe.clientY - swipe.y)) return;
      swipe.on = true;
      pressCard = null;
      cancelDeckSounds();
      if (touched) {
        touched.body.foil.t = 0;
        touched.body.pop.t = 0;
        touched = null;
      }
      setHover(null, true);
      knowHand();
    }
    const now = performance.now();
    const dtMs = Math.max(4, now - swipe.lastT);
    const instV = (pe.clientX - swipe.lastX) / dtMs;
    swipe.vx = swipe.vx * 0.5 + instV * 0.5;
    swipe.lastX = pe.clientX;
    swipe.lastT = now;

    const maxAt = Math.max(0, gal.n - gal.shown);
    const raw = swipe.startAt - dx / swipe.stepPx;
    const pos = raw < 0 ? raw * 0.28 : raw > maxAt ? maxAt + (raw - maxAt) * 0.28 : raw;
    handDrag = reduce ? clamp(Math.round(pos), 0, maxAt) : pos;

    const notch = clamp(Math.round(handDrag), 0, maxAt);
    if (notch !== swipe.lastNotch) {
      swipe.lastNotch = notch;
      if (!reduce && now - lastTurnSound > 70) {
        lastTurnSound = now;
        playTactile(field!, 'edge', { level: -3, pan: panOfX(gal.W / 2) });
      }
    }
    swipedAt = now;
    applyLayout();
  });
  const endSwipe = (e: Event, cancel: boolean) => {
    const pe = e as PointerEvent;
    if (!swipe || pe.pointerId !== swipe.id) return;
    const s = swipe;
    swipe = null;
    if (!s.on || !gal) return;
    const maxAt = Math.max(0, gal.n - gal.shown);
    const recent = performance.now() - s.lastT < 90;
    const coast = !cancel && recent && !reduce ? clamp((-s.vx * 210) / s.stepPx, -8, 8) : 0;
    const target = clamp(Math.round((handDrag ?? handAt) + coast), 0, maxAt);
    handDrag = null;
    handAt = target;
    try {
      sessionStorage.setItem(HAND_STORAGE_KEY, String(handAt));
    } catch {
      // Storage blocked
    }
    swipedAt = performance.now();
    applyLayout(
      cancel ? {} : Math.abs(coast) >= 2 ? { stagger: 12, sound: 'turn' } : { sound: 'settle' },
    );
  };
  const finishPressCard = (cancel: boolean) => {
    if (!pressCard) return;
    pressCard.active = false;
    if (cancel) {
      pressCard = null;
      window.clearTimeout(clearPressTimer);
      clearPressTimer = 0;
      if (searchDeferred) {
        searchDeferred = false;
        searchNow();
      }
      return;
    }
    window.clearTimeout(clearPressTimer);
    clearPressTimer = window.setTimeout(() => {
      clearPressTimer = 0;
      pressCard = null;
      if (searchDeferred) {
        searchDeferred = false;
        searchNow();
      }
    }, 0);
  };
  on(window, 'pointerup', (e) => {
    finishPressCard(false);
    endSwipe(e, false);
  });
  on(window, 'pointercancel', (e) => {
    finishPressCard(true);
    endSwipe(e, true);
  });
  on(
    field,
    'click',
    (e) => {
      if (performance.now() - swipedAt > 350) return;
      e.preventDefault();
      e.stopPropagation();
    },
    { capture: true },
  );
  on(
    window,
    'click',
    (e) => {
      const me = e as MouseEvent;
      if (!me.isTrusted) return;
      const p = pressCard;
      pressCard = null;
      window.clearTimeout(clearPressTimer);
      clearPressTimer = 0;
      const flushSearch = () => {
        if (searchDeferred) {
          searchDeferred = false;
          searchNow();
        }
      };
      if (!p || performance.now() - swipedAt <= 350) {
        flushSearch();
        return;
      }
      if (me.metaKey || me.ctrlKey || me.shiftKey || me.altKey || Math.hypot(me.clientX - p.x, me.clientY - p.y) >= 10) {
        flushSearch();
        return;
      }
      const hitTarget = me.target instanceof Element ? me.target.closest('a, button') : null;
      const needsReplay = p.reroute ? hitTarget !== p.card?.hit : !hitTarget;
      if (!needsReplay) {
        if (!(hitTarget instanceof HTMLAnchorElement)) flushSearch();
        return;
      }
      me.preventDefault();
      me.stopPropagation();
      if (p.card && p.card.hit.isConnected && !p.card.hit.hidden) {
        p.card.hit.dispatchEvent(new MouseEvent('click', me));
      } else {
        flushSearch();
      }
    },
    { capture: true },
  );

  // Arrows move across the deck: Left and Right in both layouts, Up and Down between rows in Spread.
  for (const c of cards) {
    on(c.hit, 'keydown', (e) => {
      const ke = e as KeyboardEvent;
      if (ke.altKey || ke.ctrlKey || ke.metaKey) return;
      const list = visible();
      let next: CardItem | undefined;
      if (ke.key === 'ArrowLeft' || ke.key === 'ArrowRight') {
        next = list[list.indexOf(c) + (ke.key === 'ArrowRight' ? 1 : -1)];
      } else if ((ke.key === 'ArrowUp' || ke.key === 'ArrowDown') && gal && !gal.useHand && c.pose) {
        const down = ke.key === 'ArrowDown';
        let targetY = down ? Infinity : -Infinity;
        for (const item of list) {
          if (!item.pose) continue;
          if (down && item.pose.y > c.pose.y + 4 && item.pose.y < targetY) targetY = item.pose.y;
          if (!down && item.pose.y < c.pose.y - 4 && item.pose.y > targetY) targetY = item.pose.y;
        }
        if (Number.isFinite(targetY)) {
          let bestDx = Infinity;
          for (const item of list) {
            if (!item.pose || Math.abs(item.pose.y - targetY) >= 4) continue;
            const dx = Math.abs(item.pose.x - c.pose.x);
            if (dx < bestDx) {
              bestDx = dx;
              next = item;
            }
          }
        }
      } else {
        return;
      }
      if (!next) return;
      ke.preventDefault();
      reveal(next);
      setDrawn(next.body, 'near');
      next.hit.focus();
    });
  }

  // The pointer anywhere over the field lights the cards it is near.
  on(field, 'pointermove', (e) => {
    const pe = e as PointerEvent;
    if (pe.pointerType === 'touch') {
      if (touched) {
        aimLight(touched, pe);
        wake();
      }
      return;
    }
    if (isMobile() || !points(pe)) return;
    const fr = field!.getBoundingClientRect();
    over = { x: pe.clientX - fr.left, y: pe.clientY - fr.top };
    wake();
  });
  on(
    field,
    'wheel',
    (e) => {
      if (isMobile()) return;
      const we = e as WheelEvent;
      pointerAt = { x: we.clientX, y: we.clientY };
      const host = see().framed ? scroller! : document.documentElement;
      const canMove = we.deltaY > 0 ? host.scrollTop < host.scrollHeight - host.clientHeight - 1 : we.deltaY < 0 && host.scrollTop > 1;
      // Chrome hit-tests the scrolled cards before the scroll event, so quiet the pointer on the wheel itself.
      if (canMove && !we.ctrlKey) quietForScroll();
    },
    { passive: true },
  );
  const pointerGone = () => {
    pointerAt = null;
    restedAt = null;
    over = null;
    wake();
  };
  on(field, 'pointerleave', pointerGone);
  // Once another window is in use, a pointer still lying on a card is not pointing at it.
  on(window, 'blur', () => {
    finishPressCard(true);
    releasePress(true);
    if (spot) letGo(spot);
    pointerGone();
  });

  // On a phone the link sits inside the card itself.
  on(field, 'click', (e) => {
    const link = e.target instanceof Element ? e.target.closest('.pm-mobile-link') : null;
    if (!link) return;
    cancelDeckSounds();
    const isCard = link.getAttribute('href')?.startsWith('/details/');
    playTactile(link, reduce || !isCard ? 'press' : 'pick');
  });

  function pillPoint(pill?: HTMLElement | null) {
    const active = pill ?? filtersEl!.querySelector<HTMLElement>('[aria-pressed="true"]');
    const f = field!.getBoundingClientRect();
    if (!active) return { x: f.width / 2, y: 0 };
    const p = active.getBoundingClientRect();
    return { x: p.left + p.width / 2 - f.left, y: p.top + p.height / 2 - f.top };
  }

  const deckPoint = () => see().deck;

  /** Keeps the filter and the search in the address, where going back and reloading find them. */
  function noteView() {
    // On the way to another page the address changes first, while this deck is still up.
    if (window.location.pathname !== path) return;
    const url = new URL(window.location.href);
    const note = (key: string, value: string) => {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    };
    note('cat', filter === 'All' ? '' : filter);
    note('q', searchInput?.value.trim() ?? '');
    note('mode', mode === 'hand' ? 'hand' : '');
    if (url.search !== window.location.search) history.replaceState(history.state, '', url);
  }

  /** A new set of cards is read from its first. The cards in sight keep their place on the screen, and are dealt from there. */
  function toTop() {
    anchor = null;
    restoredY = null;
    const by = see().framed ? scroller!.scrollTop : window.scrollY;
    if (by <= 0) {
      scrolledY = 0;
      return;
    }
    (see().framed ? scroller! : window).scrollTo({ top: 0, behavior: 'instant' });
    scrolledY = 0;
    if (isMobile()) return;
    if (over) over.y -= by;
    for (const b of bodies) {
      const ny = b.y.x - by;
      // Cards scrolled behind the bar were hidden by the top fade; hide them now so they never flash when scroll hits 0.
      if (ny < 0) {
        b.o = b.ot = 0;
        b.y.x = b.y.t = Math.max(ny, -b.h);
        b.x.v = b.y.v = b.r.v = b.s.v = 0;
        render(b, true);
      } else {
        b.y.x = ny;
        b.y.t = Math.max(b.y.t - by, -b.h);
        b.dirty = true;
      }
    }
  }

  const syncRoving = (buttons: readonly HTMLButtonElement[], active?: HTMLButtonElement | null) => {
    const keep = active ?? buttons.find((b) => b.getAttribute('aria-pressed') === 'true') ?? buttons[0];
    for (const b of buttons) b.tabIndex = b === keep ? 0 : -1;
  };
  const wireRoving = (buttons: readonly HTMLButtonElement[]) => {
    for (let i = 0; i < buttons.length; i++) {
      on(buttons[i], 'keydown', (e) => {
        const ke = e as KeyboardEvent;
        if (ke.altKey || ke.ctrlKey || ke.metaKey) return;
        let to = -1;
        if (ke.key === 'ArrowRight') to = (i + 1) % buttons.length;
        else if (ke.key === 'ArrowLeft') to = (i - 1 + buttons.length) % buttons.length;
        else if (ke.key === 'Home') to = 0;
        else if (ke.key === 'End') to = buttons.length - 1;
        if (to < 0) return;
        ke.preventDefault();
        syncRoving(buttons, buttons[to]);
        buttons[to].focus();
      });
    }
  };

  const filterButtons = Array.from(filtersEl.querySelectorAll<HTMLButtonElement>('.pm-pill'));
  wireRoving(filterButtons);
  function syncPillCounts() {
    const searching = tokens.length > 0;
    for (const pill of filterButtons) {
      const cat = pill.dataset.cat || 'All';
      const countSpan = pill.querySelector<HTMLElement>('.pm-pill-n, [data-pm-marks-count]');
      const inCat = (c: CardItem) => (cat === 'All' ? true : cat === 'Bookmarked' ? c.marked : c.category === cat);
      const count = cards.filter((c) => inCat(c) && (!searching || c.rank > 0)).length;
      if (countSpan) countSpan.textContent = String(count);
      pill.classList.toggle('is-empty', searching && count === 0);
      const unit = searching ? (count === 1 ? 'match' : 'matches') : count === 1 ? 'card' : 'cards';
      pill.setAttribute('aria-label', `${cat}, ${count} ${unit}`);
    }
  }

  function refilter(cat: string, quiet = false) {
    if (cat === filter) return;
    cancelDeckSounds();
    filter = cat;
    noteView();
    setHover(null, true);
    restHand();
    recompute();
    announce(true);
    const phoneFirst = capturePhone();
    toTop();
    // Measured before anything changes, while the page is still clean to measure.
    const pill = filterButtons.find((p) => p.dataset.cat === cat);
    const pt = pillPoint(pill);
    filterButtons.forEach((p) => {
      p.setAttribute('aria-pressed', p.dataset.cat === cat ? 'true' : 'false');
    });
    syncRoving(filterButtons, pill);
    applyLayout({ stagger: 32, budget: 340, from: pt, hide: pt, sound: quiet ? undefined : 'deal', phoneFirst });
    if (!quiet) riffle(pt.x);
    announce();
    if (tokens.length && !isMobile()) {
      const top = visible()[0];
      if (top) setHover(top, true, true);
    }
  }

  for (const btn of filterButtons) {
    on(btn, 'click', () => {
      refilter(btn.dataset.cat || 'All');
    });
  }
  for (const showAllEl of Array.from(field.querySelectorAll<HTMLElement>('[data-pm-show-all]'))) {
    on(showAllEl, 'click', () => refilter('All'));
  }

  const segButtons = Array.from(segEl.querySelectorAll<HTMLButtonElement>('button[data-mode]'));
  wireRoving(segButtons);
  function setMode(next: 'spread' | 'hand', quiet = false) {
    if (next === mode) return;
    cancelDeckSounds();
    mode = next;
    root.dataset.mode = next;
    try {
      sessionStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {
      // Storage blocked
    }
    noteView();
    segButtons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === next ? 'true' : 'false'));
    syncRoving(segButtons);
    setHover(null, true);
    restHand();
    toTop();
    applyLayout({ stagger: 24, sound: !quiet && next === 'hand' ? 'turn' : undefined });
    if (!quiet && next === 'spread') riffle(field!.clientWidth / 2);
  }


  // --- Search: typing re-deals the deck to the cards that match, best match raised ---
  const inFilter = (c: CardItem) => filter === 'All' || (filter === 'Bookmarked' ? c.marked : c.category === filter);

  function orderCards(list: CardItem[], rankOf: (c: CardItem) => number, ranked: boolean): CardItem[] {
    return ranked ? list.sort((a, b) => rankOf(b) - rankOf(a) || a.index - b.index) : list;
  }

  function visible(forTokens?: readonly string[]): CardItem[] {
    if (!forTokens) return orderCards(cards.filter((c) => c.vis), (c) => c.rank, tokens.length > 0);
    const ranks = rankDeck(cards, forTokens);
    return orderCards(
      cards.filter((c, i) => inFilter(c) && ranks[i] > 0),
      (c) => ranks[c.index],
      forTokens.length > 0,
    );
  }

  function recompute() {
    const ranks = rankDeck(cards, tokens);
    cards.forEach((c, i) => {
      c.rank = ranks[i];
      c.vis = inFilter(c) && c.rank > 0;
    });
    field!.classList.toggle('is-narrowed', cards.some((c) => !c.vis));
    rememberPile();
  }

  /** Keeps the narrowed pile in sessionStorage so card pages walk it in the order shown. */
  function rememberPile() {
    if (window.location.pathname !== path) return;
    const query = searchInput?.value.trim() ?? '';
    const pendingSearch = Boolean(searchTimer) || searchDeferred;
    const liveTokens = pendingSearch ? splitTokens(query) : tokens;
    if (filter === 'All' && liveTokens.length === 0) {
      savePile(null);
      return;
    }
    const list = pendingSearch ? visible(liveTokens) : visible();
    const items = list
      .filter((c) => c.slug !== 'skill')
      .map((c) => {
        const warm = c.slot.querySelector<HTMLAnchorElement>('a[href^="/details/"]')?.dataset.warm;
        return {
          slug: c.slug,
          title: c.slot.dataset.title || c.slug,
          ...(warm ? { warm } : {}),
        };
      });
    savePile(items.length ? { name: pileName(filter, query), items } : null);
  }

  function searchPoint() {
    const f = field!.getBoundingClientRect();
    const box = searchBox?.getBoundingClientRect();
    if (!box) return pillPoint();
    return { x: box.left + box.width / 2 - f.left, y: box.top + box.height / 2 - f.top };
  }

  /**
   * On a phone a message stands in the grid above the cards. One that goes away goes before
   * the cards are measured for their move (`hideOnly`), and one that comes shows after the
   * cards that leave are pinned where they were, or it would push them down first.
   */
  function announce(hideOnly = false) {
    const n = cards.filter((c) => c.vis).length;
    const searching = tokens.length > 0;
    const noMarks = n === 0 && !searching && filter === 'Bookmarked';
    const noMatch = !(n > 0 || noMarks);
    if (hideOnly) {
      if (noMarksEl && !noMarks) noMarksEl.hidden = true;
      if (noMatchEl && !noMatch) noMatchEl.hidden = true;
      return;
    }
    syncPillCounts();
    const allMatches = searching ? cards.filter((c) => c.rank > 0).length : cards.length;
    const inOther = noMatch && searching && filter !== 'All' && allMatches > 0;
    if (noMarksEl) noMarksEl.hidden = !noMarks;
    if (noMatchEl) {
      noMatchEl.hidden = !noMatch;
      const quoted = noMatchEl.querySelector('[data-pm-nomatch-q]');
      if (quoted) quoted.textContent = searchInput?.value.trim() ?? '';
      const scope = noMatchEl.querySelector('[data-pm-nomatch-in]');
      if (scope) scope.textContent = inOther ? ` in ${filter}` : '';
      const showAll = noMatchEl.querySelector<HTMLButtonElement>('[data-pm-show-all]');
      if (showAll) {
        showAll.hidden = !inOther;
        if (inOther) showAll.textContent = `Show ${allMatches} in All`;
      }
      const nearBox = noMatchEl.querySelector<HTMLElement>('[data-pm-nomatch-near]');
      const nearLink = noMatchEl.querySelector<HTMLAnchorElement>('[data-pm-nomatch-link]');
      if (nearBox && nearLink) {
        const near = noMatch && !inOther ? nearestByName(cards, tokens) : null;
        if (near) {
          nearLink.textContent = near.slot.dataset.title || near.slug;
          nearLink.href = near.hit.getAttribute('href') || '/';
          nearBox.hidden = false;
        } else {
          nearBox.hidden = true;
        }
      }
    }
    if (countEl) {
      countEl.textContent = !searching
        ? ''
        : inOther
          ? `No card in ${filter}. ${allMatches} ${allMatches === 1 ? 'match' : 'matches'} in All.`
          : n === 0
            ? 'No card matches.'
            : n === 1
              ? '1 card.'
              : `${n} cards.`;
    }
    searchBox?.classList.toggle('has-value', Boolean(searchInput?.value));
  }

  function search(value: string) {
    const next = splitTokens(value);
    const before = visible().map((c) => c.slug).join(',');
    tokens = next;
    noteView();
    recompute();
    const list = visible();
    const after = list.map((c) => c.slug).join(',');
    if (after === before) {
      announce();
      return;
    }
    announce(true);
    cancelDeckSounds();

    const phoneFirst = capturePhone();
    toTop();
    // Cards dealt under a resting pointer are not pointed at, so Enter still opens the best match.
    restedAt = pointerAt;
    setHover(null, true);
    restHand();
    const pt = searchPoint();
    applyLayout({ stagger: 22, budget: 260, from: pt, hide: pt, phoneFirst });
    riffle(pt.x, -2);
    announce();
    // The best match sits raised, ready for Enter, without dimming the rest of the results.
    if (tokens.length && list[0] && !isMobile()) setHover(list[0], true, true);
  }

  function step(by: number) {
    const list = visible();
    if (!list.length || isMobile()) return;
    const at = hovered ? list.indexOf(hovered) : -1;
    const next = list[(at + by + list.length) % list.length];
    reveal(next);
    setHover(next, true);
  }

  // The deck re-deals once typing pauses, so cards do not fly in and out with every letter.
  // Emptying the field brings the deck back at once, and a key that acts on the results
  // (Enter, the arrows) first catches up with what has been typed.
  const SEARCH_WAIT_MS = 240;
  let searchTimer = 0;
  const searchNow = () => {
    window.clearTimeout(searchTimer);
    searchTimer = 0;
    searchDeferred = false;
    if (searchInput) search(searchInput.value);
  };

  if (searchInput && searchBox && searchChip) {
    // Text inputs match :focus-visible on mouse clicks too, so track pointer presses to keep the keyboard ring for keyboard focus only.
    let searchFromPointer = false;
    on(searchBox, 'pointerdown', () => {
      searchFromPointer = true;
      searchBox.classList.remove('is-kbd-focus');
    });
    // A press on the field's own parts must not take the focus from it: that closes it.
    on(searchBox, 'mousedown', (e) => {
      if (e.target !== searchInput && document.activeElement === searchInput) e.preventDefault();
    });
    // The chip opens the field that drops from it, and closes it again.
    let wasOpen = false;
    on(searchChip, 'pointerdown', () => {
      searchFromPointer = true;
      wasOpen = document.activeElement === searchInput;
    });
    on(searchChip, 'click', (e) => {
      if (!wasOpen) return;
      e.preventDefault();
      searchInput.blur();
    });
    on(searchInput, 'focus', () => {
      searchBox.classList.toggle('is-kbd-focus', !searchFromPointer);
      searchFromPointer = false;
    });
    on(searchInput, 'input', () => {
      searchBox.classList.toggle('has-value', Boolean(searchInput.value));
      window.clearTimeout(searchTimer);
      searchDeferred = false;
      if (!searchInput.value.trim()) searchNow();
      else
        searchTimer = window.setTimeout(() => {
          searchTimer = 0;
          if (pressCard?.active) {
            searchDeferred = true;
            return;
          }
          searchNow();
        }, SEARCH_WAIT_MS);
    });
    // A card can be opened before typing has paused.
    on(document, 'astro:before-preparation', () => {
      noteView();
      rememberPile();
      searchDeferred = false;
    });
    on(searchInput, 'keydown', (e) => {
      const ke = e as KeyboardEvent;
      if ((searchTimer || searchDeferred) && (ke.key === 'ArrowDown' || ke.key === 'ArrowUp' || ke.key === 'Enter')) searchNow();
      if (ke.key === 'ArrowDown' || ke.key === 'ArrowUp') {
        ke.preventDefault();
        step(ke.key === 'ArrowDown' ? 1 : -1);
      } else if (ke.key === 'Enter') {
        const pick = (hovered && hovered.vis ? hovered : visible()[0]) ?? null;
        if (!pick) return;
        ke.preventDefault();
        if (isMobile()) pick.slot.querySelector<HTMLElement>('.pm-mobile-link')?.click();
        else pick.hit.click();
      } else if (ke.key === 'Escape') {
        ke.preventDefault();
        if (searchInput.value) {
          searchInput.value = '';
          searchNow();
        } else {
          searchInput.blur();
        }
      }
    });
    on(searchInput, 'blur', () => {
      searchFromPointer = false;
      searchBox.classList.remove('is-kbd-focus');
      if (!tokens.length && hovered && !hovered.hit.matches(':hover') && !gal?.useHand) setHover(null, true);
    });
    for (const el of clearEls) {
      on(el, 'click', (e) => {
        searchFromPointer = (e as MouseEvent).detail !== 0;
        searchInput.value = '';
        searchNow();
        searchInput.focus();
      });
    }
    on(document, 'keydown', (e) => {
      const ke = e as KeyboardEvent;
      const typing = ke.target instanceof HTMLElement && ke.target.matches('input, textarea, select, [contenteditable="true"]');
      const slash = ke.key === '/' && !ke.ctrlKey && !ke.metaKey && !ke.altKey && !typing;
      const palette = ke.key.toLowerCase() === 'k' && (ke.ctrlKey || ke.metaKey) && !ke.altKey;
      if (!slash && !palette) return;
      ke.preventDefault();
      searchFromPointer = false;
      searchInput.focus();
      searchInput.select();
    });
  }

  for (const btn of segButtons) {
    on(btn, 'click', () => {
      const m = btn.dataset.mode === 'hand' ? 'hand' : 'spread';
      setMode(m);
    });
  }

  let watchingPhone = false;
  const watchPhone = () => {
    if (watchingPhone === isMobile()) return;
    watchingPhone = isMobile();
    if (watchingPhone) for (const c of cards) drawObserver.observe(c.slot);
    else drawObserver.disconnect();
  };
  watchPhone();
  const ro = new ResizeObserver(() => {
    watchPhone();
    const before = seen;
    seen = look();
    if (before && before.w === seen.w && before.minH === seen.minH && before.framed === seen.framed) {
      keepScroll();
      return;
    }
    applyLayout({ instant: true });
    restoreAnchor();
  });
  ro.observe(field);
  if (scroller) ro.observe(scroller);

  const onRmChange = (e: MediaQueryListEvent) => {
    reduce = e.matches;
    if (reduce) {
      finishDeal();
      if (hovered) {
        const b = hovered.body;
        b.lift.t = 0;
        b.pop.t = 0;
        b.rx.t = 0;
        b.ry.t = 0;
        b.rz.t = 0;
      }
      part();
    }
    wake();
  };
  rmQuery.addEventListener('change', onRmChange);

  // Sync initial UI state
  if (root.dataset.mode !== mode) root.dataset.mode = mode;
  segButtons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false'));
  syncRoving(segButtons);

  const reqCat = params.get('cat');
  if (reqCat && filterButtons.some((b) => b.dataset.cat === reqCat)) {
    filter = reqCat;
    filterButtons.forEach((p) => p.setAttribute('aria-pressed', p.dataset.cat === reqCat ? 'true' : 'false'));
  }
  syncRoving(filterButtons);
  // The field shows before this runs, so what has been typed in it by now comes before the address.
  const reqQuery = searchInput?.value || params.get('q');
  if (reqQuery && searchInput) {
    searchInput.value = reqQuery;
    tokens = splitTokens(reqQuery);
  }
  noteView();
  readMarks();
  recompute();
  announce();

  const shown = cards.find((c) => c.slug === cardToShow() && c.vis);
  // A deck a card comes home to, or opened at one of its cards, is lying there. Any other is dealt, wherever it is scrolled to.
  const lying = reduce || isLanding() || Boolean(shown);
  if (shown) {
    const at = visible().indexOf(shown);
    if (at < handAt || at >= handAt + HAND_MAX) handAt = at - (HAND_MAX >> 1);
  }
  if (!isMobile() || lying) finishDeal();
  applyLayout({ instant: true });
  const reloadedPartWay = root.dataset.filtering !== undefined && window.scrollY > 0;
  if (isMobile() && !lying && (reloadedPartWay || field.classList.contains('is-narrowed'))) dealShown();
  // The row of pills starts at All, which can leave the chosen one out of sight.
  const row = filtersEl.closest<HTMLElement>('[data-pm-scroll]');
  const chosen = filterButtons.find((p) => p.dataset.cat === filter);
  if (row && chosen && filter !== 'All') {
    const at = row.getBoundingClientRect();
    const pill = chosen.getBoundingClientRect();
    row.scrollLeft += pill.left + pill.width / 2 - at.left - at.width / 2;
  }
  if (savedDeckTop && !isMobile()) {
    (framed() ? scroller! : window).scrollTo({ top: savedDeckTop, behavior: 'instant' });
    scrolledY = framed() ? scroller!.scrollTop : window.scrollY;
    seen = look();
  }
  if (shown && mode === 'hand' && !isMobile()) {
    setHover(shown, true, true);
    bodies.forEach(snapBody);
  }
  // The returning card needs its final position in the transition's first frame.
  const settle = () => {
    scrolledY = framed() ? scroller!.scrollTop : window.scrollY;
    for (const b of bodies) render(b, true);
  };
  if (lying && !isMobile()) settle();
  if (shown) {
    const { top, bottom } = shown.slot.getBoundingClientRect();
    // A deck come back to stays where it was left while any of the card is in sight. One whose
    // address names the card shows all of it.
    const named = window.location.hash === `#card-${shown.slug}`;
    if (bottom < 60 || top > window.innerHeight || named) {
      const host = framed() ? scroller! : document.scrollingElement!;
      // Where the page scrolls, what stands over the cards does not come by with them.
      const from = framed() ? host.scrollTop : Math.max(host.scrollTop, host.scrollTop + field.getBoundingClientRect().top);
      shown.slot.scrollIntoView({ block: named ? 'nearest' : 'center', behavior: 'instant' });
      if (isMobile()) applyLayout({ instant: true });
      else settle();
      // The deck of an address that names the card has not been seen, so it has nowhere to come from.
      if (!named && !reduce) {
        passing = -rideHome(shown.slot.parentElement!, host.scrollTop - from);
        if (passing && isMobile()) {
          // The observer tells of them only after the first frames of the ride.
          for (const b of bodies) {
            const box = b.el.getBoundingClientRect();
            if (box.bottom > 0 && box.top < window.innerHeight) setDrawn(b, 'near');
          }
        } else if (passing) {
          for (const b of bodies) draw(b);
          void whenLanded().then(() => {
            passing = 0;
            for (const b of bodies) draw(b);
          });
        }
      }
    }
    // One card lands. The deck itself lies still, so it does not tick.
    onFlight((cue) => (cue.kind === 'touch' ? playTactile(shown.slot, 'land', { at: cue.at }) : undefined));
  } else if (isLanding()) {
    onFlight((cue) =>
      cue.kind === 'away' ? playTactile(brandEl ?? field, 'tuck', { at: cue.at, level: -2 }) : undefined,
    );
  }
  measureScroll();
  if (lying || params.has('hover') || isMobile()) {
    // The phone deck deals itself in with CSS; time its landings from the running animations.
    if (isMobile() && !lying) {
      // Each shadow lands after its card. A filter can hide the last one in the markup.
      const shadows = firstDeal.flatMap((b) => b.shadow.getAnimations());
      void Promise.allSettled(shadows.map((a) => a.finished)).then(finishDeal);
      const dealAnims = firstDeal.flatMap((b) => {
        const floatEl = b.el.querySelector('.pm-float');
        const anim = floatEl
          ?.getAnimations()
          .find((a) => a instanceof CSSAnimation && a.animationName === 'pm-phone-deal');
        return anim ? [{ anim, slot: b.el }] : [];
      });
      tickPhone(dealAnims);
    }
  } else {
    const deck = deckPoint();
    for (const c of cards) {
      c.body.o = c.body.ot = 0;
      placeBody(c.body, { x: deck.x, y: deck.y, r: 0, s: 0.16 });
    }
    const deal = (wait: number) => {
      if (destroyed) return;
      const dealt = applyLayout({ stagger: 42, delay0: wait, from: deck, sound: 'deal' });
      // One soft stop once the last card is down.
      if (dealt) trackCancel(playTactile(field!, 'rest', { at: performance.now() + wait + (dealt - 1) * 42 + 300, level: -4.4 }));
    };
    deal(110);
  }

  if (params.has('hover') && !isMobile()) {
    const hoverIdx = clamp((parseInt(params.get('hover') || '4', 10) || 4) - 1, 0, cards.length - 1);
    const target = cards[hoverIdx];
    if (target && target.pose) {
      setHover(target, true);
      const b = target.body;
      b.ry.t = 6.5;
      b.rx.t = 4.5;
      bodies.forEach(snapBody);
    }
  }
  wake();

  activeCleanup = () => {
    destroyed = true;
    if (raf) cancelAnimationFrame(raf);
    cancelDeckSounds();
    window.clearTimeout(marksTimer);
    stopMarks();
    for (const cancel of Array.from(activeTokens.values())) cancel();
    for (const token of Array.from(document.querySelectorAll('.pm-token'))) token.remove();
    settlePhone();
    drawObserver.disconnect();
    ro.disconnect();
    rmQuery.removeEventListener('change', onRmChange);
    for (const c of cards) window.clearTimeout(c.zt);
    window.clearTimeout(spotTimer);
    window.clearTimeout(stopTimer);
    window.clearTimeout(searchTimer);
    window.clearTimeout(clearPressTimer);
    moveSpot(null);
    hovered?.hit.classList.remove('is-raised');
    for (const off of listeners) off();
  };
}

export function unmountDeck(): void {
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
}
