import type { Play } from '../../lib/hand';
import { FILES, GOAL } from './files';

/** Reads down the three leases, then attaches the one that says it is signed, or the first when they all read the same. */
export const play: Play = async (hand) => {
  const leases = FILES.filter((file) => file.isLease);
  for (const { name } of leases) {
    await hand.move(hand.find('.row', name), { at: [0.3, 0.5], ms: 450 });
    await hand.wait(300);
  }
  const pick = hand.side === 'with' ? GOAL : leases[0];
  await hand.click(hand.find(`.attach[aria-label="Attach ${pick.name}"]`));
  await hand.wait(600);
};
