export type Mode = 'raw' | 'sized';
export type Kind = 'serif' | 'sans';

export const KINDS: readonly { id: Kind; label: string }[] = [
  { id: 'serif', label: 'Serif' },
  { id: 'sans', label: 'Sans-serif' },
];

export const ARRIVAL = { min: 400, max: 4000, step: 200, initial: 1600 };

const WEB_FONT = 'Instrument Sans';

/**
 * Read from the font files with @capsizecss/unpack, as shares of the em. The average width is
 * weighted by how often each letter is used in English.
 */
const WEB = { ascent: 0.97, descent: 0.25, average: { 400: 0.458, 600: 0.471 } } as const;

type Weight = keyof typeof WEB.average;
const WEIGHTS: readonly Weight[] = [400, 600];

interface StandIn {
  name: string;
  /** The names it goes by, full and PostScript, with the fonts made to the same widths. */
  locals: Record<Weight, readonly string[]>;
  average: Record<Weight, number>;
}

/** In the order a device is searched. Windows, macOS and iOS have the first of each, Android the second. */
const STAND_INS: Record<Kind, readonly StandIn[]> = {
  serif: [
    {
      name: 'Times',
      locals: {
        400: ['Times New Roman', 'TimesNewRomanPSMT', 'Liberation Serif', 'LiberationSerif'],
        600: ['Times New Roman Bold', 'TimesNewRomanPS-BoldMT', 'Liberation Serif Bold', 'LiberationSerif-Bold'],
      },
      average: { 400: 0.4063, 600: 0.4326 },
    },
    {
      name: 'Noto Serif',
      locals: {
        400: ['Noto Serif', 'Noto Serif Regular', 'NotoSerif-Regular', 'NotoSerif'],
        600: ['Noto Serif Bold', 'NotoSerif-Bold'],
      },
      average: { 400: 0.481, 600: 0.512 },
    },
  ],
  sans: [
    {
      name: 'Arial',
      locals: {
        400: ['Arial', 'ArialMT', 'Liberation Sans', 'LiberationSans'],
        600: ['Arial Bold', 'Arial-BoldMT', 'Liberation Sans Bold', 'LiberationSans-Bold'],
      },
      average: { 400: 0.4458, 600: 0.48 },
    },
    {
      name: 'Roboto',
      locals: {
        400: ['Roboto', 'Roboto Regular', 'Roboto-Regular'],
        600: ['Roboto Bold', 'Roboto-Bold'],
      },
      average: { 400: 0.4448, 600: 0.4521 },
    },
  ],
};

const percent = (share: number) => `${(share * 100).toFixed(2)}%`;
const familyOf = (mode: Mode, name: string) => `Stand-in ${name}${mode === 'sized' ? ' sized' : ''}`;

const sizeAdjust = (font: StandIn, weight: Weight) => WEB.average[weight] / font.average[weight];

/** The browser scales the overrides by size-adjust too, so they are divided by it first. */
function overrides(font: StandIn, weight: Weight): string {
  const scale = sizeAdjust(font, weight);
  return `size-adjust:${percent(scale)};ascent-override:${percent(WEB.ascent / scale)};descent-override:${percent(WEB.descent / scale)};line-gap-override:0%;`;
}

/** Both cards take the same fonts from the device. Only With’s have the four descriptors. */
export const FONT_FACES = Object.values(STAND_INS)
  .flat()
  .flatMap((font) =>
    WEIGHTS.flatMap((weight) =>
      (['raw', 'sized'] as const).map(
        (mode) =>
          `@font-face{font-family:"${familyOf(mode, font.name)}";font-weight:${weight};src:${font.locals[weight]
            .map((local) => `local("${local}")`)
            .join(',')};${mode === 'sized' ? overrides(font, weight) : ''}}`,
      ),
    ),
  )
  .join('\n');

/** The font-family while the web font is on its way, and once it is here. */
export function stackOf(mode: Mode, kind: Kind, arrived: boolean): string {
  const standIns = STAND_INS[kind].map((font) => `"${familyOf(mode, font.name)}"`);
  return [...(arrived ? [`"${WEB_FONT}"`] : []), ...standIns, kind === 'serif' ? 'serif' : 'sans-serif'].join(', ');
}

/** Loads one family in both weights, and says whether the regular one is there. */
async function load(family: string): Promise<boolean> {
  const [regular] = await Promise.allSettled(WEIGHTS.map((weight) => document.fonts.load(`${weight} 15px "${family}"`)));
  return regular.status === 'fulfilled' && regular.value.length > 0;
}

export const loadWebFont = () => load(WEB_FONT);

/** The stand-in this device has, with its size, or null when it has none of the ones named. */
export async function findStandIn(mode: Mode, kind: Kind): Promise<string | null> {
  const fonts = STAND_INS[kind];
  const found = await Promise.all(fonts.map((font) => load(familyOf(mode, font.name))));
  const font = fonts.find((_, i) => found[i]);
  if (!font) return null;
  return `${font.name} at ${mode === 'sized' ? (sizeAdjust(font, 400) * 100).toFixed(1) : 100}%`;
}

/**
 * The lines a block of text is set in, as strings, from a hidden copy with one span for each
 * word. offsetTop is used and not a rectangle, as a card still being dealt is turned and scaled.
 */
export function linesOf(block: HTMLElement): string[] {
  const copy = block.cloneNode(false) as HTMLElement;
  copy.setAttribute('aria-hidden', 'true');
  copy.style.cssText = `position:absolute;visibility:hidden;width:${getComputedStyle(block).width}`;
  for (const word of (block.textContent ?? '').trim().split(/\s+/)) {
    const span = document.createElement('span');
    span.textContent = word;
    copy.append(span, ' ');
  }
  block.after(copy);
  const lines: string[] = [];
  let top = -Infinity;
  for (const span of copy.children) {
    const y = (span as HTMLElement).offsetTop;
    if (y > top + 4) {
      lines.push('');
      top = y;
    }
    lines[lines.length - 1] += `${span.textContent} `;
  }
  copy.remove();
  return lines;
}
