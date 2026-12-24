import type { Play } from '../../lib/hand';

/** 132 characters, so a hard limit cuts it mid-word. */
const BIO =
  'Map maker in Leeds. I draw walking routes, teach lettering on Tuesday nights, and reply to every email that starts with a kind word.';

/** A bio written somewhere else, pasted into the field. */
export const play: Play = async (hand) => {
  await hand.click('.sl-field', { at: [0.75, 0.85] });
  await hand.wait(400);
  await hand.paste(BIO);
  await hand.wait(1400);
};
