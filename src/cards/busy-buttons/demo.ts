import type { Play } from '../../lib/hand';

/** Place order, then again, as people do when nothing seems to happen. */
export const play: Play = async (hand) => {
  await hand.click('.place');
  await hand.wait(450);
  await hand.press();
  await hand.release();
  await hand.until(() => hand.root.querySelector('.order:not(.is-empty)') && hand.root.querySelector('.ui-hint:is(.is-hit, .is-miss)'));
  await hand.wait(600);
};
