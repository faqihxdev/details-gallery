import type { Play } from '../../lib/hand';

/** Play is under the glass from the start. This looks at the count, and then at Save. */
export const play: Play = async (hand) => {
  await hand.click('.bag');
  await hand.wait(1100);
  await hand.click('.save');
};
