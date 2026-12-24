import type { Play } from '../../lib/hand';

/** Opens the menu in one corner, then the one in the opposite corner, and picks from it. */
export const play: Play = async (hand) => {
  const settled = () => hand.until(() => hand.find('.stage').getAnimations({ subtree: true }).length === 0);
  for (const trigger of ['.trigger[id*="-file-"]', '.trigger[id*="-share-"]']) {
    await hand.click(trigger);
    await settled();
    await hand.wait(700);
  }
  await hand.click(hand.find('.item', 'Email'));
  await settled();
  await hand.wait(500);
};
