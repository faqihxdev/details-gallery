import type { Play } from '../../lib/hand';

/** Two ticks in a hurry, the second where the next row was when the hand set off, then away from the list. */
export const play: Play = async (hand) => {
  const [, first, second] = hand.root.querySelectorAll('.box');
  const down = second.getBoundingClientRect().top - first.getBoundingClientRect().top;
  await hand.click(first);
  await hand.move(undefined, { by: [0, down], ms: 260 });
  await hand.press();
  await hand.release();
  await hand.wait(900);
  await hand.move('.ui-stats', { at: [0.8, 0.5] });
  await hand.until(() => !hand.root.querySelector('.box:checked'));
  await hand.wait(600);
};
