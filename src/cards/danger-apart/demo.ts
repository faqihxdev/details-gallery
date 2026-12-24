import type { Play } from '../../lib/hand';

/** Archive, twice in a hurry. The second press lands one button over. */
export const play: Play = async (hand) => {
  await hand.click(hand.find('.tool', 'Archive'));
  await hand.wait(900);
  await hand.click(hand.find('.tool', 'Archive'));
  await hand.wait(900);
};