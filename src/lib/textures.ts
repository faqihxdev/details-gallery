/**
 * Has the cards on the page printed, and the grain of a Without card. A worker draws the pictures
 * (plates.ts), so the page never waits for one, and a page without cards asks for nothing. Where a
 * picture cannot be drawn its cards are plain, and nothing else is missing.
 *
 * Each picture is named by a rule of its own, in a stylesheet of its own, and the document adopts
 * those drawn for its cards as they are now. So no card shows a print made for another, and a page
 * come back to has its prints at once. Never through a custom property: Chrome paints an element
 * again each time it is styled when its picture comes from one, and a card in the light is styled
 * every frame.
 */
import type { Box, Drawn, Job, PlateName, Quiet } from './plates';

/** How long a size that goes on changing must hold before the cards are printed again. */
const SETTLE = 250;
/** How many pictures are kept. The deck has 15, the design language 17 and a card page 2 or 3. */
const KEPT = 48;

const GRAIN = '.pm-card-grain';
const DIAL = '[data-finish="beam"]';
const CARDS = '.pm-card[data-finish], .pm-with';

/** A picture, and a selector for the cards it is for. Written out in full it is the picture's key,
 *  so two cards share one only when nothing it depends on differs. */
interface Need {
  cards: string;
  job: Job;
}

/** What the cards on the page need, as they are now. */
let needs = new Map<string, Need>();
/** What the worker has been asked for and has not answered. */
const asked = new Set<string>();
/** What has been drawn, the longest unused first. */
const drawn = new Map<string, { url: string; sheet: CSSStyleSheet }>();
let worn: CSSStyleSheet[] = [];
let worker: Worker | null = null;

function hire(): Worker | null {
  try {
    const hired = new Worker(new URL('./plates.ts', import.meta.url), { type: 'module' });
    hired.onmessage = async ({ data: { key, blob } }: MessageEvent<Drawn>) => {
      if (blob) await keep(key, blob).catch(console.error);
      // A picture that failed is only forgotten, so it can be asked for again.
      asked.delete(key);
      if (!asked.size) dismiss();
    };
    hired.onerror = () => worker === hired && dismiss();
    return hired;
  } catch {
    // Not every browser or policy allows a worker.
    return null;
  }
}

function dismiss(): void {
  worker?.terminate();
  worker = null;
  asked.clear();
}

/** Asks for what is needed and neither drawn nor on its way. */
function ask(): void {
  for (const [key, { job }] of needs) {
    if (drawn.has(key) || asked.has(key)) continue;
    worker ??= hire();
    if (!worker) return;
    asked.add(key);
    worker.postMessage({ key, job });
  }
}

async function keep(key: string, blob: Blob): Promise<void> {
  const need = needs.get(key);
  if (!need || drawn.has(key)) return;
  const url = URL.createObjectURL(blob);
  // A mask that is still being read hides its whole element.
  await Object.assign(new Image(), { src: url }).decode();
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(rule(need, url));
  drawn.set(key, { url, sheet });
  show();
}

function rule({ cards, job }: Need, url: string): string {
  switch (job.part) {
    case 'grain':
      return `${cards}{background-image:url(${url})}`;
    case 'print':
      return `${cards}::before,${cards} .pm-foil-tex::before{background-image:url(${url})}`;
    case 'holes':
      // The lights have no box until there is a surface to shine through.
      return (
        `${cards} .pm-foil-tex{-webkit-mask-image:url(${url});mask-image:url(${url})}` +
        `${cards} .pm-foil-base::before{content:"";--hub-x:${job.box.cx}px;--hub-y:${job.box.cy}px}`
      );
    case 'wedges':
      return `${cards} .pm-foil-base + .pm-foil-base::before{background-image:url(${url})}`;
  }
}

/** Puts on every picture drawn for the cards as they are now, and takes off the rest. */
function show(): void {
  const right: CSSStyleSheet[] = [];
  for (const key of needs.keys()) {
    const picture = drawn.get(key);
    if (!picture) continue;
    right.push(picture.sheet);
    drawn.delete(key);
    drawn.set(key, picture);
  }
  document.adoptedStyleSheets = [...document.adoptedStyleSheets.filter((sheet) => !worn.includes(sheet)), ...right];
  worn = right;
  for (const [key, { url }] of drawn) {
    if (drawn.size <= KEPT) break;
    drawn.delete(key);
    URL.revokeObjectURL(url);
  }
}

/** Where a With card is written on: its name, its switch and its star. The card can still be on its way
 *  in, turned and smaller, so these are places in its layout and not on the screen. */
function written(card: HTMLElement): Quiet[] {
  const strip = card.querySelector<HTMLElement>('.pm-pair-name');
  const place = (what: string, wide: number, tall: number, share = 1): Quiet[] => {
    const at = strip?.querySelector<HTMLElement>(what);
    if (!strip || !at?.offsetWidth) return [];
    const [a, b] = [at.offsetWidth / 2, at.offsetHeight / 2];
    return [{ x: strip.offsetLeft + at.offsetLeft + a, y: strip.offsetTop + at.offsetTop + b, a: a + wide, b: b + tall, share }];
  };
  return [...place('.pm-pip + span', 24, 12), ...place('.pm-switch', 8, 6, 0.85), ...place('.pm-pip', 14, 12)];
}

/** The sizes here are those of the card in deck.css and pair.css. */
function boxOf(card: HTMLElement): Box {
  const size = { w: card.offsetWidth, h: card.offsetHeight };
  if (card.matches('.pm-with')) {
    const quiet = written(card);
    const [name = { x: 47, y: size.h - 35 }] = quiet;
    const pane = card.querySelector<HTMLElement>('.pm-window');
    return {
      ...size,
      edge: 4,
      corner: parseFloat(getComputedStyle(card).borderTopLeftRadius),
      cx: name.x,
      cy: name.y,
      s: 1.35,
      eye: 9,
      quiet,
      // Short of the window's edge, for its round corners.
      hidden: pane ? [pane.offsetLeft + 6, pane.offsetTop + 6, pane.offsetWidth - 12, pane.offsetHeight - 12] : undefined,
    };
  }
  const em = size.w / 20;
  const name = { x: size.w / 2, y: 24.3 * em };
  return {
    ...size,
    edge: 0.27 * em,
    corner: 1.25 * em,
    cx: name.x,
    cy: name.y,
    s: em / 11.4,
    eye: 66,
    quiet: [{ ...name, a: 8.8 * em, b: 1.5 * em }],
    hidden: card.matches('.pm-card-skill') ? undefined : [1.5 * em, 1.5 * em, 17 * em, 19.4 * em],
  };
}

/** Reads what the cards on the page need: first what shows on a still card, then what a light needs. */
function look(): Map<string, Need> {
  const dots = Math.min(3, window.devicePixelRatio);
  const plates = new Map<string, { finish: PlateName; dots: number; box: Box }>();
  for (const card of document.querySelectorAll<HTMLElement>(CARDS)) {
    const finish = card.closest<HTMLElement>('[data-finish]')?.dataset.finish as PlateName | undefined;
    const here = `[data-finish="${finish}"]`;
    const cards = card.matches('.pm-with') ? `:is(${here} .pm-with,.pm-with${here})` : `.pm-card${here}`;
    // One card speaks for all of its finish and kind. Asking a card far down the deck for its size
    // has that card laid out, so it comes last.
    if (finish && !plates.has(cards) && card.offsetWidth) plates.set(cards, { finish, dots, box: boxOf(card) });
  }
  const list: Need[] = [];
  if (document.querySelector(GRAIN)) list.push({ cards: GRAIN, job: { part: 'grain' } });
  for (const part of ['print', 'holes'] as const) {
    for (const [cards, plate] of plates) list.push({ cards, job: { part, ...plate } });
  }
  if (document.querySelector(DIAL)) list.push({ cards: DIAL, job: { part: 'wedges' } });
  return new Map(list.map((need) => [JSON.stringify(need), need]));
}

let settling = 0;

/** Called when cards have come, gone or changed size, or the screen its density. */
function update(): void {
  needs = look();
  // What is still being drawn for cards that are gone would keep these waiting.
  if (Array.from(asked).some((key) => !needs.has(key))) dismiss();
  show();
  // One change is answered at once, and a window being dragged when it comes to rest.
  if (!settling) ask();
  window.clearTimeout(settling);
  settling = window.setTimeout(() => {
    settling = 0;
    ask();
  }, SETTLE);
}

/** A card can keep its size and need other dots, on another screen or zoomed. */
function watchDensity(): void {
  window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
    'change',
    () => {
      watchDensity();
      // The deck is given its new size later in this frame.
      window.setTimeout(update);
    },
    { once: true },
  );
}

export function initTextures(): void {
  if (!('OffscreenCanvas' in globalThis)) return;
  const watcher = new ResizeObserver(update);
  const watch = () => {
    watcher.disconnect();
    window.clearTimeout(settling);
    settling = 0;
    const cards = document.querySelectorAll(CARDS);
    // On a first visit the worker's file is on its way while the cards are being measured.
    if (cards.length && !drawn.size) worker ??= hire();
    for (const card of cards) watcher.observe(card);
  };
  watch();
  watchDensity();
  document.addEventListener('astro:after-swap', watch);
}
