import type { Play } from '../../lib/hand';

/** Two pages, one after the other, with the short rest on the link that comes before a click. */
export const play: Play = async (hand) => {
  for (const page of ['events', 'tides']) {
    await hand.move(`[data-id="${page}"]`, { at: [0.75, 0.5] });
    await hand.wait(200);
    await hand.press();
    await hand.release();
    await hand.until(() => hand.root.querySelector('.page[aria-busy="false"]'));
    await hand.wait(700);
  }
};
