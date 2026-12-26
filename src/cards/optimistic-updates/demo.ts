import type { Play } from '../../lib/hand';

/** One press of Like, and a look at the post until the server has answered. */
export const play: Play = async (hand) => {
  await hand.click('.like');
  await hand.until(() => hand.find('.post').dataset.answer === 'saved');
};
