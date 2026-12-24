import type { Play } from '../../lib/hand';

/** A press on New, then a step aside to watch the thumb get there. */
export const play: Play = async (hand) => {
  await hand.click('.tr-new');
  await hand.move('.ui-hint', { at: [0.5, 0.9] });
  await hand.until(() => hand.find('.tr-new').ariaDisabled === 'false');
};
