import type { Play } from '../../lib/hand';

/** Two things into the basket, one soon after the other. */
export const play: Play = async (hand) => {
  await hand.click('.row:nth-child(1) .add');
  await hand.wait(900);
  await hand.click('.row:nth-child(3) .add');
  await hand.wait(700);
};
