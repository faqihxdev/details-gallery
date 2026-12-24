import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Danger apart',
  category: 'Actions',
  group: 'Buttons and actions',
  colour: '#c10152',
  cardSummary: 'Delete stands away from the buttons people press all day, so a press that lands one button over does not delete anything.',
  description:
    'Archive and Delete both clear a message away, so it seems tidy to put them side by side. But a hand that presses Archive fifty times a day will sometimes land one button over, and then the neighbour decides what that costs. In 2019 Apple’s Mail for iOS 13 put the bin beside Reply, and people who meant to reply deleted their email instead. Version 13.4 moved the bin to the far end of the bar, away from Reply. Nielsen Norman Group counts harmful actions beside harmless ones among the ten application design mistakes it sees year after year. So group buttons by what a slip would cost: the everyday ones together, where landing on the wrong one is easy to put right, and the dangerous one past a divider and a stretch of empty space, with a look of its own. The same goes for Clear beside Save, Leave beside Mute, or Remove in the middle of a menu: Apple’s guidelines put such items at the end. The cost is a longer reach when someone does mean to delete. Where deleting is itself the everyday job, keep it close and rely on Undo, which is worth having either way.',
  seoDescription:
    'Clear a few emails in a hurry on two cards. One puts Delete beside Archive, so a near miss loses a message; the other keeps it apart, so a near miss never does.',
  keywords: [
    'destructive actions',
    'delete button placement',
    'accidental delete',
    'button grouping',
    'Fitts’s law',
    'danger button',
    'toolbar design',
    'UI micro-interactions',
  ],
  doRule:
    'Put Delete, and any action that is hard to take back, at the far end of the bar or last in the menu: past a separator, in a bar at least a button’s width from its neighbour, with an outline or icon of its own as well as red.',
  dontRule:
    'Line Delete up beside Archive, Reply or Save in the same style because they act on the same thing. A press that lands one button over should reach something harmless.',
  principles: [
    {
      slug: 'error-prevention',
      how: 'People stop reading a button they press all day, so a warning in its label goes unseen, while distance works even on a hand that is not looking.',
    },
    {
      slug: 'proximity',
      how: 'Side by side, Archive and Delete read as two of a kind, and the gap says they are not before the red or the icon does.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab moves through the buttons in the order they stand, so in With Delete comes last, after both everyday ones. Enter or Space presses.',
      'With Hurried aim on, a key press counts as a press on the middle of the button and lands off by the same amounts, so the card can be tried without a pointer. Turn it off and every press does what the button says.',
    ],
    pointerAndTouch: [
      'Hurried aim stands in for a hand in a rush. It moves each press by a fixed distance, up to 44 px to either side, in the same order on both cards, and marks where you aimed and where it landed.',
      'Every button is 54 by 54 px on both cards. Size is not the difference here: what stands next to what is.',
      'Show the gap measures the space between Snooze and Delete.',
    ],
    screenReader: [
      'The buttons are a group named Message actions, described by a note while Hurried aim is on. Delete says Delete on both cards: its outline, its place and its red only add to the word.',
      'What each press did is announced in a polite live region, with the message that is open next.',
    ],
    motion:
      'An archived or snoozed message slides off to one side, a deleted one shrinks away, and the button a hurried press lands on dips. Under prefers-reduced-motion the next message is simply there, and the marks and the line of text say what happened.',
  },
  publishedAt: '2026-12-24',
  updatedAt: '2026-12-24',
};
