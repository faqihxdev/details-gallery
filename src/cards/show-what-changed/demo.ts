import type { Play } from '../../lib/hand';

/** Gets Sam's edits, then reads down the numbers for what changed. */
export const play: Play = async (hand) => {
  const list = hand.find('.list');
  await hand.click('.get');
  await hand.until(() => list.getAttribute('aria-busy') !== 'true');
  // Between the names and the numbers, where a pointer or a finger covers neither.
  await hand.move('.row', { at: [0.42, 0.6] });
  await hand.move('.is-total', { at: [0.42, 0.6], ms: 2400 });
};
