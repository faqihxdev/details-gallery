import type { Play } from '../../lib/hand';

/** Opens a picture from the foot of the album, looks at it, and goes back. */
export const play: Play = async (hand) => {
  await hand.click('li:nth-child(6) .tile');
  await hand.until(() => Number(hand.find('.page').style.opacity) === 1);
  await hand.wait(900);
  await hand.click('.bar-back');
  await hand.until(() => !hand.root.querySelector('.page'));
  await hand.wait(600);
};
