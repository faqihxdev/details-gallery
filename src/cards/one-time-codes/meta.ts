import type { CardMeta } from '../types';

export const meta: CardMeta = {
  slug: 'one-time-codes',
  title: 'One-time codes',
  medium: 'Verification code fields',
  category: 'Forms',
  family: 'Intent',
  colour: '#0f9bb3',
  cardSummary: 'A code field drawn as six boxes is one real input, so a paste or the phone’s autofill fills it at once.',
  description:
    'A verification code is usually copied from a message, or offered by the phone above its keyboard. Six one-character inputs take only the first character of a paste, and make people type the rest box by box. One input with autocomplete="one-time-code" and inputmode="numeric" takes the whole code in one go, keeps only its digits, and edits like any other text field. It can still be drawn as six boxes.',
  seoDescription:
    'Copy a code from a text message and paste it into six one-character boxes, then into one real input drawn as six boxes that keeps the digits and fills at once.',
  keywords: [
    'one-time code input',
    'OTP input',
    'verification code field',
    'autocomplete one-time-code',
    'inputmode numeric',
    'SMS code autofill',
    'UI micro-interactions',
  ],
  doRule:
    'Use one input with type="text", inputmode="numeric" and autocomplete="one-time-code". Keep only the digits from whatever is pasted, and draw the boxes behind it if you want them.',
  dontRule:
    'Split the code across six one-character inputs, or set maxlength on the single input, which cuts a pasted message short before the digits can be picked out.',
  a11y: {
    keyboard: [
      'The With field is one tab stop. Backspace, the arrow keys, Home and End, Shift+arrow selection and Ctrl+A work as in any text field, and the drawn boxes follow the caret and the selection. Enter checks a code that is not yet complete.',
      'The Without card is six tab stops. A character moves focus to the next box, but Backspace in an empty box and the arrow keys stay where they are.',
    ],
    pointerAndTouch: [
      'In the With card the whole row of boxes is the input, so a tap anywhere on it focuses the field, and a long press offers the system’s Paste. Phones show the number keypad and can offer the code from a message.',
      'Each box is 52 px tall and at least 44 px wide on a 390 px screen. The switch and tray buttons have 44 px hit areas.',
    ],
    screenReader: [
      'The With field has a real label, “Verification code”, and points at its help line with aria-describedby. The drawn boxes are hidden from assistive technology, so the code is read as one value.',
      'The Without card’s six inputs are each named only “Digit”, and its visible heading is not tied to them.',
      'When a code is complete, both cards announce “Code accepted.” or “That code doesn’t match the message.” through a polite status region. Copy code and Paste for me confirm what they did the same way.',
    ],
    motion:
      'Under prefers-reduced-motion the drawn caret stops blinking and stays on, the boxes change colour without fading, and Paste for me jumps to the pair instead of scrolling smoothly.',
  },
  publishedAt: '2026-12-09',
  updatedAt: '2026-12-09',
};
