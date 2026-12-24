import type { Play } from '../../lib/hand';

/** Two short, quick flicks down. A sheet that closed is opened again from its pin for the second. */
export const play: Play = async (hand) => {
  const pin = hand.find('.fd-pin');
  for (let flick = 0; flick < 2; flick += 1) {
    if (pin.ariaExpanded === 'false') {
      await hand.click(pin);
      await hand.wait(700);
    }
    const sheet = hand.find('.fd-sheet');
    await hand.drag(sheet, [0, sheet.offsetHeight * 0.4], { at: [0.5, 0.2], ms: 75, flick: true });
    await hand.wait(1000);
  }
};
