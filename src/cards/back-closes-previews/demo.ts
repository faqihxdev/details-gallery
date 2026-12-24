import type { Play } from '../../lib/hand';

/** A photo from the album, a look at it, and Back. */
export const play: Play = async (hand) => {
  await hand.click('li:nth-child(2) .bcp-tile');
  await hand.wait(1000);
  await hand.click('.bcp-back');
  await hand.wait(600);
};
