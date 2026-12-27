import type { Play } from '../../lib/hand';

export const REPLY = 'Running late, start without me';

/** Half a reply, a look at another thread, and back. */
export const play: Play = async (hand) => {
  await hand.click('.kd-field');
  await hand.type(REPLY, 45);
  await hand.wait(400);
  await hand.click(hand.find('.kd-tab', 'Team'));
  await hand.wait(700);
  await hand.click(hand.find('.kd-tab', 'Maya'));
};
