/**
 * Share images (1200 by 630), drawn like the site: cards on the stitched felt mat, one
 * headline, and nothing small enough to need reading. Rendered at build time with Satori.
 */
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';

type SatoriFonts = Parameters<typeof satori>[1]['fonts'];
type Style = Record<string, string | number>;
type Node = { type: string; props: { style?: Style; children?: unknown } } | string | null;

export interface Colours {
  hi: string;
  c: string;
  lo: string;
}

const W = 1200;
const H = 630;
// As a PNG the mat's gradients come to 300-470 KB, and WhatsApp is known to drop previews
// over about 300 KB. Full-colour JPEG keeps the coloured text edges clean at a third of that.
const JPEG = { quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' } as const;
const RASTER = { fitTo: { mode: 'width', value: W } } as const;
const INK = '#f2f8f5';
const MAT = 'radial-gradient(circle at 50% 38%, #213430 0%, #142320 52%, #0b1412 100%)';
const GREEN: Colours = { hi: '#4fdc9c', c: '#0fae6b', lo: '#067a48' };

let cachedFonts: SatoriFonts | null = null;

async function loadFonts(): Promise<SatoriFonts> {
  if (cachedFonts) return cachedFonts;
  const file = (path: string) => readFile(resolve(process.cwd(), 'node_modules/@fontsource', path));
  const [sans600, sans700] = await Promise.all([
    file('instrument-sans/files/instrument-sans-latin-600-normal.woff'),
    file('instrument-sans/files/instrument-sans-latin-700-normal.woff'),
  ]);
  cachedFonts = [
    { name: 'Instrument Sans', data: sans600, weight: 600, style: 'normal' },
    { name: 'Instrument Sans', data: sans700, weight: 700, style: 'normal' },
  ];
  return cachedFonts;
}

/** A box. Satori lays out with flexbox only, so every box is a flex container. */
const box = (style: Style, ...children: Node[]): Node => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children: children.filter(Boolean) },
});

/** Drawn images, shared by every worktree on the machine. Drawing one takes over a second. */
const CACHE = join(tmpdir(), 'details-gallery-og');
let lockfile: Promise<string> | undefined;

/** Everything a drawing depends on names its file: what is drawn, how it is saved, and the installed libraries and fonts. */
async function cached(drawing: Node, draw: () => Promise<Uint8Array>): Promise<Uint8Array> {
  lockfile ??= readFile(resolve(process.cwd(), 'pnpm-lock.yaml'), 'utf8');
  const hash = createHash('sha256').update(JSON.stringify([drawing, W, H, RASTER, JPEG, await lockfile]));
  for (const font of await loadFonts()) hash.update(`${font.name} ${font.weight} ${font.style}`).update(new Uint8Array(font.data));
  const file = join(CACHE, `${hash.digest('hex')}.jpg`);
  const found = await readFile(file).catch(() => null);
  if (found?.length) return found;
  const image = await draw();
  // Renamed into place, so a build running beside this one never reads half a file. Windows
  // refuses the rename while that build has the file open; it holds the same image, so ours can go.
  const part = join(CACHE, `${randomUUID()}.part`);
  try {
    await mkdir(CACHE, { recursive: true });
    await writeFile(part, image);
    await rename(part, file);
  } catch {
    await rm(part, { force: true });
  }
  return image;
}

async function render(children: Node[]): Promise<Uint8Array> {
  const root = box(
    { position: 'relative', width: W, height: H, overflow: 'hidden', backgroundImage: MAT, fontFamily: 'Instrument Sans' },
    // The stitching, two rows of it, as on the mat's edge.
    box({ position: 'absolute', top: 14, left: 14, right: 14, bottom: 14, borderRadius: 26, border: '2px dashed rgba(200, 228, 214, 0.30)' }),
    box({ position: 'absolute', top: 23, left: 23, right: 23, bottom: 23, borderRadius: 20, border: '2px dashed rgba(200, 228, 214, 0.14)' }),
    ...children,
  );
  return cached(root, async () => {
    const svg = await satori(root as Parameters<typeof satori>[0], { width: W, height: H, fonts: await loadFonts() });
    const png = new Resvg(svg, RASTER).render().asPng();
    return sharp(png).jpeg(JPEG).toBuffer();
  });
}

/** The site's mark: a gem and the name. */
const wordmark = (style: Style = {}): Node =>
  box(
    { alignItems: 'center', gap: 14, fontSize: 32, fontWeight: 700, letterSpacing: '-0.035em', color: INK, ...style },
    box({
      width: 15,
      height: 15,
      borderRadius: 4,
      transform: 'rotate(45deg)',
      backgroundImage: `linear-gradient(135deg, ${GREEN.hi}, ${GREEN.c})`,
      boxShadow: `0 0 18px ${GREEN.c}`,
    }),
    'details.gallery',
  );

type Kind = 'with' | 'without' | 'rules';

interface CardOptions {
  kind: Kind;
  colours?: Colours;
  label: string;
  width: number;
  left: number;
  top: number;
  rotate: number;
}

/** A plain product window, sketched: a header, two rows and the one button. */
function windowSketch(width: number, kind: Kind, colours: Colours): Node {
  const u = width / 100;
  const plain = kind === 'without';
  const line = plain ? '#cfd5db' : '#dde3e9';
  const bar = (w: number, colour = line) => box({ width: w * u, height: 3.6 * u, borderRadius: 2 * u, backgroundColor: colour });
  if (kind === 'rules') {
    const shape = (style: Style) => box({ width: 20 * u, height: 20 * u, ...style });
    return box(
      { flex: 1, flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: 9 * u, borderRadius: 7 * u, padding: 10 * u, backgroundColor: '#0c0f12' },
      shape({ borderRadius: 4 * u, backgroundImage: 'linear-gradient(135deg, #7fa7ff, #3a5bdc)' }),
      shape({ borderRadius: 999, backgroundImage: 'linear-gradient(135deg, #ff9a7a, #e0452c)' }),
      shape({ borderRadius: 3 * u, transform: 'rotate(45deg) scale(0.82)', backgroundImage: 'linear-gradient(135deg, #ffd36e, #e09a12)' }),
      shape({ borderRadius: 999, backgroundImage: 'linear-gradient(135deg, #6ff0b5, #0fae6b)' }),
    );
  }
  return box(
    { flex: 1, flexDirection: 'column', justifyContent: 'center', gap: 6 * u, borderRadius: 7 * u, paddingLeft: 9 * u, paddingRight: 9 * u, backgroundColor: plain ? '#eef1f4' : '#fbfcfe' },
    box({ alignItems: 'center', gap: 4 * u }, box({ width: 9 * u, height: 9 * u, borderRadius: 999, backgroundColor: plain ? '#c3cad1' : colours.hi }), bar(34, plain ? '#aab3bc' : '#9aa5b2')),
    box({ flexDirection: 'column', gap: 3.4 * u, padding: 5 * u, borderRadius: 4 * u, backgroundColor: plain ? '#e2e7ec' : '#eff3f7' }, bar(58), bar(44), bar(52)),
    box({ alignSelf: 'flex-end', width: 30 * u, height: 10 * u, borderRadius: 3 * u, backgroundColor: plain ? '#aab3bc' : colours.c }),
  );
}

/** A card as the deck draws it: foil frame, window, name plate, and a shine on a With card. */
function card({ kind, colours = GREEN, label, width, left, top, rotate }: CardOptions): Node {
  const u = width / 100;
  const frame =
    kind === 'without'
      ? 'linear-gradient(168deg, #5a636b 0%, #3d444a 40%, #272c30 100%)'
      : kind === 'rules'
        ? 'linear-gradient(168deg, #2b2f35 0%, #15181c 45%, #07080a 100%)'
        : `linear-gradient(168deg, ${colours.hi} 0%, ${colours.c} 36%, ${colours.lo} 100%)`;
  const edge =
    kind === 'rules'
      ? 'linear-gradient(135deg, #ff7a7a, #ffd36e, #6ff0b5, #7fa7ff, #c38bff)'
      : kind === 'without'
        ? 'linear-gradient(135deg, #7c868f, #4a5258)'
        : `linear-gradient(135deg, #ffffff, ${colours.hi})`;
  return box(
    {
      position: 'absolute',
      left,
      top,
      width,
      height: width * 1.4,
      padding: 1.1 * u,
      borderRadius: 7 * u,
      backgroundImage: edge,
      transform: `rotate(${rotate}deg)`,
      boxShadow: '0 28px 50px rgba(0, 0, 0, 0.55), 0 6px 14px rgba(0, 0, 0, 0.35)',
    },
    box(
      { position: 'relative', flex: 1, flexDirection: 'column', gap: 4 * u, padding: 5.5 * u, paddingBottom: 0, borderRadius: 6 * u, backgroundImage: frame, overflow: 'hidden' },
      box({ height: 100 * u - 34 * u, display: 'flex' }, windowSketch(width, kind, colours)),
      box(
        {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          fontSize: label.length > 16 ? 8.4 * u : 10 * u,
          fontWeight: 700,
          letterSpacing: '-0.03em',
          lineHeight: 1.05,
          color: kind === 'without' ? '#c9d0d6' : '#ffffff',
        },
        label,
      ),
      kind === 'without'
        ? null
        : box({
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: 'linear-gradient(118deg, rgba(255,255,255,0) 32%, rgba(255,255,255,0.30) 46%, rgba(255,255,255,0.06) 52%, rgba(255,255,255,0) 64%)',
          }),
    ),
  );
}

/** A soft pool of a card's colour on the mat, behind the cards. */
const glow = (colour: string, left: number, top: number, size: number): Node =>
  box({
    position: 'absolute',
    left: left - size / 2,
    top: top - size / 2,
    width: size,
    height: size,
    borderRadius: 999,
    backgroundImage: `radial-gradient(circle, ${colour}66 0%, ${colour}22 40%, ${colour}00 70%)`,
  });

const headline = (text: string, style: Style): Node =>
  box({ position: 'absolute', fontSize: 84, fontWeight: 700, lineHeight: 1.0, letterSpacing: '-0.045em', color: INK, ...style }, text);

/** The text column beside the cards ends where the tilted back card begins. */
const COLUMN = 490;

/** As large as the column allows, so the longest word stays clear of the cards. */
function fit(text: string, largest = 92): number {
  const longest = Math.max(...text.split(' ').map((word) => word.length));
  return Math.min(largest, Math.floor(COLUMN / (longest * 0.53)), text.length > 16 ? 76 : largest);
}

/** A card page: its name as the headline, and the pair, Without behind With. */
export function renderCardOg(title: string, colours: Colours): Promise<Uint8Array> {
  return render([
    glow(colours.c, 900, 320, 620),
    wordmark({ position: 'absolute', left: 72, top: 64 }),
    headline(title, { left: 72, top: 0, bottom: 0, width: COLUMN, alignItems: 'center', fontSize: fit(title) }),
    box({ position: 'absolute', left: 72, bottom: 72, width: 120, height: 10, borderRadius: 5, backgroundImage: `linear-gradient(90deg, ${colours.hi}, ${colours.c})` }),
    card({ kind: 'without', label: 'Without', width: 250, left: 600, top: 160, rotate: -10 }),
    card({ kind: 'with', colours, label: 'With', width: 282, left: 848, top: 112, rotate: 6 }),
  ]);
}

/** The deck: a hand of cards fanned up from the foot, under the line that says what it is. */
export function renderHomeOg(cards: { title: string; colours: Colours }[]): Promise<Uint8Array> {
  const hand = cards.slice(0, 7);
  const width = 196;
  const pivot = { x: W / 2, y: 1290 };
  const reach = 860;
  const step = 8.5;
  const mid = (hand.length - 1) / 2;
  const fanned = hand.map((item, i) => {
    const angle = (i - mid) * step;
    const rad = (angle * Math.PI) / 180;
    const raised = i === Math.round(mid);
    const cx = pivot.x + reach * Math.sin(rad);
    const cy = pivot.y - reach * Math.cos(rad) - (raised ? 34 : 0);
    // Only the raised card's name is in full view; the others would show as cut-off words.
    return card({ kind: 'with', colours: item.colours, label: raised ? item.title : '', width, left: cx - width / 2, top: cy - (width * 1.4) / 2, rotate: angle });
  });
  // The raised middle card is drawn last, so it lies on top, as in the deck's hand.
  const middle = Math.round(mid);
  const order = [...fanned.slice(0, middle), ...fanned.slice(middle + 1).reverse(), fanned[middle]];
  return render([
    glow(hand[middle]?.colours.c ?? GREEN.c, W / 2, 520, 760),
    wordmark({ position: 'absolute', left: 0, right: 0, top: 58, justifyContent: 'center' }),
    box(
      { position: 'absolute', left: 0, right: 0, top: 116, flexDirection: 'column', alignItems: 'center', fontSize: 72, fontWeight: 700, lineHeight: 1.0, letterSpacing: '-0.045em', color: INK },
      box({}, 'Small interface details,'),
      box({}, 'felt side by side.'),
    ),
    ...order,
  ]);
}

/** A page beside the deck: its headline, and the cards that stand for it. */
export function renderPageOg(title: string, cards: CardOptions[] | 'rules', accent: Colours = GREEN): Promise<Uint8Array> {
  const shown =
    cards === 'rules'
      ? [card({ kind: 'rules', label: 'Design language', width: 290, left: 800, top: 112, rotate: 7 })]
      : cards.map((options) => card(options));
  return render([
    glow(cards === 'rules' ? '#7fa7ff' : accent.c, 920, 320, 620),
    wordmark({ position: 'absolute', left: 72, top: 64 }),
    headline(title, { left: 72, top: 0, bottom: 0, width: COLUMN, alignItems: 'center', fontSize: fit(title, 84) }),
    box({
      position: 'absolute',
      left: 72,
      bottom: 72,
      width: 120,
      height: 10,
      borderRadius: 5,
      backgroundImage:
        cards === 'rules' ? 'linear-gradient(90deg, #ff7a7a, #ffd36e, #6ff0b5, #7fa7ff)' : `linear-gradient(90deg, ${accent.hi}, ${accent.c})`,
    }),
    ...shown,
  ]);
}

export type { CardOptions };
