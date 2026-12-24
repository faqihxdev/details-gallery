import type { Play } from '../../lib/hand';

/** Presses each control for long enough to feel it, then the last one twice more, quickly. */
export const play: Play = async (hand) => {
  for (const control of ['.heart', '.row:first-child', '.row:last-child', '.next']) {
    const at: [number, number] = control.startsWith('.row') ? [0.9, 0.5] : [0.5, 0.5];
    await hand.move(control, { at });
    await hand.wait(100);
    await hand.press();
    await hand.wait(220);
    await hand.release();
    await hand.wait(250);
  }
  for (let again = 0; again < 2; again += 1) {
    await hand.press();
    await hand.release();
    await hand.wait(200);
  }
  await hand.wait(400);
};
