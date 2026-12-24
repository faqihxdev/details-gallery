import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Steady caret',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#c95f8a',
  cardSummary: 'When a field reformats as you type, the caret stays by the character you typed.',
  description:
    'A field that puts commas into an amount as you type has to rewrite its own value, and a browser puts the caret at the end of any value a script writes. Typing at the end hides the problem. Fixing a digit in the middle shows it: the commas move, the caret jumps to the end, and the next key lands there, so 12,500 becomes 12,007 instead of 12,700. Backspace just after a comma takes only the comma, which the formatting puts straight back. A steady field counts the digits before the caret, reformats, and puts the caret back after the same number of digits. Backspace or Delete next to a comma takes the digit beyond it.',
  seoDescription:
    'Fix a digit in the middle of 12,500 in two amount fields that add commas as you type. One sends the caret to the end; the other keeps it by your digit.',
  keywords: [
    'input mask caret position',
    'cursor jumps to end',
    'thousands separator input',
    'number formatting as you type',
    'setSelectionRange',
    'UI micro-interactions',
  ],
  doRule:
    'Count the digits before the caret, reformat, then put the caret after the same number of digits. Let Backspace and Delete next to a separator remove the digit beyond it.',
  dontRule:
    'Write the reformatted value back and leave the caret wherever the browser puts it, which is the end, or let Backspace delete a separator that formatting puts straight back.',
  principles: [
    {
      slug: 'real-world-match',
      how: 'To the person an amount is its digits and the commas are the field’s own business, so the caret keeps its place among the digits.',
    },
  ],
  a11y: {
    keyboard: [
      'Arrow keys, Home and End move the caret as in any field, and the With card’s Caret after line follows it. Backspace and Delete over a comma take the digit beyond it.',
      'Starting a run from the tray leaves focus on the button. Stepping into either field stops the run and hands the field over.',
    ],
    pointerAndTouch: [
      'Each field is 48 px tall with 16 px text, so phones do not zoom in on focus, and it asks for the number keyboard. The switch and tray buttons have 44 px hit areas.',
      'On a phone the caret is hard to place between two digits, so the tray makes the same edit in both fields and draws each caret while it does.',
    ],
    screenReader: [
      'Each field has a real label and points at its help line with aria-describedby. In the With card a screen reader goes on reading from the digit you were at, because the caret stays there.',
      'What a key did is announced politely once typing pauses, not on every key. A run’s result is announced once when it ends. The counts and the Caret after line are plain text, not live regions.',
    ],
    motion: 'Nothing in this card moves except the caret. The tray types at the same pace under prefers-reduced-motion, and the page jumps to the pair instead of scrolling.',
  },
  publishedAt: '2026-12-10',
  updatedAt: '2026-12-10',
};
