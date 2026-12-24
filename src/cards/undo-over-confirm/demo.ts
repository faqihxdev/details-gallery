import type { Play } from '../../lib/hand';

/** The wrong note deleted. Without asks first and it is gone, With takes it back. */
export const play: Play = async (hand) => {
  await hand.click('.note:nth-child(3) .note-delete');
  await hand.wait(800);
  await hand.click(hand.side === 'without' ? '.ui-btn-danger' : '.toast-undo');
};
