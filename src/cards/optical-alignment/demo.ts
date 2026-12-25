import type { Play } from '../../lib/hand';

/** Opens one row, sees what its icon does, and opens the other. */
export const play: Play = async (hand) => {
  await hand.click(hand.find('.row button', 'Download'), { at: [0.8, 0.6] });
  await hand.wait(900);
  await hand.click(hand.find('.row button', 'Vinyl'), { at: [0.8, 0.6] });
};
