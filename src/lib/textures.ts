/**
 * Has the cards on the page printed, and the grain of a Without card. A worker draws the pictures
 * (plates.ts), so the page never waits for one, and a page without cards asks for nothing.
 *
 * Each picture is named by a rule of its own, in a stylesheet the document adopts, which outlasts
 * a page change. Never through a custom property: Chrome paints an element again each time it is
 * styled when its picture comes from one, and a card in the light is styled every frame.
 */
import type { Box, Drawn, Job, Part, PlateName, Quiet } from './plates';

/** How long a card keeps its size before it is printed again at that size. */
const SETTLE = 250;

const GRAIN = '.pm-card-grain';
const DIAL = '[data-finish="beam"]';
const CARDS = '.pm-card[data-finish], .pm-with';

/** What each part of a plate is for, given its picture. */
const RULES: Record<Part, (card: string, box: Box, url: string) => string> = {
  print: (card, _box, print) => `${card}::before,${card} .pm-foil-tex::before{background-image:url(${print})}`,
  // The lights have no box until there is a surface to shine through.
  holes: (card, { cx, cy }, holes) =>
    `${card} .pm-foil-tex{-webkit-mask-image:url(${holes});mask-image:url(${holes})}` +
    `${card} .pm-foil-base::before{content:"";--hub-x:${cx}px;--hub-y:${cy}px}`,
};

interface Asked {
  size: string;
  css: (url: string) => string;
  sheet?: CSSStyleSheet;
  url?: string;
}

/** The latest of each picture, drawn or on its way. A new size takes the place of the old one. */
const pictures = new Map<string, Asked>();
let worker: Worker | null = null;
let due = 0;

async function publish({ key, size, blob }: Drawn): Promise<void> {
  const url = URL.createObjectURL(blob);
  // A mask that is still being read hides its whole element.
  await Object.assign(new Image(), { src: url }).decode();
  const picture = pictures.get(key);
  if (picture?.size !== size) return URL.revokeObjectURL(url);
  if (!picture.sheet) {
    picture.sheet = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, picture.sheet];
  }
  picture.sheet.replaceSync(picture.css(url));
  if (picture.url) URL.revokeObjectURL(picture.url);
  picture.url = url;
}

function hire(): Worker {
  const hired = new Worker(new URL('./plates.ts', import.meta.url), { type: 'module' });
  hired.onmessage = ({ data }: MessageEvent<Drawn>) => {
    void publish(data);
    if (--due) return;
    hired.terminate();
    worker = null;
  };
  return hired;
}

function ask(key: string, size: string, job: Job, css: Asked['css']): void {
  const had = pictures.get(key);
  if (had?.size === size) return;
  pictures.set(key, { ...had, size, css });
  worker ??= hire();
  due++;
  worker.postMessage({ key, size, job });
}

/** Where a With card is written on: its name, its switch and its star. */
function written(card: HTMLElement): Quiet[] {
  const from = card.getBoundingClientRect();
  const strip = card.querySelector('.pm-pair-name');
  const name = document.createRange();
  const text = Array.from(strip?.childNodes ?? []).find((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  if (text) name.selectNode(text);
  const place = (what: Element | Range | null | undefined, wide: number, tall: number, share = 1): Quiet[] => {
    const at = what?.getBoundingClientRect();
    if (!at?.width) return [];
    return [{ x: at.left - from.left + at.width / 2, y: at.top - from.top + at.height / 2, a: at.width / 2 + wide, b: at.height / 2 + tall, share }];
  };
  return [...place(name, 24, 12), ...place(strip?.querySelector('.pm-switch'), 8, 6, 0.85), ...place(strip?.querySelector('.pm-pip'), 14, 12)];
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

/** One card of each finish and kind on the page, in the order they lie. */
function kinds(): Map<string, HTMLElement> {
  const found = new Map<string, HTMLElement>();
  for (const card of document.querySelectorAll<HTMLElement>(CARDS)) {
    const finish = card.closest<HTMLElement>('[data-finish]')?.dataset.finish;
    const name = `${card.matches('.pm-with') ? 'with' : 'card'} ${finish}`;
    // Asking a card far down the deck for its size has that card laid out, so it comes last.
    if (finish && !found.has(name) && card.offsetWidth) found.set(name, card);
  }
  return found;
}

/** Asks for whatever the cards on the page are still without: first what shows on a still card, then what a light needs. */
function print(): void {
  if (document.querySelector(GRAIN)) ask('grain', '', { part: 'grain' }, (grain) => `${GRAIN}{background-image:url(${grain})}`);
  const cards = kinds();
  const dots = Math.min(3, window.devicePixelRatio);
  for (const part of ['print', 'holes'] as const) {
    for (const [name, card] of cards) {
      const [kind, finish] = name.split(' ') as ['with' | 'card', PlateName];
      const here = `[data-finish="${finish}"]`;
      const selector = kind === 'card' ? `.pm-card${here}` : `:is(${here} .pm-with,.pm-with${here})`;
      const box = boxOf(card);
      ask(`${part} ${name}`, `${box.w}x${box.h}@${dots}`, { part, finish, dots, box }, (url) => RULES[part](selector, box, url));
    }
  }
  if (document.querySelector(DIAL)) {
    ask('wedges', '', { part: 'wedges' }, (wedges) => `${DIAL} .pm-foil-base + .pm-foil-base::before{background-image:url(${wedges})}`);
  }
}

let settled = 0;
const watcher = 'OffscreenCanvas' in globalThis
  ? new ResizeObserver(() => {
      window.clearTimeout(settled);
      // A card that has a print wears it, stretched, until its new size has settled.
      const bare = Array.from(kinds().keys()).some((name) => !pictures.has(`print ${name}`));
      settled = window.setTimeout(print, bare ? 0 : SETTLE);
    })
  : null;

function watch(): void {
  if (!watcher) return;
  watcher.disconnect();
  const cards = document.querySelectorAll(CARDS);
  // On a first visit the worker's file is on its way while the cards are being measured.
  if (cards.length && !pictures.size) worker ??= hire();
  for (const card of cards) watcher.observe(card);
}

export function initTextures(): void {
  watch();
  document.addEventListener('astro:after-swap', watch);
}
