import type { Play } from '../../lib/hand';

/** Two refreshes in a row, each looked at once it is in. */
export const play: Play = async (hand) => {
  for (let i = 0; i < 2; i += 1) {
    await hand.click('.ds-refresh');
    await hand.until(() => !hand.root.querySelector('.ds-refresh[aria-disabled="true"]'));
    await hand.wait(600);
  }
};
