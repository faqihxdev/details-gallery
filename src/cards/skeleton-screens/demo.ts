import type { Play } from '../../lib/hand';

/** A refresh, then another: the hand goes to where Refresh is, and presses as the post lands. */
export const play: Play = async (hand) => {
  const loaded = () => hand.root.querySelector('[aria-busy="false"]');
  await hand.until(loaded);
  await hand.click('.load-flow .load-foot button');
  await hand.wait(250);
  await hand.move('.load-flow .load-foot button');
  await hand.until(loaded);
  await hand.wait(120);
  await hand.press();
  await hand.release();
  await hand.until(loaded);
  await hand.wait(500);
};
