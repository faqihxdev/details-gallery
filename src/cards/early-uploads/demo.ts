import type { Play } from '../../lib/hand';

const CAPTION = 'First swim of the year. Cold, but worth it.';

/** A video, a caption for it, then Post, and another try at the upload as soon as one has failed. */
export const play: Play = async (hand) => {
  const seen = (selector: string) => hand.root.querySelector(selector);
  const retry = async () => {
    if (!seen('.retry')) return;
    await hand.wait(400);
    await hand.click('.retry');
  };

  await hand.click('.add');
  await hand.wait(150);
  for (const word of CAPTION.split(/(?<= )/)) {
    await retry();
    await hand.type(word, 46);
  }
  await hand.wait(250);
  await retry();
  await hand.click('.post');
  while (!seen('.shown')) {
    await hand.until(() => seen('.shown, .retry'), 20_000);
    await retry();
  }
  await hand.wait(400);
};
