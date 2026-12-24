import type { Play } from '../../lib/hand';

/** A password with no number in it, and straight to Save, held long enough to see what moves. */
export const play: Play = async (hand) => {
  await hand.click('.ssb-field');
  await hand.type('sunflower', 90);
  await hand.wait(300);
  await hand.move('.ssb-save');
  await hand.wait(200);
  await hand.press();
  await hand.wait(600);
  await hand.release();
  await hand.wait(1000);
};
