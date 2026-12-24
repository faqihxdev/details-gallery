import type { Play } from '../../lib/hand';

/** Sorts the lessons, then runs down from the first one to Lesson 2. */
export const play: Play = async (hand) => {
  await hand.click(hand.find('button', 'Sort A to Z'));
  await hand.wait(800);
  await hand.move(hand.find('.row', 'Lesson 1:'), { at: [0.6, 0.5] });
  await hand.wait(300);
  await hand.move(hand.find('.row', 'Lesson 2:'), { at: [0.6, 0.5], ms: 900 });
  await hand.wait(600);
};
