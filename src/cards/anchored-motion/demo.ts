import type { Play } from '../../lib/hand';

/** Opens the menu in one corner, then the one in the opposite corner, and leaves it open. */
export const play: Play = async (hand) => {
  for (const trigger of ['.trigger[id*="-file-"]', '.trigger[id*="-share-"]']) {
    await hand.click(trigger);
    await hand.until(() => hand.find('.stage').getAnimations({ subtree: true }).length === 0);
    await hand.wait(600);
  }
};
