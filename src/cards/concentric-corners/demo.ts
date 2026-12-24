import type { Play } from '../../lib/hand';

/** Widens the gap and puts it back, then points at the side and at the corner. */
export const play: Play = async (hand) => {
  const slider = document.querySelector<HTMLInputElement>('#cc-gap')!;
  // On a phone the Without card and the slider are too far apart to see both at once.
  if (hand.side === 'with' || slider.getBoundingClientRect().bottom <= innerHeight) {
    const start = slider.valueAsNumber;
    await hand.slide(slider, 20, 900);
    await hand.wait(500);
    await hand.slide(slider, start);
  }
  await hand.move('.at-side', { at: [0.5, 2.6] });
  await hand.wait(350);
  await hand.move('.at-corner', { at: [0.9, 2.7] });
  await hand.wait(600);
};
