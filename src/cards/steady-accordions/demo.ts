import type { Play } from '../../lib/hand';
import { ASKED, QUESTIONS } from './questions';

/** The end of the first answer, then a question under it. */
export const play: Play = async (hand) => {
  await hand.move('.view', { at: [0.4, 0.14] });
  await hand.wait(500);
  await hand.click(hand.find('summary', QUESTIONS[ASKED].title));
  await hand.until(() => hand.root.querySelector('.ui-hint:is(.is-hit, .is-miss)'));
  await hand.wait(700);
};
