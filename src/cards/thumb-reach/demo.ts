import type { Play } from '../../lib/hand';

/** Two new notes in a row, pressed by the thumb each phone draws. */
export const play: Play = async (hand) => {
  for (let note = 0; note < 2; note += 1) {
    await hand.click('.tr-new', { ms: 0 });
    await hand.until(() => hand.find('.tr-new').ariaDisabled === 'false');
  }
};
