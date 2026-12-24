import type { Play } from '../../lib/hand';

/** Play, pause, which brings the triangle back, and then Add to library. */
export const play: Play = async (hand) => {
  await hand.click('.play', { at: [0.5, 0.86] });
  await hand.wait(1100);
  await hand.click('.play', { at: [0.5, 0.86] });
  await hand.wait(700);
  await hand.click('.add', { at: [0.5, 0.8] });
  await hand.wait(500);
};