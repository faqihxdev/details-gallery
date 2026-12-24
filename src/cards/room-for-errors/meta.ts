import type { CardMeta } from '../types';

export const meta: CardMeta = {
  title: 'Room for errors',
  category: 'Forms',
  group: 'Forms and fields',
  colour: '#12b00c',
  cardSummary: 'An error that appears as you leave a field does not push the button from under your click.',
  description:
    'Pressing the mouse button on Save takes focus out of the field you were typing in, and a form that checks a field when you leave it shows its error there and then. The message pushes everything under it down, Save included, so when the button comes up the pointer is over the form. The browser sends a click only to an element that was under the pointer both when the button went down and when it came up, so nothing happens and the person has to click again. A message that goes away as you leave moves Save up instead, with the same result. Keeping the message’s room under the field from the start keeps Save where it is, so the click lands and Save can say what is still wrong. react-hook-form users reported it in 2021, and Vaadin users in 2023 against a dialog whose Save moved as a message came and went. Teams disagree on the fix: Vaadin’s maintainers suggested not checking on leaving at all, the reporter needed the early feedback and weighed keeping the room, and Vaadin’s 2008 framework clicked the button itself when it moved out from under a pointer that had not moved.',
  seoDescription:
    'Type a weak password and click Save in two forms. In one the error pushes the button down mid-click and the click is lost; in the other the button stays put.',
  keywords: [
    'validate on blur',
    'button click not registering',
    'error message layout shift',
    'submit button moves',
    'form validation UX',
    'UI micro-interactions',
  ],
  doRule:
    'Reserve the error message’s full height under each field that validates on blur, for example min-height on the message element, so the submit button below stays put between pointerdown and click.',
  dontRule:
    'Insert an error message on blur that pushes the submit button down. The blur fires on the button’s mousedown, the button moves, the mouseup lands off it, and no click is sent.',
  principles: [
    {
      slug: 'visual-stability',
      how: 'Save moves in the instant between pressing the mouse button and letting it go, when a person can no longer do anything about it.',
    },
  ],
  a11y: {
    keyboard: [
      'From the keyboard the detail does not arise: Tab out of either field shows its message, and Enter or Space on Save follows focus wherever Save has moved. Enter in the field submits too.',
      'A submit that finds the password too weak moves focus back to the field. Starting a run from the tray leaves focus on the button, and stepping into either form stops the run.',
    ],
    pointerAndTouch: [
      'With a mouse or trackpad, press Save right after typing. Without moves Save 54 px down, more than its 44 px height, so the release lands on the form wherever on Save you pressed. The marks show where the press began and where it was let go, and the dashed box where Save was.',
      'A tap loses its click too. Chrome sends a tap’s mouse events only after the finger lifts, and focus leaves the field on the mousedown, so Save has moved before the mouseup and the click goes to the form.',
      'Type and click Save, under the cards, types the same password into both forms and clicks Save in each, for anyone who would rather watch.',
    ],
    screenReader: [
      'Each field has a real label, points at its message with aria-describedby and sets aria-invalid while the message shows. Each rule in the message says whether the password has it or needs it.',
      'The message is announced politely when it appears, and each press says what happened, such as “No click: Save moved 54 px down as you pressed, so the click went to the form.”',
    ],
    motion:
      'Nothing animates. The tray types one character at a time at the same pace under prefers-reduced-motion, but the page jumps to the pair instead of scrolling smoothly.',
  },
  publishedAt: '2026-12-21',
  updatedAt: '2026-12-21',
};
