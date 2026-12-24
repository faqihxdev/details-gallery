import type { Play } from '../../lib/hand';

/** Only the easy walks, then a reload. */
export const play: Play = async (hand) => {
  await hand.click(hand.find('.levels button', 'Easy'));
  await hand.wait(1000);
  await hand.click('.reload');
  await hand.wait(700);
};
