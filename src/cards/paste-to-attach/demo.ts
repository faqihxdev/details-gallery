import type { Play } from '../../lib/hand';
import { drawnScreenshot } from './pictures';

/** A click in the message and a screenshot pasted there. */
export const play: Play = async (hand) => {
  const screenshot = await drawnScreenshot();
  await hand.click('.pta-text');
  await hand.wait(400);
  await hand.paste(screenshot);
  await hand.until(() => hand.root.querySelector('.ui-hint:is(.is-hit, .is-miss)'));
  await hand.wait(700);
};
