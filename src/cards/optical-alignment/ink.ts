/** Canvas pixels to one CSS pixel. */
const DETAIL = 8;

/** The size a letter's height is read at, in px. Small ones are rounded to a whole px, and ones over 256 px come out too tall. */
const LARGE = 200;

function canvasFor(width: number, height: number): CanvasRenderingContext2D | null {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  return canvas.getContext('2d', { willReadFrequently: true });
}

/** Where a word stands in the part that holds it, in px. */
export interface Fit {
  /** How far the middle of its capitals is from the part's middle. Less than 0 is above it. */
  off: number;
  /** The space from the part's top to the capitals, and from the baseline to its bottom. */
  above: number;
  below: number;
  /** How far the middle of its first letter is from the part's middle, sideways. */
  across: number;
  /** How tall the part is. */
  height: number;
}

export function textIn(part: HTMLElement, text: HTMLElement): Fit {
  const box = part.getBoundingClientRect();
  const range = document.createRange();
  const letters = text.firstChild;
  const ctx = canvasFor(1, 1);
  if (!ctx || !letters) return { off: 0, above: 0, below: 0, across: 0, height: box.height };
  range.setStart(letters, 0);
  range.setEnd(letters, 1);
  const letter = range.getBoundingClientRect();
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(text);
  const size = parseFloat(fontSize);
  ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
  // A browser counts the font's ascent in whole px.
  const baseline = letter.top + Math.round(ctx.measureText('H').fontBoundingBoxAscent);
  ctx.font = `${fontWeight} ${LARGE}px ${fontFamily}`;
  const above = baseline - (ctx.measureText('H').actualBoundingBoxAscent * size) / LARGE - box.top;
  const below = box.bottom - baseline;
  return {
    off: (above - below) / 2,
    above,
    below,
    across: letter.left + letter.width / 2 - box.left - box.width / 2,
    height: box.height,
  };
}

/** How far the centre of mass of a filled icon is from the middle of its button, in px. Less than 0 is to the left. */
export function offCentre(button: HTMLElement): number {
  const svg = button.querySelector('svg');
  const path = svg?.querySelector('path');
  // A button that is held down is drawn smaller than it is, and offsetWidth is not.
  const width = button.offsetWidth;
  const ctx = canvasFor(width * DETAIL, width * DETAIL);
  if (!svg || !path || !ctx || !width) return 0;
  const box = svg.viewBox.baseVal;
  const size = svg.clientWidth;
  const inset = (width - size) / 2;
  ctx.scale(DETAIL, DETAIL);
  ctx.translate(inset, inset);
  ctx.scale(size / box.width, size / box.width);
  ctx.translate(-box.x, -box.y);
  ctx.fill(new Path2D(path.getAttribute('d') ?? ''));
  const { data } = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  let mass = 0;
  let moment = 0;
  for (let i = 3; i < data.length; i += 4) {
    mass += data[i];
    moment += data[i] * (((i >> 2) % ctx.canvas.width) + 0.5);
  }
  return mass ? moment / mass / DETAIL - width / 2 : 0;
}
