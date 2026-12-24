import type { Play } from '../../lib/hand';

/** Three quick presses, each a few px beside the icon it was meant for. */
export const play: Play = async (hand) => {
  for (const [icon, by] of [['Bookmark', [13, 9]], ['Star', [-14, 6]], ['Mute', [6, -14]]] as const) {
    await hand.move(`[aria-label="${icon}"]`, { by: [...by] });
    await hand.wait(150);
    await hand.press();
    await hand.release();
    await hand.wait(550);
  }
};