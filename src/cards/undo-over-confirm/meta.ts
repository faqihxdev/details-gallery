import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Undo over confirm',
  category: 'Actions',
  group: 'Buttons and actions',
  colour: { c: '#f2a007', hi: '#ffd98a', lo: '#a85a00', k: '#9a5200' },
  cardSummary: 'Let people delete in one click, then give them a few seconds to take it back.',
  description:
    'A confirmation dialog asks the same question every time, so people learn to click through it without reading, including the one time it mattered. Doing the action straight away and offering Undo keeps the common case fast and makes the rare mistake cheap to fix.',
  seoDescription:
    'Compare a “Delete this item?” confirmation dialog with instant delete plus an Undo bar, a pausable countdown and Ctrl+Z. Feel why undo beats confirm.',
  keywords: [
    'undo vs confirm',
    'undo toast',
    'confirmation dialog UX',
    'destructive actions',
    'forgiving UI',
    'UI micro-interactions',
  ],
  doRule:
    'Carry out reversible actions at once and offer Undo for a few seconds. Pause the countdown while the bar is hovered or focused, and support the platform’s undo shortcut.',
  dontRule:
    'Put a dialog in front of every delete. Keep confirmation for actions that truly can’t be reversed, and say exactly what will be lost.',
  principles: [
    {
      slug: 'easy-reversal',
      how: 'A dialog asks before anyone has seen the result, and Undo waits until they have, which is when a mistake shows.',
    },
  ],
  a11y: {
    keyboard: [
      'Ctrl+Z or ⌘Z restores the most recent deletion while the Undo bar is showing.',
      'After a delete, focus moves to the next note’s delete button instead of dropping back to the top of the page.',
      'The confirmation dialog puts focus on Cancel, keeps Tab inside it and closes on Escape, returning focus to the button that opened it.',
    ],
    pointerAndTouch: [
      'Hovering or touching the Undo bar pauses its five-second countdown, so reaching for it never races the timer.',
      'Delete buttons are 32 px circles with a 44 px hit area.',
    ],
    screenReader: [
      'Each deletion and restoration is announced through an aria-live="polite" status line.',
      'The countdown also pauses while focus is inside the Undo bar, and the Undo button exposes aria-keyshortcuts.',
      'The confirmation uses role="alertdialog" with a labelled title and description.',
    ],
    motion:
      'Rows collapse and the Undo bar rises with short transitions that are skipped under prefers-reduced-motion. The countdown bar then steps once per second.',
  },
  publishedAt: '2026-12-02',
  updatedAt: '2026-12-02',
};
