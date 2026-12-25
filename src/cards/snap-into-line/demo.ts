import type { Play } from '../../lib/hand';
import { BOOKED, toPx } from './day';

/** How far under the line the hand lets go, in px: 7 minutes. */
const LOW = 11;

/** Drags the call up into the half hour after Stand-up, and lets go a little low. */
export const play: Play = async (hand) => {
  const call = hand.find('.is-mine');
  const lane = hand.find('.lane').getBoundingClientRect();
  const up = lane.top + toPx(BOOKED[0].end) + LOW - call.getBoundingClientRect().top;
  await hand.drag(call, [6, up], { ms: 1100, hold: 350 });
};
