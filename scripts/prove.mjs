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
  const real = document.querySelector('.pm-mat')?.style.getPropertyValue('--bar-h');
  if (real) found.push(`has a bar ${real} tall, which --bar-h in mat.css does not say, so its script restyles the whole page`);
  const targets = [...document.querySelectorAll('a[href^="/"]')].map((link) => link.getAttribute('href'));
  if (location.pathname.startsWith('/details/')) {
    if (!document.querySelector('astro-island .pm-pair')) found.push('has no running demo; its page needs client:load');
    const cards = ['.pm-without', '.pm-with'].map((name) => document.querySelector(`.pm-pair > ${name}`)?.getBoundingClientRect());
    if (cards.some((card) => !card || card.width < 200 || card.height < 200)) found.push('is missing its Without or With card');
    else {
      const trayEl = document.querySelector('.pm-tray');
      const tray = trayEl?.getBoundingClientRect();
      // On a phone the pair scrolls over a tray of one row, at the foot of the screen.
      if (innerWidth < 620) {
        const pair = document.querySelector('.pm-pair');
        if (tray && (tray.top < pair.getBoundingClientRect().bottom || tray.bottom > innerHeight)) found.push('has its tray on its cards or off the screen');
        if (tray && tray.height > 48) found.push('has a tray of more than one row');
        if (trayEl && tray && trayEl.scrollWidth - trayEl.clientWidth > 1) {
          let lastRight = tray.left;
          for (const control of trayEl.querySelectorAll('button, a[href], input, select, textarea, label')) {
            if (control.closest('.vh, [aria-hidden="true"]')) continue;
            const cs = getComputedStyle(control);
            if (cs.display === 'none' || cs.visibility === 'hidden') continue;
            const rect = control.getBoundingClientRect();
            if (rect.width > 1 && rect.height > 1 && rect.right > lastRight) lastRight = rect.right;
          }
          if (lastRight - tray.right > 1) {
            found.push(`runs its phone tray past its row, cutting the last control by ${Math.round(lastRight - tray.right)}px`);
          }
        }
        if (pair.scrollHeight <= pair.clientHeight || document.documentElement.scrollHeight > innerHeight) found.push('scrolls its page and not its pair');
      } else if (tray && tray.bottom > Math.min(...cards.map((card) => card.top))) found.push('has its tray on or under its cards');
    }
  }
  return { found, targets };
}

/** Waits for a card's demo to start by itself, and stops it with a key, which turns autoplay off and shows its switch. */
async function stopDemo(page, where) {
  const is = (idle) =>
    page.waitForFunction((want) => (document.querySelector('[data-pm-play]')?.dataset.state === 'idle') === want, idle, { timeout: 15_000 });
  await is(false).catch(() => report(where, 'has a demo that does not start by itself'));
  await page.keyboard.press('Escape');
  await is(true).catch(() => report(where, 'has a demo that Escape does not stop'));
  const found = await page.evaluate(checkSwitch);
  for (const problem of found) report(where, problem);
}

/** Runs in the page: whether the Autoplay switch has room. Then takes it away, for the checks and pages that follow. */
function checkSwitch() {
  const found = [];
  const seen = [...document.querySelectorAll('.pm-autoplay')].filter((el) => el.getClientRects().length);
  if (seen.length !== 1) found.push(`shows ${seen.length} Autoplay switches once its demo is stopped`);
  for (const el of seen) {
    const box = el.getBoundingClientRect();
    if (box.left < 12 || box.right > innerWidth - 12) found.push('has its Autoplay switch over the rim');
    for (const other of el.closest('.pm-tray')?.querySelectorAll('button, label, input') ?? []) {
      const { left, right, top, bottom, width } = other.getBoundingClientRect();
      if (other === el || width <= 1 || bottom <= box.top || top >= box.bottom) continue;
      if (right > box.left - 8 && left < box.right + 8) found.push(`has its Autoplay switch ${Math.round(box.left - right)}px from what stands before it`);
    }
    el.style.display = 'none';
  }
  localStorage.removeItem('dg-demo-auto');
  return found;
}

/** Runs in the page at 1536x730 on arrival: whether every card's instruction line is whole in view. */
function checkLaptopHint() {
  const found = [];
  const scroll = document.querySelector('.pm-scroll');
  const bar = document.querySelector('.pm-bar');
  const mat = document.querySelector('.pm-mat');
  const topLimit = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
  const scrollBottom = scroll ? Math.min(innerHeight, scroll.getBoundingClientRect().bottom) : innerHeight;
  const rimIn = parseFloat(mat ? getComputedStyle(mat).getPropertyValue('--rim-in') : '') || 0;
  const fadeSize = parseFloat(scroll ? getComputedStyle(scroll).getPropertyValue('--fade-size') : '') || 0;
  const fadeBottom = scroll ? parseFloat(getComputedStyle(scroll).getPropertyValue('--fade-bottom')) || 0 : 0;
  const bottomLimit = scrollBottom - rimIn - (fadeBottom > 0.05 ? fadeSize * fadeBottom : 0);

  for (const win of document.querySelectorAll('.pm-window')) {
    const side = win.closest('.pm-without') ? 'Without' : 'With';
    const hint = win.querySelector('.ui-hint');
    if (!hint) {
      found.push(`${side} has no instruction line`);
      continue;
    }
    const rect = hint.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      found.push(`${side} hides its instruction line`);
      continue;
    }
    const padTop = parseFloat(getComputedStyle(hint).paddingTop) || 0;
    const textTop = rect.top + padTop;
    if (textTop < topLimit - 1) {
      found.push(`${side} puts its instruction line ${Math.round(topLimit - textTop)}px under the bar`);
      continue;
    }
    if (rect.bottom > bottomLimit + 1) {
      found.push(`${side} clips or fades its instruction line by ${Math.round(rect.bottom - bottomLimit)}px`);
      continue;
    }
    const x = rect.left + rect.width / 2;
    const probes = [Math.min(textTop + 4, rect.bottom - 1), rect.bottom - 1];
    for (const y of probes) {
      const hit = document.elementFromPoint(x, y);
      if (!hit || !win.contains(hit)) {
        found.push(`${side} covers its instruction line`);
        break;
      }
    }
  }
  return found;
}

/** Runs in the page at 720 wide: whether any visible text or control inside a card window is cut sideways. */
function findSidewaysCuts() {
  const found = [];
  const range = document.createRange();
  for (const win of document.querySelectorAll('.pm-window')) {
    const side = win.closest('.pm-without') ? 'Without' : 'With';
    if (win.scrollWidth - win.clientWidth > 1) {
      found.push(`${side} window overflows sideways by ${Math.round(win.scrollWidth - win.clientWidth)}px`);
    }
    const walker = document.createTreeWalker(win, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode()); ) {
      const text = node.nodeValue?.trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el || el.closest('.vh, [aria-hidden="true"]')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0' || cs.clipPath === 'inset(50%)') continue;
      let ellipsised = false;
      for (let ancestor = el; ancestor && ancestor !== win; ancestor = ancestor.parentElement) {
        if (getComputedStyle(ancestor).textOverflow === 'ellipsis') {
          ellipsised = true;
          break;
        }
      }
      if (ellipsised) continue;
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      for (let ancestor = el; ancestor && win.contains(ancestor); ancestor = ancestor.parentElement) {
        const acs = getComputedStyle(ancestor);
        if (ancestor === win || acs.overflowX === 'hidden' || acs.overflowX === 'clip') {
          const box = ancestor.getBoundingClientRect();
          const over = Math.max(rect.right - box.right, box.left - rect.left);
          if (over > 2) {
            found.push(`${side} cuts "${text.slice(0, 28)}" sideways by ${Math.round(over)}px`);
            break;
          }
        }
      }
    }
    for (const control of win.querySelectorAll('button, select, input, a[href]')) {
      if (control.closest('.vh, [aria-hidden="true"]')) continue;
      const cs = getComputedStyle(control);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      const rect = control.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      for (let ancestor = control.parentElement; ancestor && win.contains(ancestor); ancestor = ancestor.parentElement) {
        const acs = getComputedStyle(ancestor);
        if (ancestor === win || acs.overflowX === 'hidden' || acs.overflowX === 'clip') {
          const box = ancestor.getBoundingClientRect();
          const over = Math.max(rect.right - box.right, box.left - rect.left);
          if (over > 2) {
            found.push(`${side} cuts ${control.localName} sideways by ${Math.round(over)}px`);
            break;
          }
        }
      }
    }
  }
  return found;
}

/** Plays a card's demo as a visitor would. Whatever it logs or throws is reported like any other error. */
async function playDemo(page, where, { isMobile }) {
  await page.evaluate(() => {
    window.__proveHeights = {};
    window.__proveObservers = [];
    for (const side of ['without', 'with']) {
      const card = document.querySelector(`.pm-pair > .pm-${side}`);
      if (!(card instanceof HTMLElement)) continue;
      const start = card.offsetHeight;
      const entry = { start, min: start, max: start };
      window.__proveHeights[side] = entry;
      const observer = new ResizeObserver(() => {
        const h = card.offsetHeight;
        if (h < entry.min) entry.min = h;
        if (h > entry.max) entry.max = h;
      });
      observer.observe(card);
      window.__proveObservers.push(observer);
    }
  });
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
  const heights = await page.evaluate(() => {
    for (const observer of window.__proveObservers ?? []) observer.disconnect();
    window.__proveObservers = [];
    return window.__proveHeights;
  });
  for (const [side, { start, min, max }] of Object.entries(heights ?? {})) {
    if (max - min > 1) {
      report(where, `changes ${side} card height while its demo plays (${min}px to ${max}px, started at ${start}px)`);
    }
  }
}

/** Runs in the page on /: whether any animation in the deck animates a transform on an SVG element. */
async function findSvgTransforms() {
  const slots = [...document.querySelectorAll('.pm-slot')];
  const drawn = slots.map((slot) => slot.dataset.drawn);
  try {
    for (const slot of slots) slot.dataset.drawn = 'near';
    // Two frames let Chrome draw every skipped card so its miniature's animations exist.
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const found = new Set();
    for (const slot of slots) {
      const mini = slot.querySelector('.pm-mini');
      if (mini && mini.getAnimations({ subtree: true }).length === 0) {
        found.add(`${slot.dataset.slug ?? slot.id} has no running miniature animations to check`);
      }
    }
    for (const animation of document.getAnimations()) {
      const target = animation.effect?.target;
      if (!(target instanceof SVGElement) || !target.closest('.pm-field')) continue;
      const frames = animation.effect.getKeyframes();
      if (!frames.some((frame) => 'transform' in frame || 'translate' in frame || 'rotate' in frame || 'scale' in frame)) continue;
      const card = target.closest('.pm-slot')?.dataset.slug ?? 'deck';
      const name = animation.animationName || animation.transitionProperty || 'transform';
      found.add(`${card} animates a transform on <${target.localName}> (${name})`);
    }
    return [...found];
  } finally {
    slots.forEach((slot, i) => {
      if (drawn[i] === undefined) delete slot.dataset.drawn;
      else slot.dataset.drawn = drawn[i];
    });
  }
}

/** Turns the wheel under a resting mouse and counts how often the shade over the other cards comes or goes. */
async function wheelFlashes(page) {
  const { x, y } = await page.evaluate(() => {
    const box = document.querySelector('.pm-hit').getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });
  await page.mouse.move(x, y, { steps: 3 });
  await page.waitForSelector('.pm-field .is-dim', { state: 'attached' });
  await page.evaluate(() => {
    const field = document.querySelector('.pm-field');
    const shaded = () => field.querySelector('.is-dim') !== null;
    let was = shaded();
    window.flashes = 0;
    new MutationObserver(() => {
      if (shaded() !== was) window.flashes++;
      was = shaded();
    }).observe(field, { subtree: true, attributeFilter: ['class'] });
  });
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(350);
  }
  await page.mouse.move(0, 0);
  return page.evaluate(() => window.flashes);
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
    if (view.name === '1440' && path.startsWith('/details/')) {
      await page.setViewportSize({ width: 1536, height: 730 });
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      for (const what of await page.evaluate(checkLaptopHint)) report(`${path} at 1536x730`, what);
      if (values.play) await page.setViewportSize({ width: 1440, height: 900 });
    }
    if (values.play && path.startsWith('/details/')) await playDemo(page, where, view);
    if (path === '/') {
      for (const what of await page.evaluate(findSvgTransforms)) report(where, what);
      if (!view.isMobile) {
        const flashes = await wheelFlashes(page);
        // A mouse that comes to rest on a gap between two cards lifts the shade and brings it back once.
        if (flashes > 3) report(where, `flashes as it scrolls: its shade came or went ${flashes} times in six turns of the wheel`);
      }
      await page.evaluate(filterFromEnd);
      await page.waitForFunction(endsWithCards, null, { timeout: 8_000 }).catch(() => report(where, 'scrolls past the last card, or starts below the first, after a filter'));
    }
  } catch (error) {
    report(where, error.message.split('\n')[0]);
  } finally {
    await page.close();
  }
}

async function checkNarrowCuts(context, path) {
  const where = `${path} at 720`;
  const page = await context.newPage();
  page.on('pageerror', (error) => report(where, `threw ${error.message}`));
  try {
    const response = await page.goto(origin + path, { waitUntil: 'load' });
    if (!response.ok()) report(where, `answered ${response.status()}`);
    await page
      .waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 15_000 })
      .catch(() => report(where, 'has a demo that never started'));
    await stopDemo(page, where);
    await page.waitForFunction(atRest, null, { timeout: 15_000 }).catch(() => report(where, 'never comes to rest'));
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    for (const what of await page.evaluate(findSidewaysCuts)) report(where, what);
  } catch (error) {
    report(where, error.message.split('\n')[0]);
  } finally {
    await page.close();
  }
}

/** Walks a filtered pile: open a card, press Next, press Next twice quickly, Back to deck,
 *  then browser Forward, checking each page, its flight, the kept filter and [data-flying].
 *  Last, Back to deck after so many pages that the browser has dropped the deck's own. */
async function checkFilteredWalk({ name, width, height, ...rest }) {
  const where = `filtered walk at ${name}`;
  const context = await browser.newContext({ viewport: { width, height }, ...rest });
  const page = await context.newPage();
  page.on('pageerror', (error) => report(where, `threw ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') report(where, `logged ${message.text()} (${message.location().url})`);
  });
  const isPhone = Boolean(rest.isMobile);
  const press = async (locator) => (isPhone ? locator.tap() : locator.click());
  const settleFlight = () =>
    page.evaluate(async () => {
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const animations = document
        .getAnimations()
        .filter((animation) => animation.effect?.pseudoElement?.startsWith('::view-transition'));
      await Promise.allSettled(animations.map((animation) => animation.finished));
      await new Promise((done) => requestAnimationFrame(done));
    });
  const checkStep = async (step, wantPath, wantFlight, extra) => {
    await page.waitForFunction(
      (want) =>
        location.pathname === want &&
        (want === '/' ? Boolean(document.querySelector('[data-pm-field][data-watched]')) : !document.querySelector('astro-island[ssr]')),
      wantPath,
      { timeout: 6_000 },
    );
    await settleFlight();
    await page.waitForFunction(() => !document.querySelector('[data-flying]'), null, { timeout: 3_000 }).catch(() => {});
    const state = await page.evaluate(() => ({
      path: location.pathname,
      search: location.search,
      flight: document.documentElement.dataset.flight ?? null,
      flying: document.querySelectorAll('[data-flying]').length,
      pill: document.querySelector('.pm-pill[aria-pressed="true"]')?.dataset.cat ?? null,
      shown: document.querySelectorAll('.pm-slot[data-filtered="false"]').length,
      prevHref: document.querySelector('.pm-turn[rel="prev"]')?.getAttribute('href') ?? null,
      nextHref: document.querySelector('.pm-turn[rel="next"]')?.getAttribute('href') ?? null,
    }));
    if (state.path !== wantPath) report(where, `${step} ended on ${state.path}, expected ${wantPath}`);
    if (state.flight !== wantFlight) report(where, `${step} had flight "${state.flight}", expected "${wantFlight}"`);
    if (state.flying > 0) report(where, `${step} left ${state.flying} card(s) raised ([data-flying])`);
    extra?.(state);
    return state;
  };
  try {
    await page.goto(origin + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => Boolean(document.querySelector('[data-pm-field][data-watched]')), null, { timeout: 8_000 });
    const formsPill = page.locator('.pm-pill[data-cat="Forms"]');
    await formsPill.evaluate((el) => el.scrollIntoView({ inline: 'center', behavior: 'instant' }));
    await press(formsPill);
    await page.waitForFunction(
      () => {
        const pill = document.querySelector('.pm-pill[data-cat="Forms"]');
        const want = Number(pill?.querySelector('.pm-pill-n')?.textContent);
        return (
          pill?.getAttribute('aria-pressed') === 'true' &&
          want >= 4 &&
          document.querySelectorAll('.pm-slot[data-filtered="false"]').length === want &&
          document.querySelectorAll('.pm-slot[data-filtered="false"][data-category="Forms"]').length === want
        );
      },
      null,
      { timeout: 5_000 },
    );
    const pile = await page.evaluate(() =>
      [...document.querySelectorAll('.pm-slot[data-filtered="false"]')]
        .sort((a, b) => Number(a.style.getPropertyValue('--i')) - Number(b.style.getPropertyValue('--i')))
        .map((slot) => slot.dataset.slug)
        .filter((slug) => slug && slug !== 'skill'),
    );
    if (pile.length < 4) {
      report(where, `Forms filter only showed ${pile.length} cards`);
      return;
    }
    const [c0, c1, c2, c3] = pile;
    await page.waitForFunction(
      (slug) => {
        const card = document.querySelector(`#card-${slug} .pm-card`);
        if (!card?.checkVisibility({ opacityProperty: true })) return false;
        const { top, bottom } = card.getBoundingClientRect();
        return bottom > 0 && top < innerHeight;
      },
      c0,
      { timeout: 5_000 },
    );

    await press(page.locator(isPhone ? `#card-${c0} .pm-mobile-link` : `[data-deck-slug="${c0}"]`));
    await checkStep('open card', `/details/${c0}`, 'flip', (state) => {
      if (state.prevHref !== null) report(where, `open card kept Previous (${state.prevHref}) at start of Forms`);
      if (state.nextHref !== `/details/${c1}`) report(where, `open card Next was ${state.nextHref}, expected /details/${c1}`);
    });

    await press(page.locator('.pm-turn[rel="next"]'));
    await checkStep('Next', `/details/${c1}`, 'step', (state) => {
      if (state.prevHref !== `/details/${c0}`) report(where, `Next Prev was ${state.prevHref}, expected /details/${c0}`);
      if (state.nextHref !== `/details/${c2}`) report(where, `Next Next was ${state.nextHref}, expected /details/${c2}`);
    });

    const nextBtn = page.locator('.pm-turn[rel="next"]');
    const box1 = await nextBtn.boundingBox();
    if (!box1) throw new Error('Next button has no box before rapid double press');
    const tapAt = async (box) => {
      // The right end holds the arrow, which stays put whatever the next title's width.
      const x = box.x + Math.max(box.width - 18, box.width / 2);
      const y = box.y + box.height / 2;
      if (isPhone) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };
    await tapAt(box1);
    await page.waitForFunction((want) => location.pathname === want, `/details/${c2}`, { timeout: 5_000 });
    const box2 = await nextBtn.boundingBox();
    await tapAt(box2 ?? box1);
    await checkStep('Next twice quickly', `/details/${c3}`, 'step', (state) => {
      if (state.prevHref !== `/details/${c2}`) report(where, `Next twice quickly Prev was ${state.prevHref}, expected /details/${c2}`);
    });

    await press(page.locator('[data-back-to-deck]'));
    await checkStep('Back to deck', '/', 'home', (state) => {
      if (state.search !== '?cat=Forms') report(where, `Back to deck search was "${state.search}", expected "?cat=Forms"`);
      if (state.pill !== 'Forms') report(where, `Back to deck pill was "${state.pill}", expected "Forms"`);
      if (state.shown !== pile.length) report(where, `Back to deck showed ${state.shown} cards, expected ${pile.length}`);
    });

    await page.goForward();
    await checkStep('Forward', `/details/${c0}`, 'flip', (state) => {
      if (state.prevHref !== null) report(where, `Forward kept Previous (${state.prevHref}) at start of Forms`);
      if (state.nextHref !== `/details/${c1}`) report(where, `Forward Next was ${state.nextHref}, expected /details/${c1}`);
    });

    await page.evaluate(() => {
      for (let n = 0; n < 60; n++) {
        const { index, deckSteps, ...state } = history.state;
        history.pushState({ ...state, index: index + 1, deckSteps: deckSteps + 1 }, '', location.href);
      }
    });
    await press(page.locator('[data-back-to-deck]'));
    await checkStep('Back to deck after 60 pages', '/', 'home', (state) => {
      if (state.search !== '?cat=Forms') report(where, `Back to deck after 60 pages search was "${state.search}", expected "?cat=Forms"`);
      if (state.pill !== 'Forms') report(where, `Back to deck after 60 pages pill was "${state.pill}", expected "Forms"`);
    });
  } catch (error) {
    report(where, error.message.split('\n')[0]);
  } finally {
    await context.close();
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
  if (pages.includes('/')) {
    await Promise.all(VIEWS.map((view) => checkFilteredWalk(view)));
  }
  if (values.play) {
    const detailPages = pages.filter((path) => path.startsWith('/details/'));
    if (detailPages.length) {
      const queue = [...detailPages];
      await Promise.all(
        Array.from({ length: Math.min(AT_ONCE, detailPages.length) }, async () => {
          const context = await browser.newContext({ viewport: { width: 720, height: 450 } });
          for (let path = queue.shift(); path; path = queue.shift()) await checkNarrowCuts(context, path);
          await context.close();
        }),
      );
    }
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
