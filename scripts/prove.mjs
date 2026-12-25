import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:net';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { preview } from 'astro';
import { chromium } from 'playwright-core';

const HELP = `Opens every built page in headless Chrome, wide and narrow, and fails on what a visitor would see broken.

  pnpm prove                      every page in dist
  pnpm prove thumb-reach docs     only these: a card's slug, or a page
  pnpm prove --shots <folder>     also save a screenshot of each page at each width
  pnpm prove --play               also play every demo to its end, which takes some minutes

Run pnpm build first. Set CHROME_PATH to use a browser other than the installed Chrome.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { shots: { type: 'string' }, play: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
});
if (values.help) {
  console.log(HELP);
  process.exit(0);
}

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist has no pages. Run pnpm build first.');
  process.exit(1);
}

const VIEWS = [
  { name: '1440', width: 1440, height: 900 },
  { name: '390', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
];
const AT_ONCE = 6;
const LONGEST_DEMO = 24_000;

const built = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .map((entry) => '/' + relative(dist, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .map((path) => path.replace(/\/?(index)?\.html$/, '') || '/')
  .sort();

const pages = positionals.length
  ? positionals.map((name) => [name, `/${name}`].find((path) => built.includes(path)) ?? `/details/${name}`)
  : built;
const unknown = pages.filter((path) => !built.includes(path));
if (unknown.length) {
  console.error(`Not in dist: ${unknown.join(', ')}`);
  process.exit(1);
}

const problems = [];
const report = (where, what) => problems.push(`${where}: ${what}`);

const cards = built.filter((path) => path.startsWith('/details/')).map((path) => path.slice('/details/'.length));
const listedOn = (file, pattern) => new Set([...readFileSync(join(dist, file), 'utf8').matchAll(pattern)].map((match) => match[1]));
const LISTS = {
  'index.html': listedOn('index.html', /href="\/details\/([\w-]+)"/g),
  'SKILL.md': listedOn('SKILL.md', /^- \*\*\[[^\]]+\]\([^)]*\/details\/([\w-]+)\)/gm),
  'llms.txt': listedOn('llms.txt', /\/details\/([\w-]+)\)/g),
};
for (const [file, listed] of Object.entries(LISTS)) {
  const missing = cards.filter((slug) => !listed.has(slug));
  if (missing.length) report(file, `does not list ${missing.join(', ')}`);
}

const freePort = () =>
  new Promise((done, fail) => {
    const probe = createServer().on('error', fail);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });

const port = await freePort();
const server = await preview({ root, logLevel: 'error', server: { host: '127.0.0.1', port } });
const origin = `http://127.0.0.1:${port}`;
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);

/** Runs in the page: whether every animation that ends has ended. The cards are dealt in, and miniatures loop for good.
 *  One that starts well after the page arrived is a demo at work, such as a timer that runs out and starts again. */
const atRest = () => {
  window.proveFrom ??= document.timeline.currentTime;
  return document
    .getAnimations()
    .every(
      (animation) =>
        animation.playState !== 'running' ||
        animation.effect?.getComputedTiming().endTime === Infinity ||
        animation.startTime > window.proveFrom + 2000,
    );
};

/** Runs in the page once it is at rest. */
function inspect() {
  const found = [];
  // A card still being dealt in lies past the edge for a moment, so what is measured is where it lands.
  for (const animation of document.getAnimations()) {
    if (animation.effect?.getComputedTiming().endTime !== Infinity) animation.finish();
  }
  // The mat clips what leaves it, so the page alone would not show content that is too wide.
  for (const part of [document.documentElement, ...document.querySelectorAll('main, .pm-bar')]) {
    const over = part.scrollWidth - part.clientWidth;
    if (over > 0) found.push(`has content ${over}px too wide for ${part.localName}`);
  }
  const targets = [...document.querySelectorAll('a[href^="/"]')].map((link) => link.getAttribute('href'));
  if (location.pathname.startsWith('/details/')) {
    if (!document.querySelector('astro-island .pm-pair')) found.push('has no running demo; its page needs client:load');
    const cards = ['.pm-without', '.pm-with'].map((name) => document.querySelector(`.pm-pair > ${name}`)?.getBoundingClientRect());
    if (cards.some((card) => !card || card.width < 200 || card.height < 200)) found.push('is missing its Without or With card');
    else {
      const tray = document.querySelector('.pm-tray')?.getBoundingClientRect();
      // On a phone the pair scrolls over a tray of one row, at the foot of the screen.
      if (innerWidth < 620) {
        const pair = document.querySelector('.pm-pair');
        if (tray && (tray.top < pair.getBoundingClientRect().bottom || tray.bottom > innerHeight)) found.push('has its tray on its cards or off the screen');
        if (tray && tray.height > 48) found.push('has a tray of more than one row');
        if (pair.scrollHeight <= pair.clientHeight || document.documentElement.scrollHeight > innerHeight) found.push('scrolls its page and not its pair');
      } else if (tray && tray.bottom > Math.min(...cards.map((card) => card.top))) found.push('has its tray on or under its cards');
    }
  }
  return { found, targets };
}

/** Waits for a card's demo to start by itself, and stops it with a key. */
async function stopDemo(page, where) {
  const is = (idle) =>
    page.waitForFunction((want) => (document.querySelector('[data-pm-play]')?.dataset.state === 'idle') === want, idle, { timeout: 15_000 });
  await is(false).catch(() => report(where, 'has a demo that does not start by itself'));
  await page.keyboard.press('Escape');
  await is(true).catch(() => report(where, 'has a demo that Escape does not stop'));
}

/** Plays a card's demo as a visitor would. Whatever it logs or throws is reported like any other error. */
async function playDemo(page, where, { isMobile }) {
  const button = page.locator('[data-pm-play]');
  const sides = new Set();
  const from = Date.now();
  await (isMobile ? button.tap() : button.click());
  for (;;) {
    const state = await button.getAttribute('data-state');
    if (state === 'idle') break;
    sides.add(state);
    if (Date.now() - from > LONGEST_DEMO) return report(where, `has a demo longer than ${LONGEST_DEMO / 1000} seconds`);
    await page.waitForTimeout(100);
  }
  if (!sides.has('with')) report(where, 'has a demo that stops before the With card');
}

/** Runs in the page: scrolls the deck to its end, then deals only one category. */
async function filterFromEnd() {
  const field = document.querySelector('.pm-field');
  const mat = field.closest('[data-pm-scroll]');
  const scroller = getComputedStyle(mat).overflowY === 'visible' ? document.scrollingElement : mat;
  scroller.scrollTop = scroller.scrollHeight;
  // The deck hears of the scroll in the next frame, as it would long before a visitor reached a pill.
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  document.querySelector('.pm-pill[data-cat="Motion"]').click();
}

/** Runs in the page: whether the deck shows its first card and scrolls no further than its field. */
function endsWithCards() {
  const field = document.querySelector('.pm-field');
  const mat = field.closest('[data-pm-scroll]');
  const scroller = getComputedStyle(mat).overflowY === 'visible' ? document.scrollingElement : mat;
  const spare = scroller.scrollHeight - Math.max(scroller.clientHeight, field.offsetTop + field.offsetHeight);
  return scroller.scrollTop === 0 && spare <= 60;
}

async function visit(context, path, view) {
  const where = `${path} at ${view.name}`;
  const page = await context.newPage();
  page.on('pageerror', (error) => report(where, `threw ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') report(where, `logged ${message.text()} (${message.location().url})`);
  });
  try {
    const response = await page.goto(origin + path, { waitUntil: 'load' });
    if (!response.ok()) report(where, `answered ${response.status()}`);
    await page
      .waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 15_000 })
      .catch(() => report(where, 'has a demo that never started'));
    if (path.startsWith('/details/')) await stopDemo(page, where);
    await page.waitForFunction(atRest, null, { timeout: 15_000 }).catch(() => report(where, 'never comes to rest'));
    const { found, targets } = await page.evaluate(inspect);
    for (const what of found) report(where, what);
    if (path === '/skill') {
      const missing = cards.filter((slug) => !targets.includes(`/details/${slug}`));
      if (missing.length) report(where, `does not show ${missing.join(', ')}`);
    }
    for (const target of new Set(targets)) {
      const [to] = target.split(/[?#]/);
      if (!built.includes(to) && !statSync(join(dist, to), { throwIfNoEntry: false })?.isFile()) report(where, `links to ${target}, which is not in dist`);
    }
    if (values.shots) {
      const name = path === '/' ? 'home' : path.slice(1).replaceAll('/', '-');
      await page.screenshot({ path: join(values.shots, `${name}-${view.name}.png`) });
    }
    if (values.play && path.startsWith('/details/')) await playDemo(page, where, view);
    if (path === '/') {
      await page.evaluate(filterFromEnd);
      await page.waitForFunction(endsWithCards, null, { timeout: 8_000 }).catch(() => report(where, 'scrolls past the last card, or starts below the first, after a filter'));
    }
  } catch (error) {
    report(where, error.message.split('\n')[0]);
  } finally {
    await page.close();
  }
}

try {
  for (const { name, width, height, ...rest } of VIEWS) {
    const queue = [...pages];
    await Promise.all(
      Array.from({ length: AT_ONCE }, async () => {
        // Chrome gives all but one page of a window a single frame a second, so each has a window of its own.
        const context = await browser.newContext({ viewport: { width, height }, ...rest });
        for (let path = queue.shift(); path; path = queue.shift()) await visit(context, path, { name, isMobile: rest.isMobile });
        await context.close();
      }),
    );
  }
} finally {
  await browser.close();
  await server.stop();
}

if (problems.length) {
  console.error(`${problems.length} problem${problems.length === 1 ? '' : 's'}:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`${pages.length} pages work at ${VIEWS.map((view) => view.name).join(' and ')} wide.`);
