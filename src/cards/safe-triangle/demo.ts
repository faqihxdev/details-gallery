import type { Play } from '../../lib/hand';

/** From Fruit straight to Passionfruit, the way a person goes, which crosses the other groups. */
export const play: Play = async (hand) => {
  await hand.move('.menu-item', { at: [0.42, 0.5] });
  await hand.wait(500);
  await hand.move('.submenu li:last-child', { at: [0.42, 0.5], ms: 900 });
  await hand.wait(150);
  await hand.press();
  await hand.release();
};
