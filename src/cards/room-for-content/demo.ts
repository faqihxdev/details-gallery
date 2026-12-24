import type { Play } from '../../lib/hand';
import { TARGET } from './payments';

/** Swipes until the payment is in view, then a tap on it. */
export const play: Play = async (hand) => {
  const list = hand.find('.rc-scroll');
  const row = hand.find('.rc-pay', TARGET);
  const below = () => row.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom;
  while (below() > 0) {
    await hand.move(list, { at: [0.6, 0.85], ms: 320 });
    await hand.scroll(Math.min(list.clientHeight * 0.7, below() + 24), 460);
    await hand.wait(160);
  }
  await hand.wait(250);
  await hand.click(row);
};
