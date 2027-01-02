import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rename, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { chromium, type Page } from 'playwright-core';
import sharp from 'sharp';
import { deckBox, printRule } from '../lib/card-print';
import type { Job, PlateName } from '../lib/plates';

const W = 1200;
const H = 630;
/** Drawn larger and made smaller, so the fine lines of a print stay lines. */
const DOTS = 2;
// WhatsApp is known to drop previews over about 300 KB, and a PNG of the mat is over 1 MB.
const JPEG = { quality: 82, mozjpeg: true } as const;
const SITE = 'http://share.test/';
/** Seconds for one picture, which takes well under one. A page that hangs would hold the build for good. */
const LIMIT = 30;

/** Finished sets, shared by every worktree on the machine. */
const CACHE = join(tmpdir(), 'details-gallery-share');
const KEPT_DAYS = 14;

/** A card of the deck, lying on the mat. */
interface Placed {
  /** Its slug, `skill` for the skill card, or `without` for a grey one. */
  slug: string;
  name?: string;
  /** Its width, where its middle is, and how far it is turned. */
  w: number;
  x: number;
  y: number;
  turn: number;
  /** Whether the light is on it. */
  lit?: boolean;
}

interface Picture {
  file: string;
  /** The headline, by line. */
  title: string[];
  /** The headline stands over the cards, and not beside them. */
  middle?: boolean;
  /** The first lies lowest. */
  cards: Placed[];
}

// Its name shows beside the front one.
const back = { w: 272, x: 704, y: 334, turn: -9 };
const front = { w: 340, x: 970, y: 318, turn: 5, lit: true };

/** The pages beside the deck, and the cards that stand for them. */
const PAGES: Picture[] = [
  {
    file: 'about',
    title: ['About details.gallery'],
    cards: [
      { slug: 'undo-over-confirm', w: 262, x: 696, y: 350, turn: -15 },
      { slug: 'interruptible-motion', w: 290, x: 808, y: 334, turn: -5 },
      { slug: 'safe-triangle', ...front },
    ],
  },
  { file: 'skill', title: ['A skill for coding agents'], cards: [{ slug: 'thumb-reach', ...back }, { slug: 'skill', ...front }] },
  { file: 'design-language', title: ['The design language'], cards: [{ slug: 'concentric-corners', ...back }, { slug: 'optical-alignment', ...front }] },
];

/** The deck: a hand of its first cards, fanned up from the foot. */
function hand(slugs: string[]): Picture {
  const mid = 3;
  const cards = slugs.slice(0, mid * 2 + 1).map((slug, i): Placed => {
    const turn = (i - mid) * 9;
    const from = (turn * Math.PI) / 180;
    const out = 900 + (i === mid ? 26 : 0);
    return { slug, w: 236, x: W / 2 + out * Math.sin(from), y: 1368 - out * Math.cos(from), turn, lit: i === mid };
  });
  // The outer cards lie lowest, and the raised one on top.
  cards.sort((a, b) => Math.abs(b.turn) - Math.abs(a.turn));
  return { file: 'index', title: ['Interface details,', 'without and with.'], middle: true, cards };
}

const STYLE = `
.share { position: absolute; inset: 0; z-index: 9; overflow: hidden; border-radius: inherit; }
/* Reduced motion leaves every change a moment long, and the headline is measured at once. */
.share, .share * { transition: none !important; }
.share .pm-slot { left: var(--x); top: var(--y); translate: -50% -50%; rotate: var(--turn); }
.share .is-without { --card-hi: var(--card-plain-1); --card-c: var(--card-plain-2); --card-lo: var(--card-plain-3); --card-frame: var(--card-plain-frame); }
.share .is-without .pm-art { background: #e9ecee; }
.share-grain { position: absolute; inset: 0; border-radius: inherit; background-size: 64px; opacity: 0.72; mix-blend-mode: multiply; }
.share-mark { position: absolute; left: 76px; top: 68px; display: flex; align-items: center; gap: 13px; font: 700 31px/1 var(--font-sans); letter-spacing: -0.035em; color: var(--mat-ink); }
.share-mark img { width: 34px; height: 34px; }
.share-title { position: absolute; left: 76px; top: 0; bottom: 0; width: 432px; margin: 0; display: flex; flex-direction: column; justify-content: center; font: 700 92px/0.98 var(--font-sans); letter-spacing: -0.045em; color: var(--mat-ink); text-wrap: balance; }
.share.is-middle .share-mark { left: 0; right: 0; top: 62px; justify-content: center; }
.share.is-middle .share-title { left: 0; right: 0; top: 116px; bottom: auto; width: auto; text-align: center; font-size: 68px; }
`;

interface Shelf extends Window {
  /** The deck's cards, by slug. */
  shareDeck: Map<string, HTMLElement>;
  /** Has a picture drawn, and answers with its address. */
  shareAsk: (job: Job) => Promise<string>;
}

/** Runs in the page: clears the mat, keeps the deck's cards at hand and says what they are. */
function open(worker: string) {
  const mat = document.querySelector('.pm-mat')!;
  const slots = [...mat.querySelectorAll<HTMLElement>('.pm-slot[data-slug]')];
  const answers = new Map<string, (url: string) => void>();
  const drawn = new Map<string, Promise<string>>();
  const printer = new Worker(worker, { type: 'module' });
  printer.onmessage = ({ data: { key, blob } }) => answers.get(key)!(URL.createObjectURL(blob));
  Object.assign(window, {
    shareDeck: new Map(slots.map((slot) => [slot.dataset.slug!, slot])),
    shareAsk(job: Job) {
      const key = JSON.stringify(job);
      if (!drawn.has(key)) {
        drawn.set(key, new Promise((done) => answers.set(key, done)));
        printer.postMessage({ key, job });
      }
      return drawn.get(key);
    },
  });
  const found = slots.map((slot) => ({
    slug: slot.dataset.slug!,
    title: slot.dataset.title!,
    finish: slot.querySelector<HTMLElement>('.pm-card')!.dataset.finish!,
  }));
  // Some of the styles stand in the body, beside what they are for.
  document.body.replaceChildren(...document.body.querySelectorAll('style, link[rel="stylesheet"]'), mat);
  mat.replaceChildren();
  document.head.append(Object.assign(document.createElement('style'), { id: 'share-prints' }));
  return found;
}

/** Runs in the page: lays one picture's cards and words on the mat. */
async function lay({ title, middle, cards, prints }: Picture & { prints: string }): Promise<void> {
  const deck = (window as unknown as Shelf).shareDeck;
  const stage = document.createElement('div');
  stage.className = middle ? 'share is-middle' : 'share';
  stage.innerHTML = '<div class="share-mark"><img src="/favicon.svg" alt="">details.gallery</div><div class="share-title"></div>';
  const heading = stage.querySelector<HTMLElement>('.share-title')!;
  heading.append(...title.map((line) => Object.assign(document.createElement('span'), { textContent: line })));
  for (const [i, { slug, name, w, x, y, turn, lit }] of cards.entries()) {
    const slot = (deck.get(slug) ?? [...deck.values()][0]!).cloneNode(true) as HTMLElement;
    const card = slot.querySelector<HTMLElement>('.pm-card')!;
    slot.id = `share-${i}`;
    delete slot.dataset.drawn;
    delete slot.dataset.deal;
    if (!deck.has(slug)) {
      slot.className = 'pm-slot is-without';
      slot.removeAttribute('style');
      delete card.dataset.finish;
      card.querySelector('.pm-mini')!.remove();
      card.insertAdjacentHTML('afterbegin', '<i class="share-grain"></i>');
    }
    const place = { '--cw': `${w}px`, '--x': `${x}px`, '--y': `${y}px`, '--turn': `${turn}deg` };
    for (const [key, value] of Object.entries(place)) slot.style.setProperty(key, value);
    if (name) slot.querySelector('.pm-name span')!.textContent = name;
    if (lit) {
      card.classList.add('is-lit');
      for (const light of card.querySelectorAll<HTMLElement>('.pm-foil-base')) light.style.cssText = '--foil:1;--u:-0.36;--v:-0.3';
    }
    stage.append(slot);
  }
  document.querySelector('#share-prints')!.textContent = prints;
  document.querySelector('.pm-mat')!.replaceChildren(stage);
  // As large as its longest word and three lines allow.
  for (let size = 92; !middle && size > 40; size -= 2) {
    heading.style.fontSize = `${size}px`;
    if (heading.scrollWidth <= heading.clientWidth && heading.lastElementChild!.clientHeight <= size * 3) break;
  }
  await Promise.all([...stage.querySelectorAll('img')].map((img) => img.decode()));
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
}

async function photograph(page: Page, picture: Picture, finishes: Map<string, PlateName>): Promise<Buffer> {
  const jobs = picture.cards.flatMap(({ slug, w, lit }, i): [string, Job][] => {
    const finish = finishes.get(slug);
    if (slug === 'without') return [[`#share-${i} .share-grain`, { part: 'grain' }]];
    if (!finish) throw new Error(`The share picture ${picture.file} shows ${slug}, which is not in the deck.`);
    const card = `#share-${i} .pm-card`;
    const plate = { finish, dots: DOTS, box: deckBox(w, w * 1.4, slug === 'skill') };
    const list: [string, Job][] = [[card, { part: 'print', ...plate }]];
    if (lit) list.push([card, { part: 'holes', ...plate }]);
    if (lit && finish === 'beam') list.push([card, { part: 'wedges' }]);
    return list;
  });
  const prints = await Promise.all(
    jobs.map(async ([cards, job]) => printRule(cards, job, await page.evaluate((next) => (window as unknown as Shelf).shareAsk(next), job))),
  );
  await page.evaluate(lay, { ...picture, prints: prints.join('\n') });
  return sharp(await page.screenshot()).resize(W, H, { kernel: 'lanczos3' }).jpeg(JPEG).toBuffer();
}

/** Photographs the cards of the built deck, one picture for each page. */
async function drawAll(dist: string, plates: string, into: string): Promise<void> {
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
  );
  try {
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DOTS, reducedMotion: 'reduce' });
    await context.route('**/*', (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      // Of the site's own scripts only the one that draws the prints is wanted.
      return path.endsWith('.js') && path !== plates ? route.abort() : route.fulfill({ path: join(dist, path === '/' ? 'index.html' : path) });
    });
    const page = await context.newPage();
    await page.goto(SITE);
    await page.addStyleTag({ content: STYLE });
    const cards = await page.evaluate(open, plates);
    const finishes = new Map(cards.map(({ slug, finish }) => [slug, finish as PlateName]));
    const details = cards.filter(({ slug }) => slug !== 'skill');
    const pictures: Picture[] = [
      hand(details.map(({ slug }) => slug)),
      ...PAGES,
      ...details.map(({ slug, title }) => ({
        file: slug,
        title: [title],
        cards: [{ slug: 'without', name: 'Without', ...back }, { slug, name: 'With', ...front }],
      })),
    ];
    for (const picture of pictures) {
      const late = setTimeout(() => void browser.close({ reason: `The share picture ${picture.file} was not drawn in ${LIMIT} s.` }), LIMIT * 1000);
      await writeFile(join(into, `${picture.file}.jpg`), await photograph(page, picture, finishes));
      clearTimeout(late);
    }
  } finally {
    await browser.close();
  }
}

/**
 * Makes the picture that a link to each page is shared with, from the cards of the deck as built, so
 * it always shows the card as it is. Run last. A set is kept until the deck changes.
 */
export function shareImages(): AstroIntegration {
  return {
    name: 'share-images',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        const plates = (await readdir(join(dist, '_astro'))).find((name) => /^plates-[^/]+\.js$/.test(name));
        if (!plates) throw new Error('The plates worker is missing from the build.');
        // The page names its styles, fonts and pictures by what is in them; strip external scripts
        // and warm-up hints that drawAll aborts so script-only changes reuse the drawn set.
        const indexHtml = (await readFile(join(dist, 'index.html'), 'utf8'))
          .replace(/\sdata-warm="[^"]*"/g, '')
          .replace(/<link\b[^>]*\brel="modulepreload"[^>]*>/g, '')
          .replace(/<script\b[^>]*\bsrc="\/_astro\/[^"]+\.js"[^>]*><\/script>/g, '');
        const hash = createHash('sha256').update(plates).update(indexHtml);
        for (const source of ['src/build/share-images.ts', 'src/lib/card-print.ts', 'public/favicon.svg']) hash.update(await readFile(source));
        const set = join(CACHE, hash.digest('hex').slice(0, 24));
        // Marked as in use, so that a build beside this one does not clear it away as old.
        const drawn = await utimes(set, new Date(), new Date()).then(() => true, () => false);
        if (!drawn) {
          const began = performance.now();
          const part = `${set}.${process.pid}`;
          await mkdir(part, { recursive: true });
          try {
            await drawAll(dist, `/_astro/${plates}`, part);
            // Renamed when it is whole. A build beside this one may have been first, with the same set.
            await rename(part, set).catch(() => stat(set));
          } finally {
            await rm(part, { recursive: true, force: true });
          }
          logger.info(`Drawn in ${((performance.now() - began) / 1000).toFixed(1)} s.`);
        }

        const files = await readdir(set);
        await mkdir(join(dist, 'og'), { recursive: true });
        await Promise.all(files.map((file) => copyFile(join(set, file), join(dist, 'og', file))));
        for (const page of await readdir(dist, { recursive: true })) {
          if (!page.endsWith('.html')) continue;
          const image = /property="og:image" content="[^"]*\/og\/([^"]+)"/.exec(await readFile(join(dist, page), 'utf8'))?.[1];
          if (!image || !files.includes(image)) throw new Error(`${page} is shared with ${image ?? 'no picture'}, which was not drawn.`);
        }

        const old = Date.now() - KEPT_DAYS * 86_400_000;
        for (const name of await readdir(CACHE)) {
          const path = join(CACHE, name);
          // Another build may have renamed or removed it by now.
          const used = await stat(path).then(({ mtimeMs }) => mtimeMs, () => Infinity);
          if (used < old) await rm(path, { recursive: true, force: true });
        }
      },
    },
  };
}
