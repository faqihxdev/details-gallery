import type { Play } from '../../lib/hand';

/** A look along the filters to the last one in view, then a pull that brings in the rest. */
export const play: Play = async (hand) => {
  const row = hand.find('.se-row');
  const edge = row.getBoundingClientRect().right;
  const inView = [...row.querySelectorAll('.se-chip')].filter((chip) => chip.getBoundingClientRect().right <= edge + 1);
  if (!hand.touch) await hand.move(inView[0]);
  // On the near side of the chip, so the pointer leaves the edge of the row in plain view.
  await hand.move(inView.at(-1), { at: [0.05, 0.3], ms: 900 });
  await hand.wait(900);
  while (row.scrollWidth - row.clientWidth - row.scrollLeft > 1) {
    const by = row.clientWidth * 0.7;
    if (hand.touch) {
      await hand.move(row, { at: [0.88, 0.5] });
      await hand.scroll([by, 0], 700);
    } else {
      await hand.drag(row, [-by, 0], { at: [0.88, 0.5] });
    }
    await hand.wait(250);
  }
  await hand.wait(400);
};
