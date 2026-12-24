import type { Play } from '../../lib/hand';

/** A few seconds on the clock with the pointer resting on the button, then Stop. */
export const play: Play = async (hand) => {
  await hand.click('.go');
  await hand.wait(3600);
  await hand.click('.go');
  await hand.wait(300);
};
