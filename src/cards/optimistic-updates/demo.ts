import type { Play } from '../../lib/hand';

/** One press of Like, and a look at the post until the server has answered. */
export const play: Play = async (hand) => {
  await hand.move('.like');
  await hand.wait(350);
  await hand.press();
  await hand.release();
  await hand.until(() => hand.find('.post').dataset.answer === 'saved');
};
