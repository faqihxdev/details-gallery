import type { Play } from '../../lib/hand';

/** Two clicks from a hand that slides a few px between pressing and letting go. */
export const play: Play = async (hand) => {
  for (const tile of ['Photos', 'Music']) {
    await hand.drag(hand.find('.tile', tile), [5, 3], { ms: 260, hold: 200 });
    await hand.wait(700);
  }
};
