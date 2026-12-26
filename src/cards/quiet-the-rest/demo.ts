import type { Play } from '../../lib/hand';

/** How far from the line the pointer keeps, in px. A hand that follows a line is beside it more than on it. */
const BESIDE = 7;

/** Picks the winners by name, then follows their line back to round 1, keeping just under it. */
export const play: Play = async (hand) => {
  // Round the chart by its heading, so that the pointer does not cross the lines on its way to the name.
  await hand.move('.qr-title', { at: [0, 0.5] });
  await hand.move('.qr-reading', { at: [1, 0.5] });
  await hand.click(hand.find('.qr-name', 'Foxes'), { at: [0.3, 0.5] });
  await hand.wait(280);
  const line = hand.root.querySelector<SVGPathElement>('.qr-line[data-team="Foxes"] path');
  const onScreen = line?.getScreenCTM();
  if (!line || !onScreen) throw new Error(`The ${hand.side} card has no line for Foxes`);
  const length = line.getTotalLength();
  const way = Array.from({ length: Math.ceil(length / 3) + 1 }, (_, i) => {
    const at = Math.max(0, length - i * 3);
    const here = line.getPointAtLength(at).matrixTransform(onScreen);
    const next = line.getPointAtLength(Math.max(0, at - 1)).matrixTransform(onScreen);
    const before = line.getPointAtLength(Math.min(length, at + 1)).matrixTransform(onScreen);
    const along = Math.hypot(next.x - before.x, next.y - before.y) || 1;
    // The side of the line that is under it where it runs level.
    return { x: here.x + ((next.y - before.y) / along) * BESIDE, y: here.y - ((next.x - before.x) / along) * BESIDE };
  });
  const chart = hand.find('.qr-chart');
  const box = chart.getBoundingClientRect();
  await hand.move(chart, { at: [0, 0], by: [way[0].x - box.left, way[0].y - box.top], ms: 280 });
  // A finger has to be on the screen to be followed, and a mouse has not.
  if (hand.touch) await hand.press();
  await hand.trace(way, 2100);
  if (hand.touch) await hand.release();
};
