/** Markup that several miniatures draw. What it looks like everywhere is in src/styles/minis.css. */

export const CURSOR = '<span class="cur"><svg viewBox="0 0 24 24"><path d="M4 2v16.6l4.3-4 2.9 6.4 3-1.3-2.9-6.3h6.1z"/></svg></span>';

/** An icon drawn as one line. The card's CSS gives it a size, a place, and a colour and weight of its own. */
export const icon = (d: string, cls = '', box = '0 0 24 24'): string =>
  `<svg class="ico${cls && ` ${cls}`}" viewBox="${box}"><path d="${d}"/></svg>`;

/** Typed characters or keys: round-cornered blocks in one path, `step` apart, in hundredths of an em. */
export function blocks(cls: string, width: number, step: number, [w, h, r]: readonly [number, number, number]): string {
  const block = `h${w - 2 * r}v${h - 2 * r}h-${w - 2 * r}z`;
  const row = Array.from({ length: Math.ceil(width / step) }, () => block).join(`m${step} 0`);
  return `<svg class="typ${cls && ` ${cls}`}" viewBox="0 0 ${width} ${h}"><path d="M${r} ${r}${row}" stroke-width="${2 * r}"/></svg>`;
}
