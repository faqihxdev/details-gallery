import type { Play } from '../../lib/hand';

/** Today is loaded again, and Join is pressed as soon as it is there. */
export const play: Play = async (hand) => {
  await hand.click('.reload');
  await hand.move('.join-slot');
  await hand.until(() => hand.root.querySelector('.join'), 9000);
  await hand.wait(250);
  await hand.press();
  await hand.release();
  await hand.until(() => !hand.root.querySelector('[aria-busy="true"]'), 9000);
};
