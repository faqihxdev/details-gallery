import type { Play } from '../../lib/hand';

/** A comment, then Post. Where the keyboard covers Post, it has to be put away first. */
export const play: Play = async (hand) => {
  await hand.click('.ks-field');
  await hand.wait(600);
  await hand.type('see you at the tram stop', 55);
  await hand.wait(400);
  if (hand.side === 'without') {
    await hand.click('[data-key="hide"]');
    await hand.wait(500);
  }
  await hand.click('.ks-post');
};
