/** What a card is printed from, for the page (textures.ts) and for the share images. */
import type { Box, Job } from './plates';

/** The parts of a deck card's drawing. The sizes are those of the card in deck.css. */
export function deckBox(w: number, h: number, skill: boolean): Box {
  const em = w / 20;
  const name = { x: w / 2, y: 24.3 * em };
  return {
    w,
    h,
    edge: 0.27 * em,
    corner: 1.25 * em,
    cx: name.x,
    cy: name.y,
    s: em / 11.4,
    quiet: [{ ...name, a: 8.8 * em, b: 1.5 * em }],
    hidden: skill ? undefined : [1.5 * em, 1.5 * em, 17 * em, 19.4 * em],
  };
}

/** Puts a drawn picture on the cards it is for. */
export function printRule(cards: string, job: Job, url: string): string {
  switch (job.part) {
    case 'grain':
      return `${cards}{background-image:url(${url})}`;
    case 'print':
      return `${cards}::before,${cards} .pm-foil-tex::before{background-image:url(${url})}`;
    case 'holes':
      // The lights have no box until there is a surface to shine through.
      return (
        `${cards} .pm-foil-tex{-webkit-mask-image:url(${url});mask-image:url(${url})}` +
        `${cards} .pm-foil-base::before{content:"";--hub-x:${job.box.cx}px;--hub-y:${job.box.cy}px}`
      );
    case 'wedges':
      return `${cards} .pm-foil-base + .pm-foil-base::before{background-image:url(${url})}`;
  }
}
