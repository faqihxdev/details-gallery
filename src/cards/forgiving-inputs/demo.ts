import type { Play } from '../../lib/hand';

/** A phone number typed the way it was written down, then Save. */
export const play: Play = async (hand) => {
  await hand.click('.field');
  await hand.wait(300);
  await hand.type('+65 9123 4567', 130);
  await hand.wait(700);
  await hand.click('.save');
  await hand.wait(700);
};
