import type { Play } from '../../lib/hand';

/** An order opened, read, and closed again. */
export const play: Play = async (hand) => {
  await hand.until(() => hand.root.querySelector('.row'));
  await hand.click('.row');
  await hand.wait(900);
  await hand.click('.back');
  await hand.until(() => hand.root.querySelector('.state:not(.is-out)'));
  await hand.wait(600);
};
