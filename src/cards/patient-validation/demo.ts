import type { Play } from '../../lib/hand';

/** One email address, typed from start to end without a mistake, then Enter. */
export const play: Play = async (hand) => {
  await hand.click('.field', { at: [0.75, 0.5] });
  await hand.wait(300);
  await hand.type('ada@example.com', 170);
  await hand.wait(400);
  await hand.key('Enter');
  await hand.wait(600);
};
