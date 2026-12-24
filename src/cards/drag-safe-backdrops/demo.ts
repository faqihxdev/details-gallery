import type { Play } from '../../lib/hand';

/** A drag along the code to select it, which runs past its end and lets go on the shade. */
export const play: Play = async (hand) => {
  const code = hand.find('.dsb-code').getBoundingClientRect();
  const shade = hand.find('.dsb-scrim').getBoundingClientRect();
  await hand.drag('.dsb-code', [shade.right - code.left - 14, 4], { at: [0, 0.1], ms: 1300, hold: 500 });
  await hand.wait(700);
};