import type { Play } from '../../lib/hand';

/** Opens the panel, and changes their mind while it is still on its way. */
export const play: Play = async (hand) => {
  const rail = hand.find('.rail');
  const shutter = hand.find('.shutter');
  const share = () => {
    const [track, panel] = [rail, shutter].map((el) => el.getBoundingClientRect());
    return (panel.left - track.left) / (track.width - panel.width);
  };
  await hand.click('.toggle');
  await hand.until(() => share() > 0.15);
  await hand.press();
  await hand.release();
  await hand.until(() => share() < 0.01 || share() > 0.99);
  await hand.wait(600);
};
