import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Patient validation',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#b5673a',
  cardSummary: 'A field waits until you have finished before it says you are wrong.',
  description:
    'A field that checks every keystroke tells people their email address is wrong after the first letter. It is, but only because they have not finished typing it. A patient field says nothing until they leave it or press Enter. Once it has complained it checks every keystroke, so the complaint goes the moment the address is right.',
  seoDescription:
    'Type an email address into a field that flags every keystroke, then into one that waits until you leave it and clears the error the moment it is fixed.',
  keywords: [
    'inline validation',
    'form validation timing',
    'validate on blur',
    'reward early punish late',
    'form errors UX',
    'UI micro-interactions',
  ],
  doRule:
    'Check a field when the person leaves it or presses Enter. Once it has an error, check on every keystroke so that the error goes the moment it is fixed.',
  dontRule:
    'Show an error while someone is still typing their first attempt, or keep one on screen after the value has become valid.',
  principles: [
    {
      slug: 'feedback',
      how: 'An error after the first letter is the poor kind of feedback: it is true, it is early, and nobody can use it.',
    },
  ],
  a11y: {
    keyboard: [
      'Tab or Shift+Tab out of the With field checks it, and Enter checks it without moving focus. The Without field checks on every key.',
      'Starting a run from the tray leaves focus on the button. Stepping into either field stops the run and hands the typing over.',
    ],
    pointerAndTouch: [
      'Each field is 48 px tall with 16 px text, so phones do not zoom in on focus, and it asks for the email keyboard. The switch and tray buttons have 44 px hit areas.',
      'The tray types the same address into both fields, for anyone who would rather watch than type. If the pair is off screen it is scrolled into view first.',
    ],
    screenReader: [
      'Each field has a real label, points at its message line with aria-describedby, and sets aria-invalid only while an error is showing.',
      'An error or confirmation is announced once, politely, when it appears, not again on each key. The hint, counts and timing line are plain text, not live regions.',
    ],
    motion:
      'The tray types one character at a time at the same pace under prefers-reduced-motion, but the page jumps to the pair instead of scrolling smoothly, and the kit’s short colour fades are removed.',
  },
  publishedAt: '2026-12-09',
  updatedAt: '2026-12-09',
};
