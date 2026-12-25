import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Show what changed',
  category: 'Feedback',
  group: 'Loading, saving and status',
  colour: '#c9b04b',
  cardSummary: 'A number that changes by itself is tinted for a moment and shows what it was, so nobody has to hunt for the change.',
  description:
    'People miss a change they were not looking at, if anything else happens on screen at that moment. Ronald Rensink, Kevin O’Regan and James Clark (1997) showed a photo and an altered copy in turn, with a blank of 80 ms between them. Changes to parts of the scene nobody had thought to mention took 10.9 s to find on average. With the blank taken out, the same changes took 0.9 s. A list that refreshes is that blank, and so is a blink, or a look at the button just pressed. Nielsen Norman Group names the loading of a page, or of one part of it, as a cause. So when a value changes and the person did not change it, because someone else edited it, new data arrived or another field was worked out again, it says so for a moment. Here each changed number is tinted for 2 s, with an arrow for the direction, and what it was stays beside it for 6 s. 37signals did this in Basecamp in 2004 and called it the Yellow Fade Technique, because after a reload it was “often difficult to spot and confirm the change”. Their highlight faded “in a second or two”. How long is a judgement: long enough to find, and gone before the next thing needs attention. The fading matters, since a mark that stays has to be cleared by someone, and a page with marks everywhere marks nothing. Leave out values that change all the time, such as a clock or a count of people online, where the mark would never rest. Leave out the field the person has just typed in, since they know. When most of a page changes at once, say so once instead of marking every value. A change outside the view needs another sign, such as a button that names it and scrolls there.',
  seoDescription:
    'Fetch a friend’s edits to a shared trip budget in two windows. One swaps the numbers in silence; the other tints each changed number and shows what it was.',
  keywords: [
    'change blindness',
    'yellow fade technique',
    'highlight changed values',
    'live data updates',
    'flash on change',
    'real-time UI feedback',
    'UI micro-interactions',
  ],
  doRule:
    'When a refetch, another person or a recalculation changes a value on screen, diff old and new by key and mark each changed one: a tint that fades in about 2 s, with an arrow or the old value beside it. Say all of it in one role="status" message. Under prefers-reduced-motion, hold a still mark until the next update.',
  dontRule:
    'Swap new values in silently, or mark them by colour alone. Don’t mark everything on first load, values that tick all the time, or the field the person is typing in. Never let a mark move the layout.',
  principles: [
    {
      slug: 'change-blindness',
      how: 'A list that dims and comes back is the blank of the experiment, and ten numbers of one shape give the eye no reason to be on the right one.',
    },
    {
      slug: 'recognition',
      how: 'Without a mark, seeing a change means carrying ten numbers in your head across the refresh. The old value beside the new one keeps the comparison on the screen.',
    },
  ],
  a11y: {
    keyboard: [
      'Get updates is the only control in each window. Tab reaches it, Enter or Space presses it, and focus stays on it, so it can be pressed again for Sam’s next edits.',
      'While an update is on its way the button ignores presses but stays focusable, with aria-disabled, so focus is never thrown off it.',
    ],
    pointerAndTouch: [
      'The button is 40 px tall, with its press area stretched to 44 px. The numbers are not controls and nothing waits for a hover, so the marks show the same on a touch screen.',
      'A mark moves nothing: the tint sits behind the number, and the arrow and the old value use the empty space to its left.',
      'Marks help only in view. A change further down a long page needs another sign, such as a button that says “2 changes below” and scrolls to them. This card does not build one.',
    ],
    screenReader: [
      'With announces the whole update as one message in a polite live region, such as “3 numbers changed. Hotel went up from €420 to €505. Fuel went down from €90 to €70. Total went up from €1,968 to €2,033.” Ten numbers that each announced themselves would be noise.',
      'While a mark shows, its number reads as “Was €420, went up to €505”. The arrow is hidden, since the words say the same.',
      'Without announces only that numbers changed, which is all it shows. In both windows the list is marked aria-busy while it refreshes.',
    ],
    motion:
      'The tint fades over 2 s, and the arrow and the old value leave after 6 s. Under prefers-reduced-motion nothing fades: the tint, the arrow and the old value hold still until the next update takes them away. The list dims while it refreshes, the same in both windows.',
  },
  publishedAt: '2026-12-25',
  updatedAt: '2026-12-25',
};
