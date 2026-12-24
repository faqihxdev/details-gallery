import type { Play } from '../../lib/hand';

/** An email address, no tick in the box, and a press on Join the list. */
export const play: Play = async (hand) => {
  await hand.click('.input', { at: [0.75, 0.5] });
  await hand.type('ada@example.com', 60);
  await hand.wait(400);
  await hand.click('.gate');
  await hand.wait(1200);
};
