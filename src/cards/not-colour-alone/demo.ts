import type { Play } from '../../lib/hand';

/** Someone who cannot tell red from green, asked to restart what is down: a guess on dots, a word to read on the other. */
export const play: Play = async (hand) => {
  const simulate = hand.root.closest('.pm-set')?.querySelector<HTMLInputElement>('.pm-tray-check input');
  if (simulate && !simulate.checked) {
    await hand.click(simulate);
    await hand.wait(500);
  }
  for (const service of ['Sign-in', 'Uploads']) {
    await hand.click(hand.find('.nca-name', service), { at: [0.6, 0.5] });
    await hand.wait(250);
  }
  await hand.click('.nca-foot button');
  await hand.wait(500);
};
