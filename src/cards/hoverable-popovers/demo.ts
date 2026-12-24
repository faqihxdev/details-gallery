import type { Play } from '../../lib/hand';

/** A rest on the name until its card opens, then down to Follow. */
export const play: Play = async (hand) => {
  await hand.move('.name');
  await hand.until(() => hand.root.querySelector('.follow'));
  await hand.wait(700);
  await hand.click('.follow', { ms: 600 });
  await hand.wait(500);
};