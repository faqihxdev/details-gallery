import type { Play } from '../../lib/hand';

/** Through the months to the last one, a pause, and on. */
export const play: Play = async (hand) => {
  const list = hand.find('.list');
  const hidden = list.scrollHeight - list.clientHeight;
  // A finger has less room than a wheel, so it takes a few swipes.
  const turns = hand.touch ? 3 : 1;
  const scroll = async (by: number, times: number) => {
    for (let turn = 0; turn < times; turn += 1) {
      await hand.move(list, { at: [0.55, hand.touch ? 0.85 : 0.5] });
      await hand.scroll(Math.ceil(by / times), 900 / times);
    }
  };
  await scroll(hidden, turns);
  await hand.wait(600);
  await scroll(280, turns - 1 || 1);
  await hand.wait(500);
};
