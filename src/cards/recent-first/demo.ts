import type { Hand, Play } from '../../lib/hand';
import { DEMO_PERSON } from './people';

/** Opens a task's list, scrolls until the person is in view, as someone looking for them does, and picks them. */
async function assign(hand: Hand, task: number) {
  await hand.click(`.rf-task:nth-child(${task}) .rf-assign`, { ms: task === 1 ? undefined : 420 });
  await hand.until(() => hand.root.querySelector('.rf-list'));
  await hand.wait(250);
  const list = hand.find('.rf-list');
  const row = hand.find('.rf-option', DEMO_PERSON);
  const below = () => row.getBoundingClientRect().bottom > list.getBoundingClientRect().bottom - 8;
  while (below()) {
    await hand.move(list, { at: [0.5, hand.touch ? 0.9 : 0.6], ms: 240 });
    await hand.scroll(list.clientHeight * 0.8, 440);
  }
  await hand.click(row, { at: [0.45, 0.5], ms: 380 });
  await hand.until(() => !hand.root.querySelector('.rf-list'));
}

/** Gives the first two tasks to the same person. */
export const play: Play = async (hand) => {
  await assign(hand, 1);
  await hand.wait(350);
  await assign(hand, 2);
};
