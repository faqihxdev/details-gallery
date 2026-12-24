import type { Play } from '../../lib/hand';

/** Two pulls to the left: the second goes past the last photo. */
export const play: Play = async (hand) => {
  const width = hand.find('.se-stage').clientWidth;
  for (let pull = 0; pull < 2; pull += 1) {
    await hand.drag('.se-stage', [-width * 0.72, 0], { at: [0.88, 0.55], ms: 1100, hold: 450 });
    await hand.wait(600);
  }
};
