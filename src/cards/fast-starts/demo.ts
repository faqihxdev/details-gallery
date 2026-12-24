import type { Play } from '../../lib/hand';

/** Opens the cart, closes it, and opens it again. */
export const play: Play = async (hand) => {
  const cart = hand.find('.cart');
  for (let press = 0; press < 3; press += 1) {
    await hand.click('.bar button');
    await hand.until(() => cart.getAnimations().length === 0);
    await hand.wait(600);
  }
};
