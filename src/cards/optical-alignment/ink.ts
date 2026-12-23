/** Canvas pixels to one CSS pixel. */
const DETAIL = 8;

interface Drawing {
  /** How much of each canvas pixel is covered, 0 to 255, in every fourth place. */
  data: Uint8ClampedArray;
  width: number;
  /** The rows a small letter x fills, in canvas pixels. The whole height when there is no label. */
  band: [top: number, bottom: number];
  /** The size of the label's text, in canvas pixels. */
  em: number;
}

function drawIcon(ctx: CanvasRenderingContext2D, svg: SVGSVGElement, width: number) {
  const box = svg.viewBox.baseVal;
  ctx.scale(width / box.width, width / box.width);
  ctx.translate(-box.x, -box.y);
  for (const path of svg.querySelectorAll('path')) {
    const style = getComputedStyle(path);
    const shape = new Path2D(path.getAttribute('d') ?? '');
    if (style.fill !== 'none') ctx.fill(shape);
    if (style.stroke !== 'none') {
      ctx.lineWidth = parseFloat(style.strokeWidth);
      ctx.lineCap = style.strokeLinecap as CanvasLineCap;
      ctx.lineJoin = style.strokeLinejoin as CanvasLineJoin;
      ctx.stroke(shape);
    }
  }
}

/** Draws a button's icon and label, and nothing else of it, where the page has them. */
function draw(button: HTMLElement): Drawing | undefined {
  const frame = button.getBoundingClientRect();
  // A button that is held down is drawn smaller than it is.
  const scale = frame.width / button.offsetWidth;
  if (!scale) return;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((frame.width / scale) * DETAIL);
  canvas.height = Math.round((frame.height / scale) * DETAIL);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;
  const { width, height } = canvas;
  let band: Drawing['band'] = [0, height];
  let em = 0;

  const goTo = (rect: DOMRect) => {
    ctx.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
    ctx.translate((rect.left - frame.left) / scale, (rect.top - frame.top) / scale);
  };

  const icon = button.querySelector('svg');
  if (icon) {
    const rect = icon.getBoundingClientRect();
    goTo(rect);
    drawIcon(ctx, icon, rect.width / scale);
  }

  const label = button.querySelector('span');
  if (label) {
    const range = document.createRange();
    range.selectNodeContents(label);
    const rect = range.getBoundingClientRect();
    const style = getComputedStyle(label);
    const size = parseFloat(style.fontSize);
    const font = (px: number) => `${style.fontWeight} ${px}px ${style.fontFamily}`;
    // Chrome rounds a letter's height to a whole px, so it is measured large.
    ctx.font = font(size * 10);
    const small = ctx.measureText('x').actualBoundingBoxAscent / 10;
    ctx.font = font(size);
    const text = label.textContent;
    const baseline = ctx.measureText(text).fontBoundingBoxAscent;
    goTo(rect);
    // The page sets the letters a little closer than the canvas does.
    ctx.scale(rect.width / scale / ctx.measureText(text).width, 1);
    ctx.fillText(text, 0, baseline);
    const foot = (rect.top - frame.top) / scale + baseline;
    band = [Math.ceil((foot - small) * DETAIL), Math.floor(foot * DETAIL)];
    em = size * DETAIL;
  }

  return { data: ctx.getImageData(0, 0, width, height).data, width, band, em };
}

/** How far the centre of mass of a button's icon is from the middle of the button, in px. Less than 0 is to the left. */
export function offCentre(button: HTMLElement): number {
  const drawing = draw(button);
  if (!drawing) return 0;
  const { data, width } = drawing;
  let mass = 0;
  let moment = 0;
  for (let i = 3; i < data.length; i += 4) {
    if (!data[i]) continue;
    mass += data[i];
    moment += data[i] * (((i >> 2) % width) + 0.5);
  }
  return mass ? (moment / mass - width / 2) / DETAIL : 0;
}

/**
 * The mean of the gaps from an edge to the first thing drawn. A gap much longer than the shortest
 * is a row the icon or the last letter does not reach, where the first thing drawn is the next one along.
 */
function meanGap(gaps: number[], em: number): number {
  const shortest = Math.min(...gaps);
  const reached = gaps.filter((gap) => gap < shortest + em);
  return reached.reduce((sum, gap) => sum + gap, 0) / reached.length / DETAIL;
}

/**
 * The blank space at each end of a button with a label, in px, as the eye takes it in: from the
 * edge to the first thing drawn, averaged over the height of its small letters.
 */
export function endSpaces(button: HTMLElement): [start: number, end: number] {
  const drawing = draw(button);
  if (!drawing) return [0, 0];
  const { data, width, band, em } = drawing;
  const starts: number[] = [];
  const ends: number[] = [];
  for (let y = band[0]; y < band[1]; y++) {
    const inkAt = (x: number) => data[(y * width + x) * 4 + 3] > 127;
    let left = 0;
    while (left < width && !inkAt(left)) left++;
    if (left === width) continue;
    let right = 0;
    while (!inkAt(width - 1 - right)) right++;
    starts.push(left);
    ends.push(right);
  }
  return starts.length ? [meanGap(starts, em), meanGap(ends, em)] : [0, 0];
}
