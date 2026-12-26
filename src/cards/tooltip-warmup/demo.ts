import type { Play } from '../../lib/hand';
import { TOOLS, WARMUP_MS } from './tools';

/** A rest on the first tool until its label shows, then along the bar in one sweep, and off it. */
export const play: Play = async (hand) => {
  for (const i of TOOLS.keys()) {
    await hand.move(`.tool-slot:nth-child(${i + 1})`, i === 0 ? {} : { ms: 130 });
    await hand.wait(i === 0 ? WARMUP_MS + 500 : 160);
  }
  await hand.move('.note-title', { ms: 420 });
};
