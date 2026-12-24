import type { Play } from '../../lib/hand';

/** How far below the drop zone the receipt lands, in px. */
const NEAR_MISS_PX = 18;

/** A receipt, dragged in from outside the card and let go just under the dashed box. */
export const play: Play = async (hand) => {
  await hand.move('.sfd-stage', { at: [0.6, 0], by: [0, -76] });
  await hand.carry(new File([new Uint8Array(86_400)], 'receipt.pdf', { type: 'application/pdf' }));
  await hand.move('.sfd-zone', { at: [0.42, 1], by: [0, NEAR_MISS_PX], ms: 1500 });
  await hand.wait(600);
  await hand.drop();
  await hand.wait(600);
};
