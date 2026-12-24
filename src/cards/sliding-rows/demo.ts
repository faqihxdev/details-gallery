import type { Play } from '../../lib/hand';

/** An eye on your own row, then the week and the month. */
export const play: Play = async (hand) => {
  const row = hand.find('.is-me');
  await hand.move(row, { at: [0.45, 0.5] });
  await hand.wait(500);
  for (const period of ['Week', 'Month']) {
    await hand.click(hand.find('.periods button', period));
    await hand.until(() => row.getAnimations().length === 0);
    await hand.wait(700);
  }
};
