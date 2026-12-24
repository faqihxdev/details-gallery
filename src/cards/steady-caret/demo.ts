import type { Play } from '../../lib/hand';

/** A click just after the 5 in 12,500, Backspace, and a 7 in its place. */
export const play: Play = async (hand) => {
  await hand.caret('.field', 4, 4, [0.15, 0.85]);
  // Off the digits, which a finger would cover.
  await hand.move(undefined, { by: [90, 0] });
  await hand.wait(300);
  await hand.key('Backspace');
  await hand.wait(900);
  await hand.type('7');
  await hand.wait(600);
};
