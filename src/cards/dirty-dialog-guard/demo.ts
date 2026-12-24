import type { Play } from '../../lib/hand';

/** Half a comment, then a stray click just outside the dialog. */
export const play: Play = async (hand) => {
  await hand.click('.ddg-add');
  await hand.until(() => document.activeElement === hand.find('.ddg-field'));
  await hand.wait(400);
  await hand.type('Can we keep the old one too', 55);
  await hand.wait(500);
  await hand.click('.ddg-shade', { at: [0.7, 0.05] });
};
