import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Sliding rows',
  category: 'Motion',
  group: 'Motion',
  colour: '#1d9c2a',
  cardSummary: 'When a list changes order, each row slides to its new place, so you can follow the one you were watching.',
  description:
    'Sort a list and every row can end up somewhere else. Swapped in one frame, the new order is right but the way there is lost: you have to read the names again to find the row you were on, and nothing says what it passed. When each row slides from its old place to its new one, the eye keeps hold of it. The rows here take 320 ms, all at once and however far they go, and 250 ms when you sort again within 2 s, since you have just seen how it works. A row that leaves the list fades out where it was, and a new one fades in where it belongs. The new order is real from the first moment, so nobody waits for the motion, and a second press halfway sends the rows on from wherever they are. In a study by Jeffrey Heer and George Robertson (2007), people followed two bars through a sort with less error when the bars moved than when they jumped. Their animations took 1.25 s. A list that is sorted many times a day cannot ask for that, so this one is about as quick as the eye can still follow, which is a judgement. They also found that starting items one after another may help a little. In a long list it keeps people waiting, so move every row together, and only the rows on screen. A second study, by Pierre Dragicevic and others (2011), found moves that start and end slowly the easiest to follow overall. Some teams ease out only, for a quicker answer; the curve here does a little of both. Svelte’s animate:flip, Vue’s TransitionGroup and the layout prop in Motion for React do the measuring for you. The same idea holds for anything that is still there after a change: cards in a grid when a filter is set, tasks moved between columns, tabs, bars in a chart. It answers something the person did. A list that sorts itself while someone is aiming at a row should hold still, however smooth the slide: keep the order until they move away, or offer a button for the new one.',
  seoDescription:
    'Sort a step challenge by day, week or month and follow your own row. In one card the rows swap at once; in the other each slides from its old place to its new one.',
  keywords: [
    'list reorder animation',
    'FLIP animation',
    'object constancy',
    'animate sorted list',
    'animated transitions',
    'leaderboard animation',
    'UI micro-interactions',
  ],
  doRule:
    'When a sort, filter or new data reorders a list, key rows by id and move each from its old place to its new one with transform (FLIP), about 300 ms, ease-in-out, all together, and a little quicker when sorts follow each other. Fade rows that enter or leave. If pressed again midway, start from where the rows are on screen.',
  dontRule:
    'Swap in the new order in one frame, key rows by index, or stagger a long list. Don’t let a list reorder itself under someone’s pointer: hold the order until they leave, or offer a button.',
  principles: [
    {
      slug: 'object-constancy',
      how: 'Rows of one shape give the eye little to hold on to except where each one is, and the slide never lets go of that.',
    },
  ],
  a11y: {
    keyboard: [
      'Today, Week and Month are buttons in each list, and focus stays on the one pressed. They work while the rows are still moving.',
      'Sort both sorts the two lists the same way at once. Speed is a native range input: arrow keys step between 0.25× and 1×, and Home and End jump to the limits.',
    ],
    pointerAndTouch: [
      'The sort buttons are 40 px tall, with their press area stretched to 44 px. They sit outside the list, so nothing moves under the pointer that pressed them.',
      'The rows here are not controls. Where they are, a press during the slide should act on the row that was under the pointer.',
    ],
    screenReader: [
      'Each list is an ordered list in its final order from the moment of the press, so nothing depends on the motion. Rows off the board are hidden.',
      'Both cards announce the same result politely, such as “Sorted by this week. You are 2nd, up from 6th.” Sort both reads the two results out together, each with the name of its card. The place numbers and the path are decorative and hidden.',
      'Your row says You and has an outline, so it does not rest on colour alone.',
    ],
    motion:
      'Under prefers-reduced-motion nothing slides or fades, and turning it on halfway puts the rows in place. Each row in the With card that changed place says so instead, with an arrow and the number of places, or New, and Show path draws the way your row went.',
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
};
