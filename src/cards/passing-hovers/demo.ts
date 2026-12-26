import type { Play } from '../../lib/hand';

/** A rest on the first link to read its preview, then straight down to Save, across the last link. */
export const play: Play = async (hand) => {
  // In along the nearer margin, where the pointer crosses no link before the demo begins.
  const box = hand.root.getBoundingClientRect();
  await hand.move('.by', { at: [hand.spot.x > box.left + box.width / 2 ? 0.96 : 0.04, 0.5] });
  await hand.move('.link', { ms: 420 });
  await hand.until(() => hand.root.querySelector('.preview'));
  await hand.wait(900);

  const from = hand.spot;
  const link = hand.find('.line:last-child .link').getBoundingClientRect();
  const save = hand.find('.save').getBoundingClientRect();
  const lean = (link.left + link.width / 2 - from.x) / (link.top + link.height / 2 - from.y);
  const x = from.x + lean * (save.top + save.height / 2 - from.y);
  await hand.move('.save', { at: [Math.min(0.85, Math.max(0.15, (x - save.left) / save.width)), 0.5], ms: 480 });
  await hand.wait(260);
  await hand.press();
  await hand.release();
};
