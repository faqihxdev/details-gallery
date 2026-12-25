import type { Play } from '../../lib/hand';

/** Rolls the ball up the side of the gap, round the corner and along the top. */
export const play: Play = async (hand) => {
  const ball = hand.find('.ball');
  const lens = hand.find('.zoomed').getBoundingClientRect();
  // By its lower edge, so that the ball is still in view under the pointer.
  await hand.move(ball, { at: [0.6, 0.85] });
  await hand.press();
  const held = ball.getBoundingClientRect();
  const from = hand.spot;
  const to = (x: number, y: number, ms: number) => {
    const { x: atX, y: atY } = hand.spot;
    return hand.move(undefined, { by: [from.x + x - held.left - atX, from.y + y - held.top - atY], ms });
  };
  await to(held.left, lens.top + held.height * 0.6, 700);
  await to(lens.left + held.width * 0.6, lens.top, 700);
  await to(lens.right - held.width * 1.4, lens.top, 900);
  await hand.release();
  await hand.wait(700);
};
