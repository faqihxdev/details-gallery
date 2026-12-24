import type { Play } from '../../lib/hand';
import { TOOLS, WARMUP_MS } from './tools';

/** A rest on the first tool until its label shows, then along the row. */
export const play: Play = async (hand) => {
  for (const i of TOOLS.keys()) {
    await hand.move(`.tool-slot:nth-child(${i + 1})`, i === 0 ? {} : { ms: 180 });
    await hand.wait(i === 0 ? WARMUP_MS + 450 : 330);
  }
};
