import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { brotliCompressSync, constants } from 'node:zlib';
import { chromium } from 'playwright-core';

const HELP = `Measures the built site in headless Chrome, as a mid-range phone on 4G and as a desktop.

  pnpm perf                          every case, medians and spread
  pnpm perf load deck                only these cases: load, deck, open
  pnpm perf --against <other dist>   both builds, turn about, with the difference and its 95% interval
  pnpm perf --profile phone          one profile: phone, desktop, or sharp, a desktop at 2x that runs only when named
  pnpm perf --page about             one page of the load case, home for the deck
  pnpm perf open --card thumb-reach  the card to open and come back from
  pnpm perf --runs 15                more runs (default 9)
  pnpm perf --json <file>            also save every run

Run pnpm build first, and keep the machine quiet. In a comparison A is dist and B is the other build,
and a difference is marked only when its interval leaves out zero.
Phone and sharp launch Chrome at true 2x density (--force-device-scale-factor=2), so older baselines no longer compare.
Set CHROME_PATH to use a browser other than the installed Chrome.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    against: { type: 'string' },
    profile: { type: 'string' },
    page: { type: 'string', multiple: true },
    // Not the deck's first card: the site warms that one for every visitor.
    card: { type: 'string', default: 'skeleton-screens' },
    runs: { type: 'string', default: '9' },
    json: { type: 'string' },
    help: { type: 'boolean', short: 'h' },
  },
});
if (values.help) {
  console.log(HELP);
  process.exit(0);
}

const root = fileURLToPath(new URL('..', import.meta.url));
const RUNS = Number(values.runs);
const PAGES = (values.page ?? ['home', 'details/skeleton-screens', 'about', 'skill', 'design-language']).map((name) => (name === 'home' ? '/' : `/${name}`));
const CARD = values.card;

const PROFILES = {
  phone: {
    context: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    cpu: 4,
    // Chrome DevTools' Fast 4G.
    network: { latency: 165, downloadThroughput: (8.1 * 1e6) / 8, uploadThroughput: (1.35 * 1e6) / 8 },
  },
  desktop: {
    context: { viewport: { width: 1440, height: 900 } },
    cpu: 1,
    network: { latency: 40, downloadThroughput: (40 * 1e6) / 8, uploadThroughput: (10 * 1e6) / 8 },
  },
};
// Chrome scrolls the mat on the compositor only on a sharp screen, so the same change can cost differently there.
PROFILES.sharp = { ...PROFILES.desktop, context: { ...PROFILES.desktop.context, deviceScaleFactor: 2 } };

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};
const PACKED = new Set(['.html', '.css', '.js', '.svg', '.txt', '.md', '.xml']);

/** Serves a build as Cloudflare does: compressed, no trailing slash, and hashed files kept for good. */
async function serve(dist) {
  if (!existsSync(join(dist, 'index.html'))) {
    console.error(`${dist} has no pages. Run pnpm build first.`);
    process.exit(1);
  }
  const kept = new Map();
  const read = (path) => {
    if (kept.has(path)) return kept.get(path);
    const file = [path, `${path}.html`, join(path, 'index.html')].map((end) => join(dist, end)).find((at) => statSync(at, { throwIfNoEntry: false })?.isFile());
    if (!file) return null;
    const type = extname(file);
    const raw = readFileSync(file);
    const body = PACKED.has(type) ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }) : raw;
    const headers = {
      'content-type': TYPES[type] ?? 'application/octet-stream',
      'cache-control': path.startsWith('/_astro/') ? 'public, max-age=31536000, immutable' : 'public, max-age=60',
      'content-length': body.length,
      ...(PACKED.has(type) && { 'content-encoding': 'br' }),
    };
    kept.set(path, { body, headers });
    return kept.get(path);
  };
  const server = createServer((request, response) => {
    const found = read(decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    response.writeHead(found ? 200 : 404, found?.headers);
    response.end(found?.body);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

/** Runs in every page before its own scripts. */
function watch() {
  const seen = { lcp: 0, cls: 0, long: [], frames: null, marks: {} };
  window.perfSeen = seen;
  const on = (type, take) => new PerformanceObserver((list) => list.getEntries().forEach(take)).observe({ type, buffered: true });
  on('largest-contentful-paint', (entry) => (seen.lcp = entry.startTime));
  on('layout-shift', (entry) => entry.hadRecentInput || (seen.cls += entry.value));
  on('longtask', (entry) => seen.long.push([entry.startTime, entry.duration]));
  const mark = (name) => (seen.marks[name] ??= performance.now());
  const alive = () => {
    if (document.readyState !== 'loading' && !document.querySelector('astro-island[ssr]')) return mark('alive');
    requestAnimationFrame(alive);
  };
  requestAnimationFrame(alive);
  // The page's script adds the rail in the same turn as it sets up everything else, whichever event it waits for.
  new MutationObserver((_, self) => {
    if (!document.querySelector('.pm-rail')) return;
    mark('ready');
    self.disconnect();
  }).observe(document, { childList: true, subtree: true });
  document.addEventListener('astro:page-load', () => mark('booted'));
  const start = document.startViewTransition?.bind(document);
  if (start) {
    document.startViewTransition = (...args) => {
      const transition = start(...args);
      transition.ready.then(
        () => {
          if (window.perfTrip && !window.perfTrip.flight) window.perfTrip.flight = performance.now();
        },
        () => {},
      );
      return transition;
    };
  }
}

/** Runs in the page: whether every animation that ends has ended. */
const atRest = () =>
  document.getAnimations().every((animation) => animation.playState !== 'running' || animation.effect?.getComputedTiming().endTime === Infinity);

const blocked = (long, from = 0, to = Infinity) => long.reduce((sum, [at, took]) => sum + (at >= from && at < to ? Math.max(0, took - 50) : 0), 0);

let browser;
let control;

async function launch(profile) {
  const scale = profile.context.deviceScaleFactor ?? 1;
  // Playwright's deviceScaleFactor alone still draws at 1x on the compositor; launch Chrome at the profile's true density.
  const args = [
    ...['--enable-gpu', '--use-angle=d3d11'].slice(0, process.platform === 'win32' ? 2 : 1),
    `--force-device-scale-factor=${scale}`,
  ];
  browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args,
  });
  control = await browser.newBrowserCDPSession();
}

/** Seconds of processor time that Chrome's processes have used, all but the browser's own. */
async function processors() {
  const { processInfo } = await control.send('SystemInfo.getProcessInfo');
  return processInfo.reduce((sum, { type, cpuTime }) => (type === 'browser' ? sum : sum + cpuTime), 0);
}

/** What an empty page costs in a second. Chrome slows a page down by keeping a processor busy, and that is not the site's. */
async function emptyPage(profile) {
  const { context, page } = await open(profile, '');
  await page.waitForTimeout(500);
  const before = [await processors(), performance.now()];
  await page.waitForTimeout(3000);
  const spent = (((await processors()) - before[0]) * 1e6) / (performance.now() - before[1]);
  await context.close();
  return spent;
}

async function mainThread(session) {
  const { metrics } = await session.send('Performance.getMetrics');
  return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
}

async function open(profile, origin) {
  const context = await browser.newContext(profile.context);
  const page = await context.newPage();
  await page.addInitScript(watch);
  const session = await context.newCDPSession(page);
  await session.send('Performance.enable');
  await session.send('Network.enable');
  await session.send('Network.emulateNetworkConditions', { offline: false, ...profile.network });
  await session.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
  const traffic = { bytes: 0, requests: 0 };
  // Images written into the CSS as data: addresses are not fetched.
  const inline = new Set();
  session.on('Network.requestWillBeSent', ({ requestId, request }) => request.url.startsWith('data:') && inline.add(requestId));
  session.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    if (inline.has(requestId)) return;
    traffic.bytes += encodedDataLength;
    traffic.requests += 1;
  });
  return { context, page, session, traffic, origin };
}

/** Stopping one demo would keep the next cards still too. */
async function stopDemo(page) {
  await page.keyboard.press('Escape');
  await page.evaluate(() => localStorage.removeItem('dg-demo-auto'));
}

async function load({ page, session, traffic, origin }, { path }) {
  await page.goto(origin + path, { waitUntil: 'load' });
  await page.waitForFunction(() => window.perfSeen.marks.alive && window.perfSeen.marks.ready && window.perfSeen.marks.booted, null, { timeout: 30_000 });
  // A demo that starts by itself is not part of loading, and a key keeps it from starting.
  if (path.startsWith('/details/')) await stopDemo(page);
  const first = { ...traffic };
  await page.waitForTimeout(1500);
  const main = await mainThread(session);
  const seen = await page.evaluate(() => ({
    ...window.perfSeen,
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
  }));
  return {
    'KB to start': first.bytes / 1024,
    'requests to start': first.requests,
    'first paint ms': seen.fcp,
    'largest paint ms': seen.lcp,
    'usable ms': Math.max(seen.marks.alive, seen.marks.ready),
    'blocked ms': blocked(seen.long),
    'main thread ms': main.TaskDuration * 1000,
    'style and layout ms': (main.RecalcStyleDuration + main.LayoutDuration) * 1000,
    'layout shift x1000': seen.cls * 1000,
    'DOM nodes': main.Nodes,
  };
}

/** Works the page and says what it cost: frames, main thread and processors. */
async function cost({ page, session, floor }, name, work) {
  const before = [await mainThread(session), await processors()];
  await page.evaluate(() => {
    const frames = [];
    window.perfSeen.frames = frames;
    window.perfSeen.from = performance.now();
    const tick = (now) => {
      if (window.perfSeen.frames !== frames) return;
      frames.push(now);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await work();
  const { gaps, long } = await page.evaluate(() => {
    const { frames, from, long: tasks } = window.perfSeen;
    window.perfSeen.frames = null;
    return { gaps: frames.slice(1).map((at, i) => at - frames[i]), long: tasks.filter(([at]) => at >= from) };
  });
  const after = [await mainThread(session), await processors()];
  const total = gaps.reduce((sum, gap) => sum + gap, 0);
  return {
    [`${name}: main thread ms/s`]: ((after[0].TaskDuration - before[0].TaskDuration) * 1e6) / total,
    [`${name}: processors ms/s`]: ((after[1] - before[1]) * 1e6) / total - floor,
    [`${name}: late frames %`]: (gaps.reduce((sum, gap) => sum + Math.max(0, Math.round(gap / 16.7) - 1), 0) / (total / 16.7)) * 100,
    [`${name}: worst frame ms`]: Math.max(...gaps),
    [`${name}: blocked ms`]: blocked(long),
  };
}

/** What the page costs while nobody touches it. Counting its frames would make it draw some, so they are not counted. */
async function rest({ page, session, floor }) {
  const before = [await mainThread(session), await processors(), performance.now()];
  await page.waitForTimeout(4000);
  const after = [await mainThread(session), await processors(), performance.now()];
  const total = after[2] - before[2];
  return {
    'idle: main thread ms/s': ((after[0].TaskDuration - before[0].TaskDuration) * 1e6) / total,
    'idle: style and layout ms/s': ((after[0].RecalcStyleDuration + after[0].LayoutDuration - before[0].RecalcStyleDuration - before[0].LayoutDuration) * 1e6) / total,
    'idle: processors ms/s': ((after[1] - before[1]) * 1e6) / total - floor,
  };
}

async function settle(page, origin) {
  await page.goto(`${origin}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.perfSeen.marks.booted, null, { timeout: 30_000 });
  await page.waitForFunction(atRest, null, { timeout: 30_000 });
  await page.waitForTimeout(2500);
}

async function deck(tab, { phone }) {
  const { page, session, origin } = tab;
  await settle(page, origin);
  const result = await rest(tab);
  const touch = (type, y) => session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 195, y }] });
  /** Down the deck and on: four flicks of a thumb, or a wheel turned for two seconds. */
  const scroll = async () => {
    if (phone) {
      for (let flick = 0; flick < 4; flick++) {
        await touch('touchStart', 700);
        for (let y = 660; y >= 180; y -= 40) {
          await touch('touchMove', y);
          await page.waitForTimeout(16);
        }
        await touch('touchEnd');
        await page.waitForTimeout(350);
      }
    } else {
      await page.mouse.move(720, 450);
      for (let turn = 0; turn < 40; turn++) {
        await page.mouse.wheel(0, 120);
        await page.waitForTimeout(50);
      }
    }
  };
  /** Runs in the page: how far down the deck it is. The page scrolls on a phone, and the mat on a desktop. */
  const depth = () => Math.max(window.scrollY, document.querySelector('.pm-scroll').scrollTop);
  Object.assign(result, await cost(tab, 'scroll', scroll));
  result['scroll: distance px'] = await page.evaluate(depth);
  if (result['scroll: distance px'] < 1000) throw new Error('The deck did not scroll, so its scroll figures mean nothing.');
  await page.evaluate(() => [window, document.querySelector('.pm-scroll')].forEach((part) => part.scrollTo({ top: 0, behavior: 'instant' })));
  await page.waitForTimeout(600);
  const pick = (category) =>
    page.evaluate(
      (name) =>
        new Promise((done) => {
          const from = performance.now();
          document.querySelector(`.pm-pill[data-cat="${name}"]`).click();
          requestAnimationFrame(() => setTimeout(() => done(performance.now() - from)));
        }),
      category,
    );
  let answered = 0;
  Object.assign(
    result,
    await cost(tab, 'filter', async () => {
      answered = await pick('Forms');
      await page.waitForTimeout(900);
      answered = Math.max(answered, await pick('All'));
      await page.waitForTimeout(900);
    }),
  );
  result['filter: next frame ms'] = answered;
  if (!phone) {
    Object.assign(
      result,
      await cost(tab, 'point', async () => {
        for (let step = 0; step <= 60; step++) {
          await page.mouse.move(240 + step * 16, 420 + Math.sin(step / 5) * 160);
          await page.waitForTimeout(16);
        }
      }),
    );
  }
  return result;
}

async function flight(tab, { phone }) {
  const { page, origin } = tab;
  await settle(page, origin);
  const link = page.locator(phone ? `#card-${CARD} .pm-mobile-link` : `.pm-hit[data-deck-slug="${CARD}"]`);
  await link.scrollIntoViewIfNeeded();
  if (phone) {
    await page.waitForTimeout(600);
  } else {
    const box = await link.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
    await page.waitForTimeout(150);
  }
  /** Runs in the page: notes when the next page is in place, when flight starts, and when it answers. */
  const listen = () => {
    window.perfTrip = { from: 0 };
    const trip = window.perfTrip;
    addEventListener('click', () => (trip.from ||= performance.now()), { capture: true, once: true });
    addEventListener('popstate', () => (trip.from ||= performance.now()), { capture: true, once: true });
    document.addEventListener('astro:after-swap', () => (trip.swapped = performance.now()), { once: true });
    document.addEventListener(
      'astro:page-load',
      () => {
        const ready = () => {
          if (!document.querySelector('astro-island[ssr]')) return (trip.ready = performance.now());
          requestAnimationFrame(ready);
        };
        ready();
      },
      { once: true },
    );
  };
  const trip = async (name) => {
    await page.waitForFunction(() => window.perfTrip.ready, null, { timeout: 30_000 });
    if (name === 'open') await stopDemo(page);
    await page.waitForTimeout(1200);
    const { from, swapped, flight: flew, ready, long } = await page.evaluate(() => ({ ...window.perfTrip, long: window.perfSeen.long }));
    return {
      [`${name}: page in place ms`]: swapped - from,
      [`${name}: flight starts ms`]: flew ? flew - from : Number.NaN,
      [`${name}: usable ms`]: ready - from,
      [`${name}: blocked ms`]: blocked(long, from),
    };
  };
  await page.evaluate(listen);
  await (phone ? link.tap() : link.click());
  const there = await trip('open');
  await page.evaluate(listen);
  await page.evaluate(() => history.back());
  return { ...there, ...(await trip('back')) };
}

const CASES = {
  load: { pages: PAGES, run: load },
  deck: { pages: ['/'], run: deck },
  open: { pages: [`/details/${CARD}`], run: flight },
};
const wanted = positionals.length ? positionals : Object.keys(CASES);
const profiles = values.profile ? [values.profile] : ['phone', 'desktop'];
const unknown = [...wanted.filter((name) => !CASES[name]), ...profiles.filter((name) => !PROFILES[name])];
if (unknown.length || !(RUNS > 0)) {
  console.error(unknown.length ? `Unknown: ${unknown.join(', ')}` : '--runs needs a number');
  process.exit(1);
}

const middle = (list) => {
  const sorted = [...list].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
};
/** Half the distance between the quartiles, as a share of the median. */
const spread = (list) => {
  const sorted = [...list].sort((a, b) => a - b);
  const at = (part) => sorted[Math.round((sorted.length - 1) * part)];
  return middle(list) ? ((at(0.75) - at(0.25)) / 2 / middle(list)) * 100 : 0;
};
/** The 95% interval of the median of paired differences, by resampling them. */
const interval = (pairs) => {
  let seed = 1;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const medians = Array.from({ length: 2000 }, () => middle(pairs.map(() => pairs[Math.floor(random() * pairs.length)]))).sort((a, b) => a - b);
  return [medians[49], medians[1949]];
};
const show = (value) => (Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(1));

const builds = [{ name: 'A', dist: join(root, 'dist') }, ...(values.against ? [{ name: 'B', dist: resolve(values.against) }] : [])];
for (const build of builds) build.server = await serve(build.dist);

const all = [];
console.log('Note: phone and sharp run at true 2x density; older baselines no longer compare.');
try {
  for (const profileName of profiles) {
    const profile = PROFILES[profileName];
    await launch(profile);
    try {
      const floor = await emptyPage(profile);
      for (const caseName of wanted) {
        for (const path of CASES[caseName].pages) {
          const runs = Object.fromEntries(builds.map(({ name }) => [name, []]));
          // The first turn only warms the browser.
          for (let turn = -1; turn < RUNS; turn++) {
            for (const build of turn % 2 ? builds : builds.toReversed()) {
              const tab = { ...(await open(profile, build.server.origin)), floor };
              try {
                const result = await CASES[caseName].run(tab, { path, phone: profileName === 'phone' });
                if (turn >= 0) runs[build.name].push(result);
              } finally {
                await tab.context.close();
              }
            }
          }
          all.push({ profile: profileName, case: caseName, page: path, runs });
          console.log(`\n${profileName} · ${caseName} · ${path}`);
          for (const metric of Object.keys(runs.A[0])) {
            const a = runs.A.map((run) => run[metric]);
            let line = `  ${metric.padEnd(34)} ${show(middle(a)).padStart(8)}  ±${spread(a).toFixed(0)}%`;
            if (runs.B) {
              const b = runs.B.map((run) => run[metric]);
              const [low, high] = interval(b.map((value, i) => value - a[i]));
              const clear = low > 0 || high < 0;
              const change = middle(a) ? ((middle(b) - middle(a)) / middle(a)) * 100 : 0;
              line += `  → ${show(middle(b)).padStart(8)}  ${change > 0 ? '+' : ''}${change.toFixed(0)}%  [${show(low)}, ${show(high)}]${clear ? '  *' : ''}`;
            }
            console.log(line);
          }
        }
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  for (const { server } of builds) server.close();
}
if (values.json) writeFileSync(values.json, JSON.stringify(all));
