/** Canvas pixels to one CSS pixel. */
const DETAIL = 8;

const middle = (box: DOMRect) => box.top + box.height / 2;

function canvasFor(width: number, height: number): CanvasRenderingContext2D | null {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  return canvas.getContext('2d', { willReadFrequently: true });
}

/** Where the first line of an element's text stands in the window: its baseline, and the middle of its capitals. */
function firstLine(el: HTMLElement): { baseline: number; middle: number } | undefined {
  const range = document.createRange();
  range.selectNodeContents(el);
  const line = range.getClientRects()[0];
  const ctx = canvasFor(1, 1);
  if (!line || !ctx) return;
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(el);
  const size = parseFloat(fontSize);
  ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
  const baseline = line.top + ctx.measureText('H').fontBoundingBoxAscent;
  // Chrome rounds a letter's height to a whole px, so it is measured large.
  ctx.font = `${fontWeight} ${size * 10}px ${fontFamily}`;
  return { baseline, middle: baseline - ctx.measureText('H').actualBoundingBoxAscent / 20 };
}

/** How far an icon's middle is from the middle of the text's first line, in px. More than 0 is below it. */
export function offLine(icon: Element, text: HTMLElement): number {
  const line = firstLine(text);
  return line ? middle(icon.getBoundingClientRect()) - line.middle : 0;
}

/** How far the second text's baseline is from the first one's, in px. Less than 0 is above it. */
export function offBaseline(first: HTMLElement, second: HTMLElement): number {
  const [a, b] = [firstLine(first), firstLine(second)];
  return a && b ? b.baseline - a.baseline : 0;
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
