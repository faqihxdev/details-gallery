import type { Play } from '../../lib/hand';

/** Down the inbox to a message, a read, and back. */
export const play: Play = async (hand) => {
  for (let turn = 0; turn < 2; turn += 1) {
    await hand.move('.sm-list', { at: [0.45, hand.touch ? 0.9 : 0.6] });
    await hand.scroll(hand.touch ? 180 : 320);
  }
  await hand.wait(200);
  await hand.click('.sm-list', { at: [0.45, 0.6] });
  await hand.wait(900);
  await hand.click('.sm-back');
  await hand.wait(600);
};
