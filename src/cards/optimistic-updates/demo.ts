import type { Play } from '../../lib/hand';

/** One press of Like, and a look at the post until the server has answered. */
export const play: Play = async (hand) => {
  const hint = hand.find('.ui-hint');
  const before = hint.textContent;
  await hand.click('.like');
  await hand.until(() => hint.textContent !== before);
  await hand.wait(600);
};
