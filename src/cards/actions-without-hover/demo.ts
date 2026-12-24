import type { Play } from '../../lib/hand';

/** By mouse, a look at a message's buttons, then Tab to Delete and Enter. By finger, a tap where Pin goes on two messages. */
export const play: Play = async (hand) => {
  if (hand.touch) {
    await hand.click('.ah-row:nth-child(1) .ah-act');
    await hand.wait(900);
    await hand.click('.ah-row:nth-child(2) .ah-act');
    return;
  }
  await hand.move('.ah-row', { at: [0.6, 0.5] });
  await hand.wait(600);
  await hand.move('.ui-hint', { at: [0.5, 0.9] });
  await hand.wait(300);
  for (let stop = 0; stop < 3; stop += 1) await hand.key('Tab');
  await hand.wait(700);
  await hand.key('Enter');
};
